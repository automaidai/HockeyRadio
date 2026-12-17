'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const jingles=require('./_breaking-jingle');
const hash=value=>createHash('sha256').update(value,'utf8').digest();
const bitrates=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0];
const maxBase64=3200000;

function parseMp3(buffer){
 let pos=0,end=buffer.length;
 if(buffer.subarray(0,3).toString()==='ID3'){
  if(buffer.length<10||buffer.subarray(6,10).some(b=>b&128))throw Error('Ungültiger ID3-Header.');
  const size=buffer[6]*2097152+buffer[7]*16384+buffer[8]*128+buffer[9];
  pos=10+size+((buffer[3]===4&&(buffer[5]&16))?10:0);
 }
 if(end>=128&&buffer.subarray(end-128,end-125).toString()==='TAG')end-=128;
 let start=null,channels=null,frames=0;
 while(pos<end){
  if(pos+4>end||buffer[pos]!==255||(buffer[pos+1]&0xe0)!==0xe0||(buffer[pos+1]&0x18)!==0x18||(buffer[pos+1]&6)!==2)throw Error('Nur vollständige MPEG-1-Layer-III-MP3-Dateien werden unterstützt.');
  const bitrate=bitrates[buffer[pos+2]>>4];
  const sampleIndex=(buffer[pos+2]>>2)&3;
  if(!bitrate||sampleIndex!==0)throw Error('ElevenLabs bitte auf MP3 44,1 kHz einstellen.');
  const frameLength=Math.floor(144000*bitrate/44100)+((buffer[pos+2]>>1)&1);
  const channelCount=(buffer[pos+3]>>6)===3?1:2;
  if(channels!==null&&channels!==channelCount)throw Error('Wechselnde Kanalzahl wird nicht unterstützt.');
  channels=channelCount;
  if(pos+frameLength>end)throw Error('Unvollständiger MP3-Frame.');
  const side=pos+4+((buffer[pos+1]&1)?0:2);
  const tagPos=side+(channels===1?17:32);
  const xing=buffer.subarray(tagPos,tagPos+4).toString();
  const vbri=buffer.subarray(pos+36,pos+40).toString();
  const metadata=pos<end&&start===null&&(['Xing','Info'].includes(xing)||vbri==='VBRI');
  if(!metadata){
   if(start===null){
    if(((buffer[side]<<1)|(buffer[side+1]>>7))!==0)throw Error('Der erste Audioblock ist nicht unabhängig dekodierbar.');
    start=pos;
   }
   frames++;
  }
  pos+=frameLength;
 }
 if(start===null||frames===0||pos!==end)throw Error('Keine vollständigen MP3-Audioblöcke gefunden.');
 return {audio:buffer.subarray(start,end),channels,frames};
}
function mergeSpeech(speech){
 const parsed=parseMp3(speech);
 const intro=parseMp3(Buffer.from(jingles[parsed.channels],'base64'));
 return {content:Buffer.concat([intro.audio,parsed.audio]).toString('base64'),durationSeconds:(intro.frames+parsed.frames)*1152/44100,channels:parsed.channels};
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'Nur POST erlaubt.'});}
 const secret=process.env.BREAKING_NEWS_MAKE_API_KEY;
 if(!secret)return res.status(503).json({error:'Audioverarbeitung noch nicht eingerichtet.'});
 const sent=req.headers['x-make-apikey'];
 if(typeof sent!=='string'||sent.length>256||!timingSafeEqual(hash(sent),hash(secret)))return res.status(403).json({error:'Ungültige Authentifizierung.'});
 let body=req.body;
 try{if(typeof body==='string')body=JSON.parse(body);}catch{return res.status(400).json({error:'Ungültige Anfrage.'});}
 const content=body?.content;
 if(typeof content!=='string'||content.length<100||content.length>maxBase64||content.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(content))return res.status(400).json({error:'MP3-Daten fehlen oder sind zu groß.'});
 try{
  const merged=mergeSpeech(Buffer.from(content,'base64'));
  if(merged.content.length>4000000)return res.status(413).json({error:'Die fertige MP3 ist zu groß.'});
  return res.status(200).json({ok:true,...merged});
 }catch(error){return res.status(422).json({error:error.message});}
};
