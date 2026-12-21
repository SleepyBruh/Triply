import {Itinerary} from './Itinerary';
import {Dictation,VoiceCall} from './VoiceCall';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUp,BatteryFull,ChevronLeft,ChevronRight,LogOut,Phone,Plane,Route,Plus,Signal,Sparkles,Wifi,MapPin} from 'lucide-react';
import {cities,date,parse,parseDate,samples,timeline,type Journey} from './journey';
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
      <div className="logo"><Route size={38} strokeWidth={2.6}/>triply</div>
      <svg className="trail" viewBox="0 0 390 120"><path d="M-5 99C86 42 110 112 173 68S127 22 150 63Q190 119 298 34" stroke="white" strokeWidth="2" strokeDasharray="5 7" strokeLinecap="round" fill="none"/><Plane x="298" y="7" size={37} fill="white" strokeWidth={1}/></svg>
    </div>
    <div className="intro" key={i}>
      <nav>{slides.map((s,j)=><button key={j} aria-label={s[1]} className={j===i?'on':''} onClick={()=>set(j)}/>)}</nav>
      <h1>{title}<br/><em>{accent}</em></h1>
      <p>{body}</p>
      <button className="primary" onClick={()=>go('login')}>Войти <ArrowRight/></button>
      <button className="secondary" onClick={()=>go('register')}>Создать аккаунт</button>
      <a className="partner-link" href="#partner">Для партнёров <ArrowRight size={15}/></a>
    </div>
  </section>
}

const example='Хочу в Петербург на три дня. Люблю музеи и прогулки';
const questions=['Куда хотите поехать и что вам интересно?','Сколько дней вы проведёте в городе?','Когда начинается поездка? Назовите дату, например 12 июня 2027 года.','Откуда начнём и куда вернёмся?','В каком отеле остановитесь?','Есть планы на первый вечер, которые нельзя сдвигать?'];
const options=[[example,'В Москву на два дня, хочу красивые виды','Казань','Нижний Новгород'],['Два дня','Три дня','Пять дней'],['Завтра','Послезавтра'],['Из аэропорта и обратно','От отеля и обратно'],[],['Кино в 19:00','Нет, вечер свободен']];
function Chat({finish,adjust}:{finish:(data:Partial<Journey>)=>void,adjust:boolean}){
  const [messages,record]=useState<string[]>([]);
  const [data,update]=useState<Partial<Journey>>({});
  const [input,type]=useState('');
  const [call,connect]=useState(false);
  const end=useRef<HTMLDivElement>(null);
  const step=data.city===undefined?0:!data.days?1:!data.start?2:data.airport===undefined?3:!data.hotel?4:5;
  const question=adjust?'На сколько вы задержались на дневной остановке? Учту время ужина и билеты.':questions[step];
  const [error,warn]=useState('');
  useEffect(()=>{
    end.current?.scrollIntoView();
  },[question,messages,error,call]);
  function send(text:string){
    if(!text.trim())return;
    type('');warn('');
    if(adjust){
      const min=/полчас/i.test(text)?30:/полтора часа/i.test(text)?90:/час/i.test(text)?60:Number(text.match(/\d+/)?.[0]);
      if(!min||min>90)return warn('Укажите задержку от 1 до 90 минут.');
      return finish({delay:[min]});
    }
    const next={...data,...parse(step===5&&!/кино|сеанс/i.test(text)?'Кино '+text:text)};
    if(step===2)next.start=parseDate(text);
    if(step===4)next.hotel=/предлож|любой|не знаю|ещ[её] не/i.test(text)?cities[next.city!][2]:text.replace(/^\s*(?:отель|гостиница)\s*/i,'').replace(/^[«"']|[»"']$/g,'').trim();
    if(step===5&&/без кино|нет|свобод|никаких|не планирую/i.test(text))next.movie='';
    record([...messages,question,text]);
    if(next.city!==undefined&&next.days&&next.start&&next.airport!==undefined&&next.hotel&&next.movie!==undefined)
      return finish({...next,wish:next.wish||messages[1]||text});
    if(step===0&&next.city!==undefined)next.wish=text;
    update(next);
    if(step===0&&next.city===undefined)warn('Пока доступны Москва, Петербург, Казань и Нижний Новгород. Выберите город.');
    if(step===1&&!next.days)warn('Выберите от одного до пяти дней.');
    if(step===2&&!next.start)warn('Назовите дату, например 12.06.2027, или выберите её в календаре.');
    if(step===3&&next.airport===undefined)warn('Выберите аэропорт или отель.');
    if(step===4&&!next.hotel)warn('Назовите отель или выберите предложенный вариант.');
    if(step===5&&next.movie===undefined)warn('Укажите время кино с 18 до 21 часа или выберите свободный вечер.');
  }
  const choices=adjust?['Задержались на 45 минут','На час','На 30 минут']:step===4?['Предложи отель «'+cities[data.city!][2]+'»']:options[step];
  if(call)return <VoiceCall prompt={error||question} send={send} close={()=>connect(false)} choices={choices}/>;
  return <><button className="dial" onClick={()=>connect(true)}><Phone/>Позвонить Triply AI</button><div className="scroll">
    {messages.map((m,i)=><div key={i} className={i%2?'reply':'bubble'}>{m}</div>)}
    <div className="bubble" key={question}><Sparkles/> {question}</div>
    {error&&<p>{error}</p>}
    {choices.map(s=><button key={s} className="chip" onClick={()=>send(s)}>{s}</button>)}
    {!adjust&&step===2&&<label>Выбрать дату<input type="date" onChange={e=>{if(e.target.value)send(e.target.value)}}/></label>}
    <div ref={end}/>
  </div><form className="composer" onSubmit={e=>{e.preventDefault();send(input)}}>
    <input placeholder="Ваше сообщение" value={input} onChange={e=>type(e.target.value)}/>
    <Dictation write={type} warn={warn}/>
    <button aria-label="Отправить" className="active"><ArrowUp/></button>
  </form></>
}
const titles:Record<string,string>={login:'Вход',register:'Регистрация',chat:'Triply AI',review:'Проверьте детали',adjust:'Изменить планы',confirm:'Новый план'};
function Cover({trip}:{trip:Journey}){
  const [name,,,,,img]=cities[trip.city];
  return <div className="cover" style={{backgroundImage:img?'linear-gradient(transparent,#082726e6),url(./'+img+'.jpg)':undefined}}>
    <strong>{name}</strong><span>{date(trip)}{trip.days>1&&' — '+date(trip,trip.days-1)} · {trip.days} {['','день','дня','дня','дня','дней'][trip.days]}</span>
  </div>
}
function Clock(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const timer=setInterval(()=>setNow(new Date()),1000);
    return ()=>clearInterval(timer);
  },[]);
  return <time>{now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</time>;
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
      <div className={'status '+(page==='welcome'?'white':'')}><Clock/><i/><div><Signal size={17} fill="currentColor"/><Wifi size={17}/><BatteryFull/></div></div>
      {page==='welcome'?<Welcome go={go}/>:<section key={page} className="page">
        {page!=='list'&&page!=='loading'&&<header><button aria-label="Назад" onClick={()=>go(back[page]||'welcome')}><ChevronLeft/></button>{page==='route'?city:titles[page]}</header>}
        {(page==='login'||page==='register')&&<form className="scroll auth" onSubmit={e=>{e.preventDefault();go('list')}}>
          <div className="orb"><Route/></div>
          <h2>{page==='login'?'С возвращением!':'Давайте знакомиться'}</h2>
          {page==='register'&&<label>Имя<input required placeholder="Ваше имя" onChange={e=>user(e.target.value)}/></label>}
          <label>Номер телефона<input type="tel" autoComplete="tel" required placeholder="+7 999 123 45 67" onChange={e=>e.target.setCustomValidity(/^\d{10,15}$/.test(e.target.value.replace(/\D/g,''))?'':'Введите от 10 до 15 цифр')}/></label>
          <button className="primary">{page==='login'?'Войти':'Создать аккаунт'}</button>
          <div className="or">или через</div>
          <div className="providers">
            <button type="button" onClick={()=>{user('Саша');go('list')}}><i>Я</i>Яндекс ID</button>
            <button type="button" onClick={()=>{user('Саша');go('list')}}><i>VK</i>VK ID</button>
          </div>
          <button type="button" className="secondary" onClick={()=>{user('Саша');go('list')}}>Продолжить как гость</button>
          <p>Демоверсия · используйте вымышленные данные</p>
        </form>}
        {page==='list'&&<><div className="scroll">
          <div className="row">Привет, {name}! <button aria-label="Выйти" onClick={()=>{user('Саша');go('welcome')}}><LogOut/></button></div>
          <h2>Мои маршруты</h2>
          {trips.map(t=><button className="card" key={t.id} onClick={()=>open(t)}><Cover trip={t}/><ChevronRight/></button>)}
        </div><button className="primary" onClick={()=>go('chat')}><Plus/>Создать маршрут</button></>}
        {page==='chat'&&<Chat adjust={false} finish={data=>{
          set({...samples[0],...data,id:Date.now(),delay:[]});select(0);go('review');
        }}/>}
        {page==='review'&&<form className="review" onSubmit={e=>{e.preventDefault();go('loading')}}>
          <div className="scroll">
            <h2>{city}</h2><p>{trip.wish}</p>
            <label>Первый день<input type="date" required value={trip.start} onChange={e=>set({...trip,start:e.target.value})}/></label>
            <label>Дней в поездке<select value={trip.days} onChange={e=>set({...trip,days:+e.target.value})}>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></label>
            <label>Начало и конец<select value={+trip.airport} onChange={e=>set({...trip,airport:!!+e.target.value})}><option value="1">Аэропорт {air} · прилёт в 08:00</option><option value="0">Отель · выход в 09:30</option></select></label>
            <label>Отель · предлагаю «{hotel}»<input required value={trip.hotel} onChange={e=>set({...trip,hotel:e.target.value})}/></label>
            <label>Кино в первый день · можно оставить пустым<input type="time" min="18:00" max="21:59" value={trip.movie} onChange={e=>set({...trip,movie:e.target.value})}/></label>
            {trip.days===1&&trip.airport&&trip.movie&&<p>В однодневной поездке с вылетом в этот же день кино исключено, чтобы оставить время на трансфер.</p>}
          </div><button className="primary"><Sparkles/>Построить маршрут</button>
        </form>}
        {page==='loading'&&<div className="loading"><div className="orb"><Sparkles/></div><h2>Собираю маршрут…</h2><p>Подбираю места и время на дорогу</p></div>}
        {page==='route'&&<Itinerary trip={trip} day={day} select={select} adjust={()=>go('adjust')}/>}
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

