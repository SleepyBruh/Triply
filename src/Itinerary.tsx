import {useMemo,useState} from 'react';
import {ChevronRight,Clapperboard,Layers,List,Map,MapPin,Plane,Sparkles,Utensils,X} from 'lucide-react';
import {DayMap} from './DayMap';
import {date,type Journey} from './journey';
import {stopsFor} from './stops';

const modes=[['Список',List],['Гибрид',Layers],['Карта',Map]] as const;
export function Itinerary({trip,day,select,adjust}:{trip:Journey;day:number;select:(i:number)=>void;adjust:()=>void}){
  const stops=useMemo(()=>stopsFor(trip,day),[trip,day]);
  const [mode,view]=useState(1);
  const [index,show]=useState(-1);
  const [focus,center]=useState(-1);
  const item=stops[index];
  const total=stops.reduce((sum,s)=>sum+s.cost,0).toLocaleString('ru');
  return <div className="itinerary">
    <div className="modes">{modes.map(([title,Icon],i)=><button key={i} aria-pressed={i===mode} onClick={()=>view(i)}><Icon/>{title}</button>)}</div>
    <div className="days">{Array.from({length:trip.days},(_,i)=><button key={i} className={day===i?'active':''} onClick={()=>{center(-1);select(i)}}>День {i+1}<small>{date(trip,i)}</small></button>)}</div>
    {mode!==0&&<div className={mode===1?'split':'full'}><DayMap key={day} stops={stops} select={i=>{center(-1);show(i)}} focus={focus}/></div>}
    <div className="summary">{trip.delay[day]?'Задержка +'+trip.delay[day]+' мин':stops.length+' '+(stops.length<5?'остановки':'остановок')}<b>≈ {total} ₽</b></div>
    {mode!==2&&<div key={day} className="scroll schedule">
      {stops.map((s,i)=><button key={i} className="stop" onClick={()=>show(i)} style={{animationDelay:i*35+'ms'}}>
        <time>{s.time}</time><i>{i+1}</i><span>{s.title}<small>{s.desc} · {s.price}</small></span><ChevronRight/>
      </button>)}
    </div>}
    <button className="primary" onClick={adjust}><Sparkles/>Изменить планы</button>
    {item&&<div className="shade" onClick={()=>show(-1)}>
      <div role="dialog" aria-label={item.title} className="sheet" onClick={e=>e.stopPropagation()}>
        <div className="row"><strong>{item.flight?<Plane/>:item.meal?<Utensils/>:item.cinema?<Clapperboard/>:<MapPin/>} № {index+1} · {item.time}</strong><button aria-label="Закрыть" onClick={()=>show(-1)}><X/></button></div>
        <h2>{item.title}</h2><b>{item.category}</b>
        <p>{item.details}</p><div className="row">{item.price}<small>Оценка на человека</small></div>
        {stops.map((s,i)=>i!==index&&item.point===s.point&&<button className="chip" key={i} onClick={()=>show(i)}>№ {i+1} · {s.time} · {s.desc}</button>)}
        <button className="primary" onClick={()=>{view(2);center(index);show(-1)}}><Map/>Показать на карте</button>
      </div>
    </div>}
  </div>
}
