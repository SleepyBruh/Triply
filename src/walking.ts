import {useEffect,useState} from 'react';
import {latLng,type LatLngTuple} from 'leaflet';
import type {Stop} from './stops';

type Leg={points:LatLngTuple[];seconds:number};
type OsrmLeg={duration:number;steps:{geometry:{coordinates:LatLngTuple[]}}[]};
const paths=new Map<string,Leg[]>();

export function useWalkingLegs(stops:Stop[]){
  const coords=stops.filter(s=>!s.flight).map(s=>s.point);
  const url='https://routing.openstreetmap.de/routed-foot/route/v1/foot/'+coords.map(([y,x])=>x+','+y).join(';')+'?overview=false&geometries=geojson&steps=true';
  const [result,set]=useState<{url:string;legs:Leg[]}>();
  const size=coords.length-1;
  useEffect(()=>{
    if(paths.has(url))return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const res=await fetch(url,{signal:controller.signal});
        if(!res.ok)return;
        const raw:OsrmLeg[]=(await res.json()).routes[0].legs;
        const legs=raw.map(leg=>({
          seconds:leg.duration,
          points:leg.steps.flatMap(step=>step.geometry.coordinates.map(([x,y]):LatLngTuple=>[y,x]))
        }));
        if(controller.signal.aborted||legs.length!==size||legs.some(l=>!l.points.length||!Number.isFinite(l.seconds)))return;
        paths.set(url,legs);
        set({url,legs});
      }catch{/* Keep the dotted overview and distance estimate offline. */}
    },350);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[url,size]);
  return result?.url===url?result.legs:paths.get(url);
}

export function travelTime(stops:Stop[],legs:Leg[]|undefined,current:number,next:number){
  if(current<0||next<0)return '';
  let seconds=0;
  for(let i=current;i<next;i++){
    const a=stops[i],b=stops[i+1];
    if(a.flight||b.flight)return 'Такси · ≈ 90 мин';
    const leg=legs?.[i-Number(stops[0].flight)];
    // Approximate a street detour and a walking pace of 4.8 km/h without OSRM.
    seconds+=leg?.seconds??latLng(a.point).distanceTo(b.point)*1.25/80*60;
  }
  return 'Пешком · ≈ '+Math.max(1,Math.round(seconds/60))+' мин';
}
