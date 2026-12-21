import {useState} from 'react';
import {BarChart3,Eye,MousePointerClick,Route} from 'lucide-react';
import {demoMetrics,percent,totals,type Metrics} from './partnerData';

type Item={id:number;name:string;status:string};
const labels={views:'Показы',opens:'Открытия карточки',routes:'Добавления в маршрут'} as const;
const format=(n:number)=>n.toLocaleString('ru-RU');
export function PartnerAnalytics({places}:{places:Item[]}){
 const [period,setPeriod]=useState(30);
 const [object,setObject]=useState('all');
 const [metric,setMetric]=useState<keyof Metrics>('views');
 const selected=places.filter(p=>object==='all'||String(p.id)===object);
 const days=Array.from({length:period},(_,i)=>selected.map(p=>demoMetrics(p.id,90)[90-period+i]).reduce((a,b)=>({views:a.views+b.views,opens:a.opens+b.opens,routes:a.routes+b.routes}),{views:0,opens:0,routes:0}));
 const sum=totals(days);
 const max=Math.max(1,...days.map(d=>d[metric]));
 const rows=selected.map(p=>({p,sum:totals(demoMetrics(p.id,90).slice(-period))}));
 return <div className="partner-content analytics">
  <div className="eyebrow-partner">РЕЗУЛЬТАТЫ</div><div className="heading-row"><div><h1>Аналитика</h1><p>Как путешественники находят ваши места и добавляют их в планы.</p></div></div>
  <div className="demo-banner">Демонстрационные показатели только для объекта «Отель Север». Новые объекты показывают нули. Реальные события пока не собираются.</div>
  <div className="analytics-filters"><label>Объект<select value={object} onChange={e=>setObject(e.target.value)}><option value="all">Все объекты</option>{places.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div className="periods" aria-label="Период">{[7,30,90].map(n=><button key={n} aria-pressed={period===n} onClick={()=>setPeriod(n)}>{n} дней</button>)}</div></div>
  <div className="analytics-cards">{([{key:'views',icon:Eye,sub:'Появления в подборках'},{key:'opens',icon:MousePointerClick,sub:'Открытия после показа'},{key:'routes',icon:Route,sub:'Добавления в поездку'}] as const).map(({key,icon:Icon,sub})=><button key={key} className={'analytics-card '+(metric===key?'selected':'')} onClick={()=>setMetric(key)} aria-pressed={metric===key}><Icon/><span>{labels[key]}</span><strong>{format(sum[key])}</strong><small>{sub}</small></button>)}<div className="analytics-card"><BarChart3/><span>В маршрут из открытий</span><strong>{percent(sum.routes,sum.opens)}</strong><small>Добавления / открытия</small></div></div>
  <div className="analytics-grid"><div className="info-card chart-card"><div className="section-title"><div><h2>{labels[metric]} по дням</h2><p>Последние {period} дней · наведите на столбец</p></div><b>{format(sum[metric])}</b></div><div className="daily-chart" aria-label={labels[metric]+' за '+period+' дней'}>{days.map((d,i)=>{const date=new Date();date.setDate(date.getDate()-(period-1-i));const title=date.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})+' · '+format(d[metric]);return <span key={i} title={title} aria-label={title} style={{height:Math.max(d[metric]?3:0,d[metric]/max*100)+'%'}}/>})}</div><div className="chart-caption"><span>{period} дней назад</span><span>Сегодня</span></div></div>
  <div className="info-card funnel"><h2>Воронка интереса</h2><p>От показа до включения в поездку</p>{(['views','opens','routes'] as const).map(k=><div key={k}><div><span>{labels[k]}</span><b>{format(sum[k])}</b></div><div className="funnel-track"><i style={{width:(sum.views?sum[k]/sum.views*100:0)+'%'}}/></div></div>)}<small>Открытия от показов · {percent(sum.opens,sum.views)}<br/>В маршрут от открытий · {percent(sum.routes,sum.opens)}</small></div></div>
  <div className="info-card performance"><div className="section-title"><div><h2>По объектам</h2><p>Сравнение за выбранный период</p></div></div><div className="table-scroll"><table><thead><tr><th>Объект</th><th>Показы</th><th>Открытия</th><th>В маршрут</th><th>Конверсия</th></tr></thead><tbody>{rows.map(({p,sum:s})=><tr key={p.id}><td><b>{p.name}</b><small>{p.status}</small></td><td>{format(s.views)}</td><td>{format(s.opens)}</td><td>{format(s.routes)}</td><td>{percent(s.routes,s.opens)}</td></tr>)}</tbody></table></div></div>
 </div>
}
