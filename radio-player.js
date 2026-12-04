'use strict';
{
const audio = document.querySelector('#audio');
const statusText = document.querySelector('#player-status');
const toggle = document.querySelector('#player-toggle');
function setStatus(text){statusText.textContent=text;document.querySelectorAll('[data-stream-status]').forEach(el=>el.textContent=text);}
audio.volume = .7;
let connecting = false;
function syncPlayer(){
  const playing = !audio.paused;
  document.body.classList.toggle('is-playing',playing);
  document.querySelectorAll('.play-icon').forEach(el=>el.textContent=playing?'Ⅱ':'▶');
  toggle.setAttribute('aria-label',playing?'Livestream pausieren':'Livestream starten');
  document.querySelector('#hero-play')?.setAttribute('aria-label',playing?'HockeyRadio Livestream pausieren':'HockeyRadio Livestream starten');
  document.querySelectorAll('.play-trigger').forEach(el=>el.setAttribute('aria-pressed',String(playing)));
}
document.addEventListener('click',async event=>{
  if(!event.target.closest('.play-trigger'))return;
  if(connecting){audio.pause();connecting=false;setStatus('Stream pausiert');return;}
  if(!audio.paused){audio.pause();return;}
  connecting=true;setStatus('Verbindung zum Stream …');
  try{await audio.play();}catch(error){if(error.name!=='AbortError')setStatus('Stream nicht erreichbar. Bitte erneut starten.');}finally{connecting=false;syncPlayer();}
});
audio.addEventListener('playing',()=>{setStatus('Du hörst HockeyRadio · Live');syncPlayer();});
audio.addEventListener('pause',()=>{setStatus('Stream pausiert');syncPlayer();});
audio.addEventListener('waiting',()=>{setStatus('Stream lädt …');});
audio.addEventListener('error',()=>{setStatus('Verbindung unterbrochen. Bitte erneut starten.');syncPlayer();});
audio.addEventListener('ended',()=>{setStatus('Stream beendet. Erneut starten?');syncPlayer();});
document.addEventListener('input',event=>{
  if(!event.target.matches('.volume-control'))return;
  audio.volume=Number(event.target.value);
  audio.muted=false;
  syncVolume();
});
function syncVolume(){
  document.querySelectorAll('.volume-control').forEach(control=>control.value=audio.volume);
  syncMute();
}
const mute=document.querySelector('#mute');
function syncMute(){mute.textContent=audio.muted||audio.volume===0?'⊘':'♪';mute.setAttribute('aria-label',audio.muted?'Ton einschalten':'Ton ausschalten');}
mute.addEventListener('click',()=>{audio.muted=!audio.muted;syncMute();});
const favorite=document.querySelector('#favorite');
let saved=false;try{saved=localStorage.getItem('hockeyradio-favorite')==='true';}catch{}
function syncFavorite(){favorite.setAttribute('aria-pressed',String(saved));favorite.textContent=saved?'♥':'♡';favorite.setAttribute('aria-label',saved?'Sender aus Merkliste entfernen':'Sender merken');}
favorite.addEventListener('click',()=>{saved=!saved;try{localStorage.setItem('hockeyradio-favorite',String(saved));}catch{}syncFavorite();});syncFavorite();

document.addEventListener('hockeyradio:page',()=>{
  setStatus(statusText.textContent);
  syncPlayer();
  syncVolume();
});
}
