import {expect,it} from 'vitest';
import {cities,parse,parseDate,samples,timeline} from './journey';

it('understands spoken and numeric dates and rejects impossible dates',()=>{
  const now=new Date(2026,11,21);
  expect(parseDate('двенадцатого июня 2027',now)).toBe('2027-06-12');
  expect(parseDate('12.06.2027',now)).toBe('2027-06-12');
  expect(parseDate('завтра',now)).toBe('2026-12-22');
  expect(parseDate('31.02.2027',now)).toBeUndefined();
});

it('keeps unspecified details open for follow-up',()=>{
  expect(parse('В Питер на три дня')).toEqual({city:1,days:3});
});
it('leaves time for a booked movie after a delay',()=>{
  const t=samples[1];
  const before=timeline(t,0);
  const after=timeline({...t,delay:[45]},0);
  expect(after.length).toBe(before.length-1);
  expect(after.find(s=>s[1]==='Кино')?.[0]).toBe('19:00');
  expect(after.find(s=>s[1].startsWith('Ужин'))?.[0]).toBe('16:45');
});
it('returns to the hotel each night and the airport on the final day',()=>{
  cities.forEach((city,i)=>{
    const t={...samples[0],city:i,days:5,hotel:city[2]};
    for(let d=0;d<5;d++){
      const stops=timeline(t,d);
      expect(stops[0][1]).toContain(d?city[2]:city[1]);
      expect(stops.at(-1)?.[1]).toContain(d===4?city[1]:city[2]);
    }
  });
});
