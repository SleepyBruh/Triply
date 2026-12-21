import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUp,BatteryFull,ChevronLeft,ChevronRight,LogOut,Mic,Plane,Plus,Signal,Sparkles,Wifi,Volume2,VolumeX,MapPin,LockKeyhole} from 'lucide-react';
import {cities,date,parse,samples,timeline,type Journey} from './journey';
import './mobile.css';

const slides=[
  ['lake','Путешествуйте','в своём ритме','Расскажите о поездке. Triply составит маршрут и изменит его, если планы поменяются.'],
  ['moscow','Весь маршрут','в одном месте','От аэропорта до отеля, от завтрака до вечернего сеанса. На каждый день поездки.'],
  ['alps','Задержались','по пути?','Скажите, сколько времени нужно. Triply перестроит день и сохранит то, что нельзя перенести.']
];
function Welcome({go}:{go:(page:string)=>void}){
  const [i,set]=useState(0);
  const [photo,title,accent,body]=slides[i];
  const touch=useRef(0);
  return <section className="welcome" onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{
    const dx=e.changedTouches[0].clientX-touch.current;
    if(Math.abs(dx)>50)set((i+(dx<0?1:2))%3);
  }}>
    <div className="hero" style={{backgroundImage:'url(./'+photo+'.jpg)'}} onClick={()=>set((i+1)%3)}>
      <div className="logo"><svg width="40" height="40" viewBox="0 0 40 40"><path fill="currentColor" d="M2 17Q0 15 4 14L36 3Q40 2 38 7L25 37Q23 40 21 36L16 24 31 10 12 21Z"/></svg>Triply</div>
      <svg className="trail" viewBox="0 0 390 120"><path d="M-5 99C86 42 110 112 173 68S127 22 150 63Q190 119 298 34" stroke="white" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round" fill="none"/><Plane x="298" y="7" size={37} fill="white" strokeWidth={1}/></svg>
    </div>
    <div className="intro">
      <nav>{slides.map((s,j)=><button key={j} aria-label={s[1]} className={j===i?'on':''} onClick={()=>set(j)}/>)}</nav>
      <h1>{title}<br/><em>{accent}</em></h1>
      <p>{body}</p>
      <button className="primary" onClick={()=>go('login')}>Войти <ArrowRight/></button>
      <button className="secondary" onClick={()=>go('register')}>Создать аккаунт</button>
    </div>
  </section>
}

type Speech={lang:string,start:()=>void,abort:()=>void,onresult:(e:{results:{transcript:string}[][]})=>void,onend:()=>void,onerror:()=>void};
const example='Хочу в Петербург на три дня. Люблю музеи и прогулки';
const questions=['Куда хотите поехать и что вам интересно?','Сколько дней вы проведёте в городе?','Откуда начнём и куда вернёмся?','Есть планы на первый вечер, которые нельзя сдвигать?'];
const options=[[example,'В Москву на два дня, хочу красивые виды','Казань','Нижний Новгород'],['Два дня','Три дня','Пять дней'],['Из аэропорта и обратно','От отеля и обратно'],['Кино в 19:00','Нет, вечер свободен']];
function Chat({finish,adjust}:{finish:(data:Partial<Journey>)=>void,adjust:boolean}){
  const [messages,record]=useState<string[]>([]);
  const [data,update]=useState<Partial<Journey>>({});
  const [input,type]=useState('');
  const [sound,toggle]=useState(false);
  const [listening,listen]=useState(false);
  const rec=useRef<Speech|null>(null);
  const end=useRef<HTMLDivElement>(null);
  const step=data.city===undefined?0:!data.days?1:data.airport===undefined?2:3;
  const question=adjust?'На сколько вы задержались на дневной остановке? Учту время ужина и билеты.':questions[step];
  const [error,warn]=useState('');
  useEffect(()=>{
    end.current?.scrollIntoView();
    if(sound&&window.speechSynthesis){
      const voice=new SpeechSynthesisUtterance(error||question);
      voice.lang='ru-RU';
      window.speechSynthesis.speak(voice);
    }
    return ()=>window.speechSynthesis?.cancel();
  },[question,sound,error,messages]);
  useEffect(()=>()=>rec.current?.abort(),[]);
  function send(text:string){
    if(!text.trim())return;
    type('');warn('');
    if(adjust){
      const min=/полчас/i.test(text)?30:/полтора часа/i.test(text)?90:/час/i.test(text)?60:Number(text.match(/\d+/)?.[0]);
      if(!min||min>90)return warn('Укажите задержку от 1 до 90 минут.');
      return finish({delay:[min]});
    }
    const next={...data,...parse(text)};
    if(/без кино|нет|свобод/i.test(text))next.movie='';
    record([...messages,question,text]);
    if(next.city!==undefined&&next.days&&next.airport!==undefined&&next.movie!==undefined)
      return finish({...next,wish:[...messages.filter((_,i)=>i%2),text].join('. ')});
    update(next);
    if(step===0&&next.city===undefined)warn('Пока доступны Москва, Петербург, Казань и Нижний Новгород. Выберите город.');
    if(step===1&&!next.days)warn('Выберите от одного до пяти дней.');
    if(step===3)warn('Укажите время кино с 18 до 21 часа или выберите свободный вечер.');
  }
  function speak(){
    if(listening)return rec.current?.abort();
    const api=window as Window & {SpeechRecognition?:new()=>Speech,webkitSpeechRecognition?:new()=>Speech};
    const Engine=api.SpeechRecognition||api.webkitSpeechRecognition;
    const fail=()=>{listen(false);warn('Микрофон недоступен. Напишите ответ или выберите подсказку.')};
    if(!Engine)return fail();
    window.speechSynthesis?.cancel();
    const r=rec.current=new Engine();
    r.lang='ru-RU';r.onend=()=>listen(false);r.onerror=fail;
    r.onresult=e=>{toggle(true);send(e.results[0][0].transcript)};
    listen(true);r.start();
  }
  return <><div className="scroll">
    <button className="chip" onClick={()=>toggle(!sound)}>{sound?<Volume2/>:<VolumeX/>} Озвучка {sound?'включена':'выключена'}</button>
    {messages.map((m,i)=><div key={i} className={i%2?'reply':'bubble'}>{m}</div>)}
    <div className="bubble"><Sparkles/> {question}</div>
    {error&&<p>{error}</p>}
    {(adjust?['Задержались на 45 минут','На час','На 30 минут']:options[step]).map(s=><button key={s} className="chip" onClick={()=>send(s)}>{s}</button>)}
    <div ref={end}/>
  </div><form className="composer" onSubmit={e=>{e.preventDefault();send(input)}}>
    <input placeholder={listening?'Слушаю…':'Ваше сообщение'} value={input} onChange={e=>type(e.target.value)}/>
    <button type="button" aria-label="Микрофон" className={listening?'active':''} onClick={speak}><Mic/></button>
    <button aria-label="Отправить" className="active"><ArrowUp/></button>
  </form></>
}
const titles:Record<string,string>={login:'Вход',register:'Регистрация',chat:'Triply AI',review:'Проверьте детали',adjust:'Изменить планы',confirm:'Новый план'};
function Cover({trip}:{trip:Journey}){
  const [name,,,,,img]=cities[trip.city];
  return <div className="cover" style={{backgroundImage:img?'linear-gradient(transparent,#10132dda),url(./'+img+'.jpg)':undefined}}>
    <strong>{name}</strong><span>{date(trip)} — {date(trip,trip.days-1)} · {trip.days} {['','день','дня','дня','дня','дней'][trip.days]}</span>
  </div>
}
export default function Mobile(){
  const [page,go]=useState('welcome');
  const [trips,setTrips]=useState<Journey[]>(()=>JSON.parse(localStorage.getItem('journeys')||'null')||samples);
  const [trip,set]=useState<Journey>(samples[0]);
  const [day,select]=useState(0);
  const [minutes,delay]=useState(0);
  const [name,user]=useState('Саша');
  const [city,air,hotel]=cities[trip.city];
  const pending={...trip,delay:Array.from({length:trip.days},(_,i)=>i===day?minutes:trip.delay[i]||0)};
  const before=timeline(trip,day);
  const after=timeline(pending,day);
  function open(t:Journey){set(t);select(0);go('route')}
  function save(t:Journey){
    const list=[t,...trips.filter(item=>item.id!==t.id)];
    localStorage.setItem('journeys',JSON.stringify(list));setTrips(list);set(t);go('route');
  }
  useEffect(()=>{
    if(page!=='loading')return;
    const timer=setTimeout(()=>save(trip),1350);
    return ()=>clearTimeout(timer);
  },[page]);
  const back:Record<string,string>={review:'chat',chat:'list',route:'list',adjust:'route',confirm:'route'};
  return <>
    <svg className="terrain" viewBox="0 0 1400 900" preserveAspectRatio="xMidYMid slice">
      {Array.from({length:32},(_,i)=><g key={i} transform={'translate('+(-i*15)+' '+(-i*13)+')'}><path d="M-50 790C320 660 20 430 301 372S328 36 710 -60"/><path transform={'rotate(180 700 450) translate('+(-i*30)+' '+(-i*26)+')'} d="M-50 790C320 660 20 430 301 372S328 36 710 -60"/></g>)}
    </svg>
    <main className="phone">
      <div className={'status '+(page==='welcome'?'white':'')}>9:41<i/><div><Signal size={17} fill="currentColor"/><Wifi size={17}/><BatteryFull/></div></div>
      {page==='welcome'?<Welcome go={go}/>:<section key={page} className="page">
        {page!=='list'&&page!=='loading'&&<header><button aria-label="Назад" onClick={()=>go(back[page]||'welcome')}><ChevronLeft/></button>{page==='route'?city:titles[page]}</header>}
        {(page==='login'||page==='register')&&<form className="scroll auth" onSubmit={e=>{e.preventDefault();go('list')}}>
          <div className="orb"><Plane/></div>
          <h2>{page==='login'?'С возвращением!':'Давайте знакомиться'}</h2>
          {page==='register'&&<label>Имя<input required placeholder="Ваше имя" onChange={e=>user(e.target.value)}/></label>}
          <label>Почта<input type="email" required placeholder="name@example.com"/></label>
          <label>Пароль<input type="password" autoComplete="off" required placeholder="Введите пароль"/></label>
          <button className="primary">{page==='login'?'Войти':'Создать аккаунт'}</button>
          <button type="button" className="secondary" onClick={()=>{user('Саша');go('list')}}>Продолжить как гость</button>
          <p>Демоверсия · используйте вымышленные данные</p>
        </form>}
        {page==='list'&&<><div className="scroll">
          <div className="row">Привет, {name}! <button aria-label="Выйти" onClick={()=>go('welcome')}><LogOut/></button></div>
          <h2>Мои маршруты</h2>
          {trips.map(t=><button className="card" key={t.id} onClick={()=>open(t)}><Cover trip={t}/><ChevronRight/></button>)}
        </div><button className="primary" onClick={()=>go('chat')}><Plus/>Создать маршрут</button></>}
        {page==='chat'&&<Chat adjust={false} finish={data=>{
          set({...samples[0],...data,id:Date.now(),hotel:cities[data.city!][2],start:'',delay:[]});select(0);go('review');
        }}/>}
        {page==='review'&&<form className="review" onSubmit={e=>{e.preventDefault();go('loading')}}>
          <div className="scroll">
            <h2>{city}</h2><p>{trip.wish}</p>
            <label>Первый день<input type="date" required value={trip.start} onChange={e=>set({...trip,start:e.target.value})}/></label>
            <label>Дней в поездке<select value={trip.days} onChange={e=>set({...trip,days:+e.target.value})}>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
            <label>Начало и конец<select value={+trip.airport} onChange={e=>set({...trip,airport:!!+e.target.value})}><option value="1">Аэропорт {air} · прилёт в 08:00</option><option value="0">Отель · выход в 09:30</option></select></label>
            <label>Отель · предлагаю «{hotel}»<input required value={trip.hotel} onChange={e=>set({...trip,hotel:e.target.value})}/></label>
            <label>Кино в первый день · можно оставить пустым<input type="time" min="18:00" max="21:59" value={trip.movie} onChange={e=>set({...trip,movie:e.target.value})}/></label>
          </div><button className="primary"><Sparkles/>Построить маршрут</button>
        </form>}
        {page==='loading'&&<div className="loading"><div className="orb"><Sparkles/></div><h2>Собираю маршрут…</h2><p>Подбираю места и время на дорогу</p></div>}
        {page==='route'&&<><div className="scroll" key={day}>
          <Cover trip={trip}/>
          <div className="days">{Array.from({length:trip.days},(_,i)=><button key={i} className={day===i?'active':''} onClick={()=>select(i)}>День {i+1}</button>)}</div>
          {!!trip.delay[day]&&<p>Учтена задержка на {trip.delay[day]} мин</p>}
          {before.map(([time,title,desc],i)=><article key={i}><b>{time}</b>{title==='Кино'?<LockKeyhole/>:<MapPin/>}<div>{title}<small>{desc}</small></div></article>)}
        </div><button className="primary" onClick={()=>go('adjust')}><Sparkles/>Изменить планы</button></>}
        {page==='adjust'&&<Chat adjust finish={data=>{delay(data.delay![0]);go('confirm')}}/>}
        {page==='confirm'&&<><div className="scroll">
          <h2>День {day+1} · +{minutes} мин</h2>
          <p>{!day&&trip.movie?'Кино останется в '+trip.movie+'.':'Время возвращения сохранено.'} Закладываю 15 минут на дорогу после ужина.</p>
          {before.filter(s=>!after.some(a=>a[1]===s[1])).map(s=><p key={s[1]}>Пропустим остановку «{s[1]}», чтобы успеть вовремя.</p>)}
          {after.slice(day===0&&trip.airport?4:3).map(([time,title,desc])=>{
            const old=before.find(s=>s[1]===title)?.[0];
            return <article key={title}><b>{old!==time&&<del>{old}</del>}{time}</b><MapPin/><div>{title}<small>{desc}</small></div></article>
          })}
        </div><button className="primary" onClick={()=>save(pending)}>Применить изменения</button></>}
      </section>}
    </main>
  </>
}

