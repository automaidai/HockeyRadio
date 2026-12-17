'use strict';
const {createHash,timingSafeEqual}=require('node:crypto');
const hash=value=>createHash('sha256').update(value,'utf8').digest();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function configuration(){
  const url=process.env.BREAKING_NEWS_MAKE_WEBHOOK_URL;
  const apiKey=process.env.BREAKING_NEWS_MAKE_API_KEY;
  const code=process.env.BREAKING_NEWS_EDITOR_CODE;
  if(!url||!apiKey||!code||!(/^\d{6}$/.test(code)||code.length>=16))return null;
  try{
    const parsed=new URL(url);
    if(parsed.protocol!=='https:'||!/^hook(?:\.[a-z0-9-]+)?\.make\.com$/i.test(parsed.hostname)||parsed.username||parsed.password||parsed.port)return null;
  }catch{return null;}
  return {url,apiKey,code};
}
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  const config=configuration();
  if(req.method==='GET')return res.status(200).json({ready:!!config});
  if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Nur GET und POST erlaubt.'});}
  try{
    const origin=new URL(req.headers.origin);
    if(origin.protocol!=='https:'||origin.host!==req.headers.host)return res.status(403).json({error:'Ungültige Anfrage.'});
  }catch{return res.status(403).json({error:'Ungültige Anfrage.'});}
  if(!config)return res.status(503).json({error:'Die Verbindung zu Make ist noch nicht eingerichtet.'});
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(415).json({error:'Ungültiger Inhaltstyp.'});
  let body=req.body;
  try{if(typeof body==='string')body=JSON.parse(body);}catch{return res.status(400).json({error:'Ungültige Anfrage.'});}
  const {text,key,code}=body||{};
  if(typeof code!=='string'||code.length>256||!timingSafeEqual(hash(code),hash(config.code)))return res.status(403).json({error:'Ungültiger Redaktionscode.'});
  if(typeof text!=='string'||text.length>1500||!text.trim()||typeof key!=='string'||!uuid.test(key))return res.status(400).json({error:'Ungültiger Meldungstext oder Auftrags-ID.'});
  try{
    const response=await fetch(config.url,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','x-make-apikey':config.apiKey},
      body:JSON.stringify({studio:'breaking-news',text:text.trim(),key,submittedAt:new Date().toISOString()})
    });
    if(!response.ok)throw Error('Webhook rejected');
    const receipt=await response.json();
    if(receipt?.ok!==true||receipt.key!==key)throw Error('Missing receipt');
    return res.status(202).json({ok:true,key});
  }catch{return res.status(502).json({error:'Make hat die Annahme der Meldung nicht bestätigt.'});}
};
