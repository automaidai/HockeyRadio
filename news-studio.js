'use strict';
const $=id=>document.getElementById(id);
const studios={
 news:{label:'News',headline:'Eure News.',second:'Unsere Eiszeit.',intro:'Nimm deinen Beitrag direkt im Browser auf, mische auf Wunsch Musik dazu und sende die fertige MP3 an die Redaktion.',hint:'Wähle den News-Bereich aus und starte, wenn du bereit bist.',topic:true},
 ergebnisse:{label:'Ergebnisse',headline:'Ergebnisse.',second:'',intro:'',hint:'Wähle die Liga für deinen Ergebnisbeitrag.',fixedMusic:true,leagueSelect:true},
 spielankuendigungen:{label:'Spielankündigungen',headline:'Spielankündigungen',second:'',intro:'',hint:'Wähle die Liga für deine Spielankündigung.',fixedMusic:true,leagueSelect:true},
 ergebnisticker:{label:'Ticker',headline:'Ticker',second:'',intro:'',hint:'Wähle die Liga für dein Ticker-Update.',fixedMusic:true,leagueSelect:true},
 stadionreporter:{label:'Stadion Reporter',headline:'Direkt aus der Halle.',second:'nah am Spiel.',intro:'Nimm deine Eindrücke direkt im Browser auf. Dein Stadionreporter-Intro wird automatisch vorangestellt; anschließend geht die fertige MP3 an HockeyRadio.',hint:'Beschreibe kurz deinen Beitrag. Das Mikrofon wird erst nach deinem Klick aktiviert.',topic:false,customPage:true,introAudio:'/assets/studio-intros/stadionreporter_intro.mp3',filenamePrefix:'Stadionreporter'},
 fangruss:{label:'Fangruß',headline:'Dein Gruß.',second:'im HockeyRadio.',intro:'Nimm deinen Fangruß direkt im Browser auf. Dein Fangruß-Intro wird automatisch vorangestellt; anschließend geht die fertige MP3 an HockeyRadio.',hint:'Schreib kurz dazu, an wen dein Gruß geht oder worum es geht.',topic:false,customPage:true,introAudio:'/assets/studio-intros/fangruss_intro.mp3',filenamePrefix:'Fangruss'}
};
const params=new URLSearchParams(location.search),studioKey=document.body.dataset.studio||params.get('studio')||'news',studio=studios[studioKey]||studios.news;
document.title=`${studio.label} aufnehmen · HockeyRadio`;
$('studio-kicker').textContent=`HOCKEYRADIO · ${studio.label.toUpperCase()}`;
$('studio-title').hidden=!studio.headline;
if(studio.headline)$('studio-title').innerHTML=studio.second?`${studio.headline}<br><span>${studio.second}</span>`:studio.headline;
$('studio-intro').hidden=!studio.intro;
$('studio-intro').textContent=studio.intro;
if(studioKey==='stadionreporter'){$('studio-kicker').hidden=true;$('studio-title').hidden=true;$('studio-intro').hidden=true;}
$('studio-hint').textContent=studio.hint;
$('recording-heading').textContent=studio.topic?'Beitrag aufnehmen':`Aufnahme · ${studio.label}`;
$('recording-help').textContent=studio.fixedMusic?'Das Mikrofon wird erst nach deinem Klick aktiviert. Das feste HockeyRadio-Musikbett wird beim Erstellen der MP3 automatisch beigemischt.':studio.customPage?'Das Mikrofon wird erst nach deinem Klick aktiviert. Eine neue Aufnahme ersetzt die bisherige. Das passende MP3-Intro wird automatisch an den Anfang gesetzt.':'Das Mikrofon wird erst nach deinem Klick aktiviert. Eine neue Aufnahme ersetzt die bisherige. Bitte nutze nur Musik, die für die Ausstrahlung freigegeben ist.';
$('topic-field').hidden=!studio.topic;
$('details-field').hidden=studio.topic||studio.leagueSelect;
if(studio.customPage){$('details-field').hidden=false;$('details-field').classList.add('full');$('details-field').querySelector('label').textContent=studioKey==='fangruss'?'Text / Anlass für den Gruß':'Text / Anlass des Stadionbeitrags';$('details').placeholder=studioKey==='fangruss'?'Zum Beispiel: Grüße an die Mannschaft oder an einen Fan':'Zum Beispiel: Stimmung, Spielszene oder kurze Einschätzung';$('details').maxLength=80;$('details').required=true;}
$('news-format-field').hidden=!studio.topic;
$('news-music-field').hidden=!studio.topic;
$('news-partner-logo').hidden=!studio.topic;
$('studio-fields').hidden=!studio.leagueSelect;
$('studio-music-field').hidden=!studio.fixedMusic;
$('custom-music-field').hidden=studio.topic||studio.fixedMusic||studio.customPage;
if(studio.customPage){document.querySelector('.mixers').hidden=true;document.querySelector('.mixers').style.display='none';}
if(studio.fixedMusic)$('studio-music-name').textContent='HockeyRadio Background';
if(studio.leagueSelect){
 const field=document.createElement('div');field.className='field';
 const select=document.createElement('select');select.id='studio-league';select.required=true;
 const prompt=document.createElement('option');prompt.value='';prompt.textContent='Liga auswählen';prompt.disabled=true;prompt.selected=true;select.append(prompt);
 for(const league of ['DEL2','Oberligen','Bayernliga','Alle Ligen']){const option=document.createElement('option');option.value=league;option.textContent=league;select.append(option);}
 const caption=document.createElement('label');caption.htmlFor=select.id;caption.textContent='Liga';
 select.onchange=()=>{key=crypto.randomUUID();invalidate();};
 field.append(caption,select);$('studio-fields').append(field);
}
const selectedNewsFormat=()=>document.querySelector('input[name="newsFormat"]:checked')?.value||'weekend';
const newsTracks={weekend:{name:'News Background',path:'/assets/studio-music/News_Background.mp3'},midweek:{name:'Powerplay News Background',path:'/assets/studio-music/Powerplay_News_Background.mp3'}};
const selectedNewsTrack=()=>newsTracks[selectedNewsFormat()];
function updateNewsTrack(){$('news-music-name').textContent=selectedNewsTrack().name;}
async function loadMusicTrack(){const track=studio.fixedMusic?{name:'HockeyRadio Background',path:'/assets/studio-music/HockeyRadio_Background.mp3'}:selectedNewsTrack();const response=await fetch(track.path,{cache:'force-cache'});if(!response.ok)throw Error('Die festgelegte Hintergrundmusik ist nicht verfügbar.');return response.arrayBuffer();}
async function loadIntro(){if(!studio.introAudio)return null;const response=await fetch(studio.introAudio,{cache:'force-cache'});if(!response.ok)throw Error('Das MP3-Intro ist noch nicht hinterlegt. Bitte später erneut versuchen.');return response.arrayBuffer();}
if(studio.topic){updateNewsTrack();document.querySelectorAll('input[name="newsFormat"]').forEach(input=>input.addEventListener('change',()=>{key=crypto.randomUUID();invalidate();updateNewsTrack();}));}
let recorder,stream,raw,mp3,url,mp3Filename,interval,started,busy=false,key=crypto.randomUUID();
const say=t=>$('status').textContent=t;
const invalidate=()=>{mp3=null;$('send').disabled=true;$('preview').hidden=true;};
for(const id of ['voice','bed'])$(id).oninput=()=>{$(id+'Value').textContent=$(id).value+' %';invalidate();};
$('music').onchange=invalidate;
$('topic').onchange=()=>{key=crypto.randomUUID();invalidate();};
function newsFilename(){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'2-digit',month:'2-digit',day:'2-digit'}).formatToParts().map(part=>[part.type,part.value]));const date=`${parts.year}${parts.month}${parts.day}`;const kind=selectedNewsFormat()==='weekend'?'Bericht_Wochenende':'News';return `${date}_${kind}_${$('topic').value}_${key}.mp3`;}
function studioFilename(){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'2-digit',month:'2-digit',day:'2-digit'}).formatToParts().map(part=>[part.type,part.value]));const date=`${parts.year}${parts.month}${parts.day}`;const league=$('studio-league').value.replace(/\s+/g,'_');return `${studio.label}_${league}_${date}_${key}.mp3`;}
function slug(value){return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,60)||'Beitrag';}
function lock(value){busy=value;for(const id of ['record','music','voice','bed','topic','details'])if($(id))$(id).disabled=value;document.querySelectorAll('#studio-fields select,input[name="newsFormat"]').forEach(input=>input.disabled=value);$('mix').disabled=value||!raw;$('send').disabled=value||!mp3;}
$('record').onclick=async()=>{
 if(raw&&!confirm('Bisherige Aufnahme ersetzen?'))return;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});recorder=new MediaRecorder(stream);const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{clearInterval(interval);stream.getTracks().forEach(t=>t.stop());raw=new Blob(chunks,{type:recorder.mimeType});lock(false);$('stop').disabled=true;$('timer').textContent='00:00';$('mix').disabled=false;say('Aufnahme fertig. Du kannst jetzt mischen und deine MP3 anhören.');};invalidate();lock(true);$('stop').disabled=false;recorder.start();started=Date.now();say('Aufnahme läuft …');interval=setInterval(()=>{const s=Math.floor((Date.now()-started)/1000);$('timer').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(s>=180&&recorder.state==='recording')recorder.stop();},250);
 }catch(e){stream?.getTracks().forEach(t=>t.stop());lock(false);say('Mikrofon nicht verfügbar. Bitte Zugriff erlauben und HTTPS verwenden.');}
};
$('stop').onclick=()=>{if(recorder?.state==='recording'){recorder.stop();$('stop').disabled=true;}};
$('mix').onclick=async()=>{if(studio.leagueSelect&&!$('studio-league').value){say('Bitte zuerst eine Liga auswählen.');return;}key=crypto.randomUUID();lock(true);say('MP3 wird erstellt …');let ctx;
 try{ctx=new AudioContext();const speech=await ctx.decodeAudioData(await raw.arrayBuffer());const introData=await loadIntro();const intro=introData?await ctx.decodeAudioData(introData):null;const rate=44100,voiceStart=intro?.duration||0,totalDuration=voiceStart+speech.duration;const offline=new OfflineAudioContext(1,Math.ceil(totalDuration*rate),rate);const limiter=offline.createDynamicsCompressor();limiter.threshold.value=-3;limiter.ratio.value=20;limiter.connect(offline.destination);if(intro){const introSource=offline.createBufferSource();introSource.buffer=intro;introSource.connect(limiter);introSource.start(0);}const voice=offline.createBufferSource();voice.buffer=speech;const gain=offline.createGain();gain.gain.value=+$('voice').value/100;voice.connect(gain);gain.connect(limiter);voice.start(voiceStart);const file=$('music').files[0];let musicData=null;if(studio.fixedMusic||studio.topic)musicData=await loadMusicTrack();else if(file){if(file.size>30*1024*1024)throw Error('Musikdatei bitte unter 30 MB wählen.');musicData=await file.arrayBuffer();}if(musicData){const source=offline.createBufferSource();source.buffer=await ctx.decodeAudioData(musicData);source.loop=true;const musicGain=offline.createGain();const level=+$('bed').value/100;musicGain.gain.setValueAtTime(0,0);musicGain.gain.linearRampToValueAtTime(level,Math.min(1,totalDuration/4));musicGain.gain.setValueAtTime(level,Math.max(0,totalDuration-1));musicGain.gain.linearRampToValueAtTime(0,totalDuration);source.connect(musicGain);musicGain.connect(offline.destination);source.start();}const rendered=await offline.startRendering();const samples=rendered.getChannelData(0),encoder=new lamejs.Mp3Encoder(1,rate,128),parts=[];for(let offset=0;offset<samples.length;offset+=1152){const block=samples.subarray(offset,offset+1152),pcm=new Int16Array(block.length);for(let i=0;i<block.length;i++)pcm[i]=Math.max(-1,Math.min(1,block[i]))*32767;const bytes=encoder.encodeBuffer(pcm);if(bytes.length)parts.push(new Uint8Array(bytes));if(offset%(1152*100)===0)await new Promise(r=>setTimeout(r,0));}parts.push(new Uint8Array(encoder.flush()));mp3=new Blob(parts,{type:'audio/mpeg'});if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(mp3);const nowParts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(part=>[part.type,part.value]));const time=`${nowParts.hour}${nowParts.minute}${nowParts.second}`;const studioDate=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Berlin'});mp3Filename=studio.customPage?`${studio.filenamePrefix}_${slug($('details').value)}_${time}.mp3`:studio.topic?newsFilename():studio.leagueSelect?studioFilename():`HockeyRadio-${studioKey}-${studioDate}_${key}.mp3`;$('audio').src=url;$('download').href=url;$('download').download=mp3Filename;$('preview').hidden=false;say('MP3 bereit. Bitte anhören, dann senden.');}catch(e){say('MP3 konnte nicht erstellt werden. '+e.message);}finally{await ctx?.close();lock(false);}};
$('send').onclick=async()=>{if(!mp3||busy)return;lock(true);say('Beitrag wird gesendet …');try{if(studio.customPage&&!$('details').value.trim())throw Error('Bitte Text oder Anlass ergänzen.');const content=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(mp3);});const response=await fetch('/api/news',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({studio:studioKey,topic:studio.customPage?$('details').value.trim():studio.leagueSelect?$('studio-league').value:$('topic').value,newsFormat:studio.topic?selectedNewsFormat():'',filename:mp3Filename,details:$('details').value.trim(),content,key})});const result=await response.json();if(!response.ok)throw Error(result.error||'Versand fehlgeschlagen.');say(result.destination==='drive'?'✓ Aufnahme an die automatische Drive-Ablage übergeben.':'✓ Erfolgreich an den Maildienst übergeben.');mp3=null;}catch(e){say(e.message+' Die MP3 bleibt zum Herunterladen und erneuten Senden erhalten.');}finally{lock(false);}};
window.addEventListener('beforeunload',e=>{if(raw){e.preventDefault();e.returnValue='';}});
