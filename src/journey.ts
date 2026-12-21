import {places} from './data';

export const cities=[
  ['Москва','Шереметьево','Метрополь','Вареничная №1','Dr. Живаго','moscow',/москв/i],
  ['Санкт-Петербург','Пулково','Астория','Буше','Палкин','peter',/питер|петербург|спб/i],
  ['Казань','Казань','Шаляпин','Дом чая','Татарская усадьба','',/казан/i],
  ['Нижний Новгород','Стригино','Покровка','Пяткинъ','Безухов','',/нижн|новгород/i]
] as const;
export type Journey={id:number,city:number,start:string,days:number,airport:boolean,hotel:string,movie:string,wish:string,delay:number[]};
export const samples:Journey[]=cities.slice(0,2).map((c,i)=>({id:i,city:i,start:i?'2027-07-02':'2027-06-12',days:i?2:3,airport:true,hotel:c[2],movie:'19:00',wish:i?'Музеи и прогулки':'Красивые виды и история',delay:[]}));
export function date(t:Journey,d=0){
  const day=new Date(t.start+'T12:00');
  day.setDate(day.getDate()+d);
  return day.toLocaleDateString('ru',{day:'numeric',month:'short'});
}
export function parseDate(text:string,now=new Date()):string|undefined{
  const ordinals:Record<string,number>={первого:1,второго:2,третьего:3,четвёртого:4,четвертого:4,пятого:5,шестого:6,седьмого:7,восьмого:8,девятого:9,десятого:10,одиннадцатого:11,двенадцатого:12,тринадцатого:13,четырнадцатого:14,пятнадцатого:15,шестнадцатого:16,семнадцатого:17,восемнадцатого:18,девятнадцатого:19,двадцатого:20,тридцатого:30};
  const value=text.toLowerCase().trim().replace(/двадцать\s+(первого|второго|третьего|четвёртого|четвертого|пятого|шестого|седьмого|восьмого|девятого)/g,(_,n:string)=>String(20+ordinals[n])).replace(/тридцать\s+первого/g,'31').replace(/\b(первого|второго)\b/g,match=>String(ordinals[match])).replace(/[а-яё]+/g,word=>ordinals[word]===undefined?word:String(ordinals[word]));
  const months=['январ','феврал','март','апрел','мая','июн','июл','август','сентябр','октябр','ноябр','декабр'];
  let year=now.getFullYear(),month=now.getMonth()+1,day=now.getDate();
  const numeric=value.match(/\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?\b/);
  const written=value.match(/\b(\d{1,2})\s+([а-яё]+)(?:\s+(\d{4}))?/i);
  let explicit=false;
  if(numeric){
    if(numeric[1]){year=+numeric[1];month=+numeric[2];day=+numeric[3];explicit=true}
    else {day=+numeric[4];month=+numeric[5];if(numeric[6]){year=+numeric[6];explicit=true}}
  }else if(written){
    const index=months.findIndex(m=>written[2].startsWith(m));
    if(index<0)return;
    day=+written[1];month=index+1;
    if(written[3]){year=+written[3];explicit=true}
  }else if(/послезавтра/.test(value)){day+=2}
  else if(/завтра/.test(value)){day++}
  else if(!/сегодня/.test(value))return;
  let result=new Date(year,month-1,day,12);
  if(numeric||written){
    if(result.getFullYear()!==year||result.getMonth()!==month-1||result.getDate()!==day)return;
    const today=new Date(now.getFullYear(),now.getMonth(),now.getDate(),12);
    if(!explicit&&result<today)result=new Date(year+1,month-1,day,12);
  }
  return [result.getFullYear(),String(result.getMonth()+1).padStart(2,'0'),String(result.getDate()).padStart(2,'0')].join('-');
}
export function parse(text:string){
  const city=cities.findIndex(c=>c[6].test(text));
  const n=text.match(/([1-5]|один|два|три|четыре|пять)\s*(?:дн|ден)/i)?.[1].toLowerCase();
  const days=Number(n)||['','один','два','три','четыре','пять'].indexOf(n||'');
  const evening=text.replace(/(?<!\d)(шесть|семь|восемь|девять|[6-9])\s+вечера/i,(_,hour:string)=>
    String(12+(Number(hour)||6+['шесть','семь','восемь','девять'].indexOf(hour.toLowerCase()))));
  const movie=evening.match(/(?:кино|сеанс).*?(1[89]|20|21)(?:[:. ]([0-5]\d))?/i);
  return {...city>=0&&{city},...days>0&&{days},.../аэропорт|отел/i.test(text)&&{airport:/аэропорт/i.test(text)},...movie&&{movie:movie[1]+':'+(movie[2]||'00')}};
}
export function timeline(t:Journey,d:number){
  const [city,air,,lunch,dinner]=cities[t.city];
  const hotel='Отель «'+t.hotel+'»';
  const rank=(tags:string[])=>tags.some(tag=>t.wish.toLowerCase().includes(tag.slice(0,4)))?1:0;
  const [a,b,c]=places.filter(p=>p.city===city).sort((a,b)=>rank(b.tags)-rank(a.tags)).slice(d*3,d*3+3);
  const delay=t.delay[d]||0;
  const flight=t.airport&&d===t.days-1;
  const movie=!d&&!flight&&t.movie;
  const time=(m:number)=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  const limit=movie?Number(movie.slice(0,2))*60+Number(movie.slice(3)):flight?1140:1200;
  const stops=[[!d&&t.airport?'08:00':'09:30',!d&&t.airport?'Аэропорт '+air:hotel,!d&&t.airport?'Прилёт · такси до отеля':'Выход из отеля']];
  if(!d&&t.airport)stops.push(['09:30',hotel,'Оставить багаж']);
  stops.push(['10:00',a.name,a.minutes+' мин · знакомство с городом'],['12:00','Обед · '+lunch,'Местная кухня · 1 час'],['13:30',b.name,delay?'Задержка на '+delay+' мин':'Осмотр и время для фото']);
  const walk=900+delay+90+45+60+15<=limit;
  if(walk)stops.push([time(900+delay),c.name,'Прогулка · 45 мин']);
  const dinnerAt=Math.min(limit-75,(walk?990:960)+delay);
  stops.push([time(dinnerAt),'Ужин · '+dinner,'Местная кухня · 1 час']);
  if(movie)stops.push([movie,'Кино','По билетам · 2 часа']);
  const end=movie?limit+150:limit;
  stops.push([time(end),hotel,flight?'Забрать багаж':'Возвращение в отель']);
  if(flight)stops.push([time(end+90),'Аэропорт '+air,end+90>=1440?'Такси · прибытие на следующий день':'Такси · конец маршрута']);
  return stops;
}
