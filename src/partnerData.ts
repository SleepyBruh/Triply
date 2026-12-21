export type Pricing={base:number;days:number;subtotal:number;discount:number;total:number};
export function promotionPrice(base:number,days:number):Pricing{
  const subtotal=Math.round(base*days/30);
  const rate=days>=90?.15:days>=30?.10:0;
  const discount=Math.round(subtotal*rate);
  return {base,days,subtotal,discount,total:subtotal-discount};
}
export type Metrics={views:number;opens:number;routes:number};
export function demoMetrics(id:number,days:number):Metrics[]{
  if(id!==1)return Array.from({length:days},()=>({views:0,opens:0,routes:0}));
  return Array.from({length:days},(_,i)=>{
    const views=90+((i*37+id*13)%70);
    const opens=Math.round(views*(.32+((i+id)%4)*.02));
    const routes=Math.round(opens*(.18+((i+id)%3)*.015));
    return {views,opens,routes};
  });
}
export function totals(rows:Metrics[]):Metrics{
 return rows.reduce((a,b)=>({views:a.views+b.views,opens:a.opens+b.opens,routes:a.routes+b.routes}),{views:0,opens:0,routes:0});
}
export function percent(n:number,d:number){return d?(n/d*100).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%':'—'}
