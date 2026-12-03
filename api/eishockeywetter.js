'use strict';
const {parseCSV}=require('./program.js');
const SOURCE=process.env.WEATHER_MAP_CSV_URL||'https://docs.google.com/spreadsheets/d/e/2PACX-1vSuShlestPnR0y2Z0hRKZuzmjIXztLIYDPK4RzKOtDthdiIf_APCKF59a4Ln_VolGEcwSDAoGWC5SPB/pub?gid=1727958087&single=true&output=csv';
const LEAGUES=new Set(['DEL2','Oberliga Nord','Oberliga Süd','Bayernliga']);
let cached;
function number(value){const cleaned=String(value??'').trim().replace(/\s*°\s*C$/i,'').replace(/\s+/g,'').replace(',','.');const n=Number(cleaned);return Number.isFinite(n)?n:null;}
function parseWeather(text){
  if(typeof text!=='string'||text.length>50000)throw Error('Weather source too large');
  const rows=parseCSV(text.replace(/^\uFEFF/,''));
  const header=rows.findIndex(row=>row.slice(0,6).map(v=>v.trim()).join('|')==='Liga|Standort|Breitengrad|Längengrad|Temperatur|Datenstand');
  if(header<0)throw Error('Weather headers missing');
  const locations=[],stamps=new Set();
  for(const row of rows.slice(header+1)){
    if(row.every(value=>!String(value).trim()))continue;
    const [league,location,latValue,lonValue,tempValue,dataStand]=row;
    const lat=number(latValue),lon=number(lonValue),temp=number(tempValue);
    if(!LEAGUES.has(league)||!location?.trim()||location.length>100||lat===null||lon===null||temp===null||lat<46||lat>56||lon<4||lon>16||temp< -50||temp>55||locations.length>=60)throw Error('Invalid weather row');
    const stamp=String(dataStand||'').trim();if(stamp)stamps.add(stamp);
    locations.push({league,location:location.trim(),lat,lon,temp,dataStand:stamp});
  }
  if(locations.length<40||new Set(locations.map(row=>row.location)).size!==locations.length||locations.some(row=>!row.dataStand))throw Error('Incomplete weather data');
  return {locations,dataStand:[...stamps].join(' · ')};
}
async function handler(req,res){
  if(req.method!=='GET'&&req.method!=='HEAD')return res.status(405).end();
  try{
    if(!cached||Date.now()-cached.at>60000){
      const response=await fetch(SOURCE,{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Weather source unavailable');
      cached={...parseWeather(await response.text()),at:Date.now()};
    }
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=60');
    return res.status(200).json({locations:cached.locations,dataStand:cached.dataStand});
  }catch{
    res.setHeader('Cache-Control','no-store');
    if(cached&&Date.now()-cached.at<86400000)return res.status(200).json({locations:cached.locations,dataStand:cached.dataStand,stale:true});
    return res.status(503).json({error:'Wetterdaten vorübergehend nicht abrufbar.'});
  }
}
module.exports=handler;
module.exports.parseWeather=parseWeather;
