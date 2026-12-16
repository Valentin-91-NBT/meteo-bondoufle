const LAT = 48.616;
const LON = 2.378;
const $ = id => document.getElementById(id);
const fmt = (v, d=0) => Number.isFinite(Number(v)) ? Number(v).toFixed(d) : "—";
const weatherText = code => ({0:"Ciel dégagé",1:"Peu nuageux",2:"Partiellement nuageux",3:"Couvert",45:"Brouillard",48:"Brouillard givrant",51:"Bruine faible",53:"Bruine modérée",55:"Bruine dense",56:"Bruine verglaçante",57:"Bruine verglaçante dense",61:"Pluie faible",63:"Pluie modérée",65:"Forte pluie",66:"Pluie verglaçante",67:"Forte pluie verglaçante",71:"Faible neige",73:"Neige modérée",75:"Forte neige",77:"Grains de neige",80:"Averses faibles",81:"Averses modérées",82:"Fortes averses",85:"Averses de neige",86:"Fortes averses de neige",95:"Orage",96:"Orage et grêle",99:"Orage violent"})[code] || "Conditions variables";
const weatherIcon = code => code===0?"☀":code<=2?"🌤":code===3?"☁":code<=48?"🌫":code<=67?"🌧":code<=77?"❄":code<=82?"🌦":code<=86?"🌨":"⛈";
const compass = deg => ["N","NE","E","SE","S","SO","O","NO"][Math.round(deg/45)%8];
const timeLabel = iso => new Date(iso).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
const dayLabel = iso => new Date(iso+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"short"}).replace(".","");
let map, radarLayer, frames=[], pastFrameCount=0, frameIndex=0, playTimer=null, radarHost="", radarRefreshTimer=null;
let installPrompt = null;

function tickClock(){
  const now=new Date();
  $("clock").textContent=now.toLocaleTimeString("fr-FR",{hour12:false});
  $("date").textContent=now.toLocaleDateString("fr-FR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});
}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function initMap(){
  if(!window.L){$("radarStatus").textContent="Carte indisponible";return}
  map=L.map("map",{zoomControl:true,scrollWheelZoom:true}).setView([LAT,LON],8);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  L.circleMarker([LAT,LON],{radius:6,color:"#e8fbff",weight:2,fillColor:"#35c9e2",fillOpacity:1}).addTo(map);
}
async function loadWeather(){
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,dew_point_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max&forecast_days=7&timezone=Europe%2FParis`;
  try{
    const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw new Error("API météo indisponible");
    const data=await r.json();renderWeather(data);localStorage.setItem("lastWeather",JSON.stringify(data));
    $("updated").textContent=new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
  }catch(e){
    const cached=localStorage.getItem("lastWeather");
    if(cached){renderWeather(JSON.parse(cached));$("updated").textContent="Données mémorisées";}
    else $("condition").textContent="Météo momentanément indisponible";
    toast("Impossible d'actualiser la météo");
  }
}
function renderWeather(d){
  const c=d.current,h=d.hourly,day=d.daily;
  $("condition").textContent=weatherText(c.weather_code);
  $("temperature").textContent=fmt(c.temperature_2m,1);
  $("feels").textContent=fmt(c.apparent_temperature,1)+"°C";
  $("weatherSymbol").textContent=weatherIcon(c.weather_code);
  $("humidity").textContent=fmt(c.relative_humidity_2m)+"%";
  $("pressure").textContent=fmt(c.pressure_msl)+" hPa";
  $("rainNow").textContent=fmt(c.precipitation,1)+" mm";
  $("wind").textContent=fmt(c.wind_speed_10m);
  $("gust").textContent=fmt(c.wind_gusts_10m)+" km/h";
  $("windDirection").textContent=`${compass(c.wind_direction_10m)} • ${fmt(c.wind_direction_10m)}°`;
  $("needle").style.transform=`rotate(${c.wind_direction_10m}deg)`;
  const idx=h.time.findIndex(t=>t>=c.time);
  $("dew").textContent=fmt(h.dew_point_2m[Math.max(0,idx)],1)+"°C";
  $("uv").textContent=fmt(day.uv_index_max[0],1);
  renderHourly(h,idx);
  renderDaily(day);
}
function renderHourly(h,start){
  const wrap=$("hourly");wrap.innerHTML="";
  for(let n=0;n<24;n++){
    const i=start+n;if(i>=h.time.length)break;
    const div=document.createElement("div");div.className="hour"+(n===0?" now":"");
    div.innerHTML=`<div class="hour-time">${n===0?"MAINT.":timeLabel(h.time[i])}</div><div class="hour-icon">${weatherIcon(h.weather_code[i])}</div><div class="hour-temp">${fmt(h.temperature_2m[i],0)}°</div><div class="hour-rain">💧 ${fmt(h.precipitation_probability[i]??0)}%</div>`;
    wrap.appendChild(div);
  }
}
function renderDaily(d){
  const wrap=$("daily");wrap.innerHTML="";
  d.time.forEach((date,i)=>{
    const row=document.createElement("div");row.className="day";
    row.innerHTML=`<div class="day-name">${i===0?"Aujourd'hui":dayLabel(date)}</div><div class="day-icon">${weatherIcon(d.weather_code[i])}</div><div class="day-max">${fmt(d.temperature_2m_max[i])}°</div><div class="day-min">${fmt(d.temperature_2m_min[i])}°</div>`;
    wrap.appendChild(row);
  });
}
async function loadRadar(){
  try{
    const r=await fetch("https://api.rainviewer.com/public/weather-maps.json",{cache:"no-store"});
    if(!r.ok)throw new Error("Radar indisponible");
    const data=await r.json();radarHost=data.host;
    const past=data.radar?.past||[], nowcast=data.radar?.nowcast||[];
    pastFrameCount=past.length;
    frames=[...past,...nowcast];
    if(!frames.length)throw new Error("Aucune image radar disponible");
    $("radarRange").max=String(frames.length-1);
    frameIndex=Math.max(0,past.length-1);
    showRadarFrame(frameIndex);
    $("radarStatus").textContent=nowcast.length?"Radar + tendance disponible":"Radar observé • dernières images";
    $("radarFrameType").textContent=nowcast.length&&frameIndex>=past.length?"TENDANCE":"OBSERVATION";
    if(radarRefreshTimer)clearInterval(radarRefreshTimer);
    radarRefreshTimer=setInterval(loadRadar,5*60*1000);
  }catch(e){$("radarStatus").textContent="Radar momentanément indisponible";toast("Le radar n'est pas accessible pour le moment")}
}
function showRadarFrame(index){
  if(!frames.length||!radarHost)return;
  frameIndex=Math.max(0,Math.min(index,frames.length-1));
  const f=frames[frameIndex];
  const url=`${radarHost}${f.path}/256/{z}/{x}/{y}/2/1_1.png`;
  if(radarLayer)map.removeLayer(radarLayer);
  radarLayer=L.tileLayer(url,{opacity:.78,zIndex:300,maxNativeZoom:7,maxZoom:12,tileSize:256,attribution:'Radar © <a href="https://www.rainviewer.com/">RainViewer</a>'}).addTo(map);
  $("radarRange").value=String(frameIndex);
  $("radarFrameTime").textContent=new Date(f.time*1000).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});
  $("radarFrameType").textContent=(pastFrameCount>0 && frameIndex>=pastFrameCount)?"TENDANCE":"OBSERVATION";
}
function stopRadar(){if(playTimer){clearInterval(playTimer);playTimer=null}$("playRadar").textContent="▶"}
function toggleRadar(){
  if(playTimer){stopRadar();return}
  if(!frames.length)return;
  $("playRadar").textContent="Ⅱ";
  playTimer=setInterval(()=>{let next=frameIndex+1;if(next>=frames.length)next=0;showRadarFrame(next)},850);
}
$("playRadar").addEventListener("click",toggleRadar);
$("radarRange").addEventListener("input",e=>{stopRadar();showRadarFrame(Number(e.target.value))});
$("refreshRadar").addEventListener("click",()=>{loadRadar();toast("Actualisation du radar…")});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false});
$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").hidden=true});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
tickClock();setInterval(tickClock,1000);initMap();loadWeather();loadRadar();setInterval(loadWeather,10*60*1000);
