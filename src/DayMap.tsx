import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {LocateFixed,Maximize2,Minus,Plus} from 'lucide-react';
import type {Stop} from './stops';

const paths=new Map<string,L.LatLngTuple[]>();
export function DayMap({stops,select,focus,next}:{stops:Stop[];select:(n:number)=>void;focus:number;next:number}){
  const root=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map|null>(null);
  const markers=useRef<L.Marker[]>([]);
  const upcoming=useRef(next);
  upcoming.current=next;
  const pick=useRef(select);
  pick.current=select;
  const [scheme,setScheme]=useState(true);
  const [offline,setOffline]=useState(false);
  const city=stops.filter(s=>!s.flight);
  const [lat,lng]=city[1].point;
  const me:L.LatLngTuple=[lat+.0012,lng+.0019];
  function fit(all:boolean){
    const bounds=L.latLngBounds((all?stops:city).map(s=>s.point)).extend(me);
    map.current?.fitBounds(bounds,{paddingTopLeft:[25,25],paddingBottomRight:[55,50],maxZoom:16,animate:false});
  }
  useEffect(()=>{
    const m=map.current=L.map(root.current!,{zoomControl:false,attributionControl:false,zoomSnap:.25});
    L.control.attribution({prefix:false}).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
      .on('tileerror',()=>setOffline(true)).on('tileload',()=>setOffline(false)).addTo(m);
    fit(false);
    const observer=new ResizeObserver(()=>m.invalidateSize());
    observer.observe(root.current!);
    const coords=city.map(s=>s.point);
    const url='https://routing.openstreetmap.de/routed-foot/route/v1/foot/'+coords.map(([y,x])=>x+','+y).join(';')+'?overview=full&geometries=geojson&steps=false';
    const line=L.polyline(coords,{color:'white',weight:9}).addTo(m);
    const route=L.polyline(coords,{color:'var(--brand)',weight:5,dashArray:'8 7'}).addTo(m);
    const controller=new AbortController();
    function draw(points:L.LatLngTuple[]){
      if(controller.signal.aborted)return;
      line.setLatLngs(points);
      route.setLatLngs(points).setStyle({dashArray:''});
      setScheme(false);
    }
    const cached=paths.get(url);
    const timer=setTimeout(async()=>{
      if(cached)return draw(cached);
      try{
        const res=await fetch(url,{signal:controller.signal});
        const data=await res.json();
        if(!data.routes?.[0]?.geometry?.coordinates?.length)return;
        const points=data.routes[0].geometry.coordinates.map(([x,y]:number[])=>[y,x]);
        paths.set(url,points);
        draw(points);
      }catch{/* Keep the dotted overview when routing is unavailable. */}
    },350);
    stops.forEach((s,i)=>{
      if(s.flight)L.polyline([s.point,stops[i?i-1:1].point],{color:'#437d89',weight:4,dashArray:'6 7'}).addTo(m);
      const group=stops.flatMap((other,j)=>other.point===s.point?[j]:[]);
      if(group[0]!==i)return;
      const marker=L.marker(s.point,{title:s.title,icon:L.divIcon({className:'numberPin',html:'<span>'+group.map(j=>j+1).join('·')+'</span>',iconSize:[30,30]})})
        .on('click',()=>pick.current(group.includes(upcoming.current)?upcoming.current:i)).addTo(m);
      group.forEach(j=>markers.current[j]=marker);
    });
    L.marker(me,{title:'Вы здесь',zIndexOffset:1000,icon:L.divIcon({className:'here',iconSize:[16,16]})})
      .bindPopup('Вы здесь · демопозиция').addTo(m);
    return ()=>{clearTimeout(timer);controller.abort();observer.disconnect();m.remove();map.current=null};
  },[stops]);
  useEffect(()=>{
    const marker=markers.current[next];
    if(!marker)return;
    marker.setZIndexOffset(500).getElement()?.classList.add('nextPin');
    return ()=>{marker.setZIndexOffset(0).getElement()?.classList.remove('nextPin')};
  },[next,stops]);
  useEffect(()=>{
    if(focus>=0)map.current?.setView(stops[focus].point,16);
  },[focus,stops]);
  return <div className="mapFrame">
    <div ref={root} className="dayMap" aria-label="Карта маршрута"/>
    <div className="mapButtons">
      <button aria-label="Весь маршрут" onClick={()=>fit(true)}><Maximize2/></button>
      <button aria-label="Приблизить" onClick={()=>map.current?.zoomIn()}><Plus/></button>
      <button aria-label="Отдалить" onClick={()=>map.current?.zoomOut()}><Minus/></button>
      <button aria-label="Где я" onClick={()=>map.current?.setView(me,16)}><LocateFixed/></button>
    </div>
    <button className="legend" onClick={()=>fit(false)}>{offline?'Нет подложки':scheme?'Схема':'Пешком · OSRM'} · В центр</button>
  </div>
}
