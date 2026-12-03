'use strict';
(() => {
  const colors={'DEL2':'#05d9ff','Oberliga Nord':'#70e1a1','Oberliga Süd':'#ffb85c','Bayernliga':'#c998ff'};
  const leagueOrder=['DEL2','Oberliga Nord','Oberliga Süd','Bayernliga'];
  const extent={west:4.7,east:15.3,north:55.8,south:46.5,left:54,right:587,top:25,bottom:493};
  const state={rows:[],filter:'Alle',selected:null};
  const points=document.querySelector('#weather-points'),list=document.querySelector('#weather-list'),status=document.querySelector('#weather-status');
  const svgNS='http://www.w3.org/2000/svg';
  const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const project=(lat,lon)=>({x:extent.left+(lon-extent.west)/(extent.east-extent.west)*(extent.right-extent.left),y:extent.top+(extent.north-lat)/(extent.north-extent.south)*(extent.bottom-extent.top)});
  const tempText=value=>`${Number(value)>0?'+':''}${Number(value).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})} °C`;
  const shortLabel=value=>value.replace('Oberliga ','OL ').replace('Bayernliga','BYL');
  function applyFilter(){
    const active=state.filter;
    points.querySelectorAll('.weather-point').forEach(el=>el.classList.toggle('is-hidden',active!=='Alle'&&el.dataset.league!==active));
    list.querySelectorAll('.weather-group-title,.weather-row').forEach(el=>el.hidden=active!=='Alle'&&el.dataset.league!==active);
    document.querySelectorAll('.weather-filters button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.league===active)));
    const visible=state.rows.filter(row=>active==='Alle'||row.league===active).length;
    document.querySelector('#location-count').textContent=String(visible);
  }
  function selectLocation(row){
    state.selected=row.location;
    document.querySelectorAll('.weather-point,.weather-row').forEach(el=>el.classList.toggle('is-selected',el.dataset.location===row.location));
    const node=points.querySelector(`[data-location="${CSS.escape(row.location)}"]`);
    if(node){node.classList.add('is-selected');node.focus({preventScroll:true});}
  }
  function render(rows){
    state.rows=rows;
    points.replaceChildren();list.replaceChildren();
    rows.forEach((row,index)=>{
      const {x,y}=project(row.lat,row.lon),color=colors[row.league];
      const g=document.createElementNS(svgNS,'g');g.setAttribute('class','weather-point');g.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`);g.setAttribute('tabindex','0');g.setAttribute('role','button');g.dataset.league=row.league;g.dataset.location=row.location;g.setAttribute('aria-label',`${row.location}, ${row.league}: ${tempText(row.temp)}`);g.style.setProperty('--point',color);
      const halo=document.createElementNS(svgNS,'circle');halo.setAttribute('class','point-halo');halo.setAttribute('r','11');
      const core=document.createElementNS(svgNS,'circle');core.setAttribute('class','point-core');core.setAttribute('r','4.5');
      const label=document.createElementNS(svgNS,'text');label.setAttribute('y','-8');label.textContent=tempText(row.temp).replace(' °C','');
      g.append(halo,core,label);g.addEventListener('click',()=>selectLocation(row));g.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectLocation(row);}});g.setAttribute('title',`${row.location}: ${tempText(row.temp)}`);points.append(g);
      if(index===0||rows[index-1].league!==row.league){const heading=document.createElement('p');heading.className='weather-group-title';heading.dataset.league=row.league;heading.innerHTML=`<span style="color:${color}">●</span> ${escapeHtml(row.league)}`;list.append(heading);}
      const item=document.createElement('button');item.type='button';item.className='weather-row';item.dataset.league=row.league;item.dataset.location=row.location;item.innerHTML=`<span class="weather-row-main"><span class="legend-dot" style="--point:${color}"></span><span class="weather-row-name">${escapeHtml(row.location)}</span></span><span class="weather-row-temp">${escapeHtml(tempText(row.temp))}</span>`;item.addEventListener('click',()=>selectLocation(row));list.append(item);
    });
    const legend=document.querySelector('#weather-legend');legend.innerHTML=leagueOrder.map(league=>`<span class="legend-item"><span class="legend-dot" style="--point:${colors[league]}"></span>${escapeHtml(shortLabel(league))}</span>`).join('');
    applyFilter();
  }
  async function load(){
    try{
      const response=await fetch('/api/eishockeywetter',{headers:{Accept:'application/json'},cache:'no-store'});
      const data=await response.json();if(!response.ok||!Array.isArray(data.locations)||!data.locations.length)throw Error(data.error||'Keine Wetterdaten');
      render(data.locations);
      const sourceStamp=String(data.dataStand||'').trim();
      status.textContent=`${data.stale?'Letzter verfügbarer Stand':'Datenstand'}${sourceStamp?` · ${sourceStamp}`:''}`;
    }catch{status.textContent='Wetterdaten sind gerade nicht erreichbar.';list.innerHTML='<p class="weather-placeholder">Bitte später erneut versuchen.</p>';}
  }
  document.querySelectorAll('.weather-filters button').forEach(button=>button.addEventListener('click',()=>{state.filter=button.dataset.league;applyFilter();}));
  const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.header nav');menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);});
  load();setInterval(()=>{if(document.visibilityState==='visible')load();},60000);
})();
