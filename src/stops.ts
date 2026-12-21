import type {LatLngTuple} from 'leaflet';
import {places} from './data';
import {cities,timeline,type Journey} from './journey';

// Approximate demo points for airport, lodging, lunch, dinner and cinema.
const anchors:LatLngTuple[][]=[
  [[55.973,37.414],[55.7586,37.6215],[55.751,37.596],[55.7567,37.6135],[55.753,37.604]],
  [[59.8,30.263],[59.9318,30.3089],[59.936,30.318],[59.932,30.348],[59.934,30.335]],
  [[55.606,49.279],[55.7868,49.122],[55.788,49.118],[55.782,49.117],[55.787,49.126]],
  [[56.23,43.785],[56.319,44.002],[56.329,43.99],[56.328,43.994],[56.321,44.003]]
];
export function stopsFor(trip:Journey,day:number){
  const [airport,hotel,lunch,dinner,movie]=anchors[trip.city];
  return timeline(trip,day).map(([time,title,desc])=>{
    const place=places.find(p=>p.name===title&&p.city===cities[trip.city][0]);
    const flight=title.startsWith('Аэропорт');
    const meal=title.startsWith('Обед')||title.startsWith('Ужин');
    const cinema=title==='Кино';
    const point:LatLngTuple=place?[place.lat,place.lng]:flight?airport:cinema?movie:meal?title.startsWith('Обед')?lunch:dinner:hotel;
    const cost=place?0:flight?1500:meal?point===lunch?850:1600:cinema?550:0;
    const price=place?(place.tags.includes('музеи')?'Цена билета на сайте':'Внешний осмотр'):cost?'≈ '+cost.toLocaleString('ru')+' ₽':'Проживание отдельно';
    const details=place?place.description+' Стоимость и часы работы уточните перед поездкой.':flight?'Примерная стоимость такси, тариф зависит от времени и спроса.':meal?'Час на еду и отдых. Бюджет примерный, проверьте меню заведения.':cinema?'Время сеанса и стоимость приведены для примера.':'Точка встречи и отдыха. Адрес отеля и стоимость проживания необходимо проверить.';
    const category=place?place.tags.join(' · '):flight?'Трансфер':cinema?'Билет · 120 мин':meal?'Ресторан · 60 мин':'Отель';
    return {point,time,title,desc,price,cost,details,category,flight,cinema,meal};
  });
}
export type Stop=ReturnType<typeof stopsFor>[number];

