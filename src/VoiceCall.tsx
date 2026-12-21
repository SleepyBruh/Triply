import {useEffect,useRef,useState} from 'react';
import {Mic,MicOff,PhoneOff,RotateCcw} from 'lucide-react';

type Recognition={
  lang:string;start:()=>void;abort:()=>void;
  onresult:(event:{results:{transcript:string}[][]})=>void;
  onend:()=>void;onerror:(event:{error:string})=>void;
};

function recognition(){
  const api=window as Window & {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};
  return api.SpeechRecognition||api.webkitSpeechRecognition;
}

export function Dictation({write,warn}:{write:(text:string)=>void;warn:(error:string)=>void}){
  const [recording,set]=useState(false);
  const active=useRef<Recognition|null>(null);
  useEffect(()=>()=>{const r=active.current;active.current=null;r?.abort()},[]);
  function start(){
    if(active.current)return active.current.abort();
    const Engine=recognition();
    const fail=()=>warn('Диктовка недоступна. Введите сообщение вручную.');
    if(!Engine)return fail();
    const r=active.current=new Engine();
    r.lang='ru-RU';
    r.onresult=e=>{if(active.current===r)write(e.results[0][0].transcript)};
    r.onerror=e=>{if(e.error!=='aborted'&&active.current===r)fail()};
    r.onend=()=>{if(active.current===r){active.current=null;set(false)}};
    warn('');
    try{r.start();set(true)}catch{active.current=null;fail()}
  }
  return <button type="button" className={recording?'active':''} aria-label="Диктовка" aria-pressed={recording} onClick={start}>{recording?<MicOff/>:<Mic/>}</button>
}

export function VoiceCall({prompt,send,close,choices}:{prompt:string;send:(text:string)=>void;close:()=>void;choices:string[]}){
  const [muted,mute]=useState(false);
  const [phase,status]=useState('Подключаюсь');
  const [seconds,tick]=useState(0);
  const [answer,show]=useState('');
  const [turn,restart]=useState(0);
  const submit=useRef(send);
  submit.current=send;
  function respond(text:string){
    show(text);
    submit.current(text);
    restart(n=>n+1);
  }
  useEffect(()=>{
    const timer=setInterval(()=>tick(n=>n+1),1000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    if(muted){status('На паузе');return}
    const Engine=recognition();
    const synth=window.speechSynthesis;
    let stopped=false;
    let current:Recognition|undefined;
    let timer:number;
    function listen(){
      if(stopped)return;
      if(!Engine){status('Распознавание недоступно');return}
      status('Слушаю вас');
      const r=current=new Engine();
      r.lang='ru-RU';
      r.onresult=e=>{
        if(stopped||r!==current)return;
        current=undefined;
        respond(e.results[0][0].transcript);
      };
      r.onerror=e=>{
        if(stopped||r!==current||e.error==='no-speech')return;
        current=undefined;
        status(e.error==='not-allowed'?'Разрешите доступ к микрофону':'Распознавание недоступно');
      };
      r.onend=()=>{
        if(!stopped&&current===r)timer=window.setTimeout(listen,350);
      };
      try{r.start()}catch{status('Распознавание недоступно')}
    }
    function ask(){
      if(!synth){listen();return}
      status('Triply говорит');
      const voice=new SpeechSynthesisUtterance(prompt);
      voice.lang='ru-RU';
      voice.onend=voice.onerror=()=>{if(!stopped)timer=window.setTimeout(listen,250)};
      synth.speak(voice);
    }
    timer=window.setTimeout(ask,100);
    return ()=>{
      stopped=true;
      clearTimeout(timer);
      current?.abort();
      synth?.cancel();
    };
  },[prompt,turn,muted]);
  const failed=phase.includes('недоступно')||phase.includes('Разрешите');
  return <div className="call">
    <strong>Triply AI · {String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</strong>
    <div className={'sphere '+(muted||failed?'idle':'')}/>
    <div aria-live="polite">{phase}</div>
    <div className="transcript">
      {answer&&<small>Вы · {answer}</small>}
      <h3 key={turn}>{prompt}</h3>
      {failed&&<><p>Можно ответить касанием</p>{choices.map(s=><button key={s} onClick={()=>respond(s)}>{s}</button>)}</>}
    </div>
    <div className="controls">
      <button aria-label={muted?'Включить микрофон':'Выключить микрофон'} onClick={()=>mute(!muted)}>{muted?<MicOff/>:<Mic/>}</button>
      <button aria-label="Завершить звонок" onClick={close}><PhoneOff/></button>
      <button aria-label="Повторить вопрос" onClick={()=>{mute(false);restart(n=>n+1)}}><RotateCcw/></button>
    </div>
  </div>
}
