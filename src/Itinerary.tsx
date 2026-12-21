import {useMemo,useRef,useState} from 'react';
import {Check,ChevronRight,ChevronUp,Clapperboard,Map,MapPin,Plane,Sparkles,Utensils,X} from 'lucide-react';
import {travelTime,useWalkingLegs} from './walking';
import {DayMap} from './DayMap';
import {date,type Journey} from './journey';
import {stopsFor} from './stops';

export function Itinerary({trip,day,select,adjust}:{trip:Journey;day:number;select:(i:number)=>void;adjust:()=>void}){
  const stops=useMemo(()=>stopsFor(trip,day),[trip,day]);
  const [expanded,expand]=useState(false);
  const [offset,move]=useState<number|null>(null);
  const drag=useRef({start:0,height:0,moved:false});
  const [index,show]=useState(-1);
  const [focus,center]=useState(-1);
  const item=stops[index];
  const key='triply-visits-'+trip.id;
  const stopKeys=stops.map((s,i)=>[day,s.title,stops.slice(0,i).filter(other=>other.title===s.title).length].join(':'));
  const [visited,mark]=useState<string[]>(()=>{
    const saved=localStorage.getItem(key);
    if(saved)return JSON.parse(saved);
    return trip.id<2?stopsFor(trip,0).slice(0,2).map(s=>'0:'+s.title+':0'):[];
  });
  const done=stopKeys.map(id=>visited.includes(id));
  const current=stopKeys.indexOf([...visited].reverse().find(id=>stopKeys.includes(id))??'');
  const next=done.indexOf(false,current+1);
  const legs=useWalkingLegs(stops);
  const eta=travelTime(stops,legs,current,next);
  const count=done.filter(Boolean).length;
  function toggleVisit(){
    const id=stopKeys[index];
    const updated=visited.includes(id)?visited.filter(value=>value!==id):[...visited,id];
    localStorage.setItem(key,JSON.stringify(updated));
    mark(updated);
    expand(false);
    show(-1);
    center(-1);
  }
  const total=stops.reduce((sum,s)=>sum+s.cost,0).toLocaleString('ru');
  return <div className="itinerary">
    <div className="days">{Array.from({length:trip.days},(_,i)=><button key={i} className={day===i?'active':''} onClick={()=>{center(-1);select(i)}}>День {i+1}<small>{date(trip,i)}</small></button>)}</div>
    <div className="routeStage" onKeyDown={e=>{if(e.key==='Escape')expand(false)}}>
      <div className="mapArea" inert={expanded}>
        <DayMap key={day} stops={stops} select={i=>{center(-1);show(i)}} focus={focus} next={next} current={current} legs={legs}/>
      </div>
      {expanded&&<button className="dismiss" aria-label="Вернуться к карте" onClick={()=>expand(false)}/>}
      <div className={'drawer'+(expanded?' open':'')} style={offset===null?undefined:{transform:'translateY('+offset+'px)',transition:'none'}}>
        <button className="handle" aria-expanded={expanded} aria-controls="stops"
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return;
            const el=e.currentTarget;
            el.setPointerCapture(e.pointerId);
            drag.current={start:e.clientY,height:el.parentElement!.offsetHeight-el.offsetHeight,moved:false};
          }}
          onPointerMove={e=>{
            if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
            const {start,height}=drag.current;
            const delta=e.clientY-start;
            if(Math.abs(delta)<5&&!drag.current.moved)return;
            drag.current.moved=true;
            move(Math.max(0,Math.min(height,(expanded?0:height)+delta)));
          }}
          onPointerUp={e=>{
            if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
            const delta=e.clientY-drag.current.start;
            if(Math.abs(delta)>30)expand(delta<0);
            move(null);
          }}
          onPointerCancel={()=>move(null)}
          onClick={e=>{if(!e.detail||!drag.current.moved)expand(!expanded)}}>
          <span aria-live="polite">
            <small>{expanded?'Маршрут дня':next<0?count+' из '+stops.length+' пройдено':'Далее · '+stops[next].time}{trip.delay[day]?' · +'+trip.delay[day]+' мин':''}</small>
            {expanded?count+' из '+stops.length+' пройдено':next<0?(count===stops.length?'День завершён':'Конец маршрута'):stops[next].title}
          </span>
          <b>{!expanded&&eta?eta.replace(' · ','\n'):'от ≈ '+total+' ₽'}</b><ChevronUp/>
        </button>
        <div key={day} id="stops" inert={!expanded} className="scroll schedule">
          <p>План и бюджет примерные. Билеты в музеи и проживание не включены, адреса и время работы нужно уточнить.</p>
          {stops.map((s,i)=><button key={i} className={'stop'+(done[i]?' visited':i===next?' upcoming':'')} onClick={()=>show(i)} style={{animationDelay:i*35+'ms'}}>
            <time>{s.time}</time><i>{done[i]?<Check aria-label="Пройдено"/>:i+1}</i><span>{s.title}<small>{i===next&&eta?eta+' · ':''}{s.desc} · {s.price}</small></span><ChevronRight/>
          </button>)}
        </div>
      </div>
    </div>
    <button className="primary" onClick={adjust}><Sparkles/>Изменить планы</button>
    {item&&<div className="shade" onClick={()=>show(-1)}>
      <div role="dialog" aria-label={item.title} className="sheet" onClick={e=>e.stopPropagation()}>
        <div className="row"><strong>{item.flight?<Plane/>:item.meal?<Utensils/>:item.cinema?<Clapperboard/>:<MapPin/>} № {index+1} · {item.time}</strong><button aria-label="Закрыть" onClick={()=>show(-1)}><X/></button></div>
        <h2>{item.title}</h2><b>{item.category}</b>
        <p>{item.details}</p><div className="row">{item.price}<small>Оценка на человека</small></div>
        {item.title==='Эрмитаж'&&<a href="https://hermitagemuseum.org/tickets?lng=ru" target="_blank" rel="noreferrer">Проверить билеты Эрмитажа ↗</a>}
        {item.title==='Третьяковская галерея'&&<a href="https://www.tretyakovgallery.ru/for-visitors/museums/istoricheskoe-zdanie/" target="_blank" rel="noreferrer">Проверить билеты галереи ↗</a>}
        {stops.map((s,i)=>i!==index&&item.point===s.point&&<button className="chip" key={i} onClick={()=>show(i)}>№ {i+1} · {s.time} · {s.desc}</button>)}
        <button className="primary" onClick={toggleVisit}><Check/>{done[index]?'Отменить отметку':'Я на месте'}</button>
        <button className="secondary" onClick={()=>{expand(false);center(index);show(-1)}}><Map/>Показать на карте</button>
      </div>
    </div>}
  </div>
}
