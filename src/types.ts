export const cities=['Казань','Москва','Санкт-Петербург','Нижний Новгород'] as const;
export const interests=['архитектура','история','музеи','культура','природа','красивые виды','гастрономия','прогулки','необычные места'];
export type Settings={city:string;days:number;interests:string[];excluded:string[];pace:string;budget:number;transport:string;shortWalk:boolean;date?:string;startHour?:number;endHour?:number};
export type Place={id:string;city:string;name:string;lat:number;lng:number;tags:string[];minutes:number;cost:number;description:string};
export type Trip={version:1;id:string;name:string;settings:Settings;days:string[][]};
export const defaults:Settings={city:'Казань',days:2,interests:['архитектура','красивые виды','прогулки','гастрономия'],excluded:[],pace:'Сбалансированный',budget:5000,transport:'Смешанный',shortWalk:false};
