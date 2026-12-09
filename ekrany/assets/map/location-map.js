'use strict';
const point = new URLSearchParams(location.search);
const lat = Number(point.get('lat')), lon = Number(point.get('lon'));
const mapStatus = document.querySelector('#map-status');
if (point.has('lat') && point.has('lon') && Math.abs(lat)<=85 && Math.abs(lon)<=180) {
 const map = L.map('map',{zoomControl:false,scrollWheelZoom:false,attributionControl:true}).setView([lat,lon],13);
 map.attributionControl.setPrefix(false);
 L.control.zoom({position:'topright',zoomInTitle:'Приблизить',zoomOutTitle:'Отдалить'}).addTo(map);
 const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
 }).addTo(map);
 let anyTile=false;
 layer.on('loading',()=>{anyTile=false});
 layer.on('tileload',()=>{anyTile=true;mapStatus.hidden=true});
 layer.on('load',()=>{
   if(anyTile)return;
   mapStatus.textContent='Для загрузки карты нужен интернет';
   mapStatus.hidden=false;
 });
 const icon=L.divIcon({className:'place-marker',html:'<div class="pin"></div>',iconSize:[28,28],iconAnchor:[14,30]});
 L.marker([lat,lon],{icon,interactive:false,keyboard:false}).addTo(map);
}
