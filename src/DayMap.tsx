import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {LocateFixed,Maximize2,Minus,Plus} from 'lucide-react';
import type {Stop} from './stops';

import type {useWalkingLegs} from './walking';

type Props={stops:Stop[];select:(n:number)=>void;focus:number;next:number;current:number;legs:ReturnType<typeof useWalkingLegs>};
export function DayMap({stops,select,focus,next,current,legs}:Props){
  const position=useRef<L.Marker|null>(null);
  const previous=useRef(current);
  const root=useRef<HTMLDivElement>(null);
  const map=useRef<L.Map|null>(null);
  const markers=useRef<L.Marker[]>([]);
  const upcoming=useRef(next);
  upcoming.current=next;
  const pick=useRef(select);
  pick.current=select;
  const scheme=!legs;
  const [offline,setOffline]=useState(false);
  const city=stops.filter(s=>!s.flight);
  const [lat,lng]=city[1].point;
  const me:L.LatLngTuple=stops[current]?.point??[lat+.0012,lng+.0019];
  function fit(all:boolean){
    const bounds=L.latLngBounds((all?stops:city).map(s=>s.point));
    map.current?.fitBounds(bounds,{paddingTopLeft:[35,55],paddingBottomRight:[55,50],maxZoom:16,animate:false});
  }
  useEffect(()=>{
    const m=map.current=L.map(root.current!,{zoomControl:false,attributionControl:false,zoomSnap:.25});
    L.control.attribution({prefix:false}).addTo(m);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
      .on('tileerror',()=>setOffline(true)).on('tileload',()=>setOffline(false)).addTo(m);
    fit(false);
    const observer=new ResizeObserver(()=>m.invalidateSize());
    observer.observe(root.current!);
    stops.forEach((s,i)=>{
      const group=stops.flatMap((other,j)=>other.point===s.point?[j]:[]);
      if(group[0]!==i)return;
      const marker=L.marker(s.point,{title:s.title,icon:L.divIcon({className:'numberPin',html:'<span>'+group.map(j=>j+1).join('·')+'</span>',iconSize:[30,30]})})
        .on('click',()=>pick.current(group.includes(upcoming.current)?upcoming.current:i)).addTo(m);
      group.forEach(j=>markers.current[j]=marker);
    });
    position.current=L.marker(me,{title:'Вы здесь',zIndexOffset:1000,icon:L.divIcon({className:'here',iconSize:[18,18]})}).addTo(m);
    return ()=>{m.remove();observer.disconnect();map.current=null};
  },[stops]);
  useEffect(()=>{
    const layer=L.layerGroup().addTo(map.current!);
    const segments=stops.slice(1).map((to,i)=>{
      const from=stops[i];
      const transfer=from.flight||to.flight;
      const leg=transfer?undefined:legs?.[i-Number(stops[0].flight)];
      const points=leg?.points??[from.point,to.point];
      const passed=i<current;
      return {points,passed,transfer,dashArray:leg?undefined:'6 7'};
    });
    for(const s of segments)L.polyline(s.points,{color:'white',weight:9,interactive:false}).addTo(layer);
    for(const s of segments){
      const color=s.passed?'#939da1':s.transfer?'#437d89':'var(--brand)';
      L.polyline(s.points,{color,weight:5,dashArray:s.dashArray,interactive:false}).addTo(layer);
    }
    return ()=>{layer.remove()};
  },[stops,current,legs]);
  useEffect(()=>{
    const pin=position.current!;
    const m=map.current!;
    pin.setLatLng(me);
    const el=markers.current[current]?.getElement();
    el?.classList.add('currentPin');
    if(current>=0)pin.on('click',()=>pick.current(current));
    else pin.bindPopup('Вы здесь · демопозиция');
    if(previous.current!==current||stops[current]?.flight){
      if(current<0)fit(false);
      else if(next<0)m.setView(me,16);
      else m.fitBounds(L.latLngBounds([me,stops[next].point]),{paddingTopLeft:[44,62],paddingBottomRight:[62,66],maxZoom:16,animate:false});
    }
    previous.current=current;
    return ()=>{el?.classList.remove('currentPin');pin.unbindPopup();pin.off('click')};
  },[current,next,stops]);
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
