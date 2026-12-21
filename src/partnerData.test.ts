import {expect,it} from 'vitest';
import {promotionPrice,demoMetrics,totals,percent} from './partnerData';
it('calculates durations, discounts and rounded total',()=>{
 expect(promotionPrice(4900,7)).toEqual({base:4900,days:7,subtotal:1143,discount:0,total:1143});
 expect(promotionPrice(9900,30).total).toBe(8910);
 expect(promotionPrice(14900,90).total).toBe(37995);
});
it('aggregates consistent demo data and returns an empty conversion for zero views',()=>{
 const m=totals(demoMetrics(1,30));
 expect(m.views).toBeGreaterThan(m.opens);
 expect(m.opens).toBeGreaterThan(m.routes);
 expect(percent(0,0)).toBe('—');
 expect(totals(demoMetrics(2,7)).views).toBe(0);
});
