// 처음부터 봇으로 플레이해 진행 속도 측정 (싼 강화부터 구매, 8분간 최고 기록이 없으면 회군)
// 사용: node tools/sim.mjs [분=60] [spend|hoard] [cards|nocards]
//   spend: 회군 후 명성을 싼 강화부터 모두 사용 / hoard: 출전 자리만 사고 명성 보유
//   cards: 보석이 20개 모이면 병법서 1회 뽑기(자동 장착) / nocards: 보석을 쓰지 않음
// 배속은 항상 ×1 (실제 플레이 시간 기준). 출력: 함락·실패·회군 기록, 회군 때 명성·보석·카드
import { makePage, launch, openGame } from './_page.mjs';
const MIN=+process.argv[2]||60, MODE=process.argv[3]||'spend', CARDS=(process.argv[4]||'cards')==='cards';
const b=await launch(); const {p,errs}=await openGame(b,makePage(),null);
await p.evaluate(([MODE,CARDS])=>{
  const B=window.B={prev:1,peak:1,peakT:0,log:[],gemsGot:0};
  const st=()=>JSON.parse(localStorage.getItem('chunha-gongseong')||'{}');
  const L=m=>B.log.push(Math.round(window.__sim/1000)+'s '+m);
  const UNIT={만:1e4,억:1e8,조:1e12,경:1e16,해:1e20,자:1e24,양:1e28,구:1e32,간:1e36,정:1e40,재:1e44,극:1e48,항하사:1e52,아승기:1e56,나유타:1e60,불가사의:1e64,무량대수:1e68};
  const val=t=>{ t=t.replace(/,/g,''); let m=t.match(/([\d.]+)e(\d+)/); if(m) return +m[1]*Math.pow(10,+m[2]); m=t.match(/([\d.]+)(무량대수|불가사의|나유타|아승기|항하사|만|억|조|경|해|자|양|구|간|정|재|극)?/); return m? +m[1]*(UNIT[m[2]]||1):null; };
  const tab=t=>{ const el=document.getElementById('tab-'+t); if(el) el.click(); };
  const buy=()=>{ let best=null,bc=1e300; for(const t of ['gen','up']){ tab(t); [...document.querySelectorAll('.list .buy:not(.max)')].forEach((x,i)=>{ if(x.disabled||x.closest('.bulk,.upsum,.swapbox')) return; let v=val(x.textContent); if(v==null) return; if(/등용|출진/.test(x.textContent)) v*=0.25; if(v<bc){bc=v;best=[t,i];} }); }
    if(!best) return false; tab(best[0]); document.querySelectorAll('.list .buy:not(.max)')[best[1]].click(); return true; };
  B.tick=n=>{ for(let f=0;f<n;f++){ window.__sim+=50; window.__cb(window.__sim); }
    const c=document.querySelector('#pick:not([hidden]) .card'); if(c) c.click(); const pk=document.querySelector('#perkm:not([hidden]) .perk'); if(pk) pk.click(); document.querySelectorAll('#questm').forEach(m=>m.hidden=true); for(let i=0;i<8;i++) if(!buy()) break;
    let s=st();
    if(CARDS&&(s.fame.gems||0)>=20){ tab('card'); const pb=document.querySelector('.pullbtns .buy[data-n="1"]'); if(pb&&!pb.disabled) pb.click(); s=st(); }
    if(s.stage>B.prev) L('함락 → 제'+s.stage+'전'); if(s.stage<B.prev) L('실패 제'+B.prev+'전');
    if(s.stage>B.peak){B.peak=s.stage;B.peakT=window.__sim;} B.prev=s.stage;
    if(s.stage>=5&&window.__sim-B.peakT>480000){ tab('fame'); const rb=document.getElementById('buy-rebirth'); if(rb&&!rb.disabled){ rb.click(); const t0=performance.now(); while(performance.now()-t0<480){} document.getElementById('buy-rebirth').click(); L('== 회군 (최고 제'+B.peak+'전)');
      for(let i=0;i<60;i++){ tab('fame'); const all=[...document.querySelectorAll('.list .buy:not(.max)')].filter(x=>x.id!=='buy-rebirth'&&!x.closest('.cloud,.help')&&val(x.textContent)!=null); const bs=(MODE==='hoard'?all.slice(0,1):all).filter(x=>!x.disabled); if(!bs.length) break; bs.reduce((a,x)=>val(x.textContent)<val(a.textContent)?x:a).click(); }
      { const f=st().fame; L(`   명성 보유 ${f.pts} · 누적 ${f.total} · 출전 자리 ${f.slot} · 보석 ${f.gems||0} · 카드 ${Object.entries(f.cards||{}).map(([k,v])=>k+'★'+v).join(' ')} · 장착 ${(f.equip||[]).join(',')}`); }
      B.prev=1;B.peak=1;B.peakT=window.__sim; } } };
},[MODE,CARDS]);
await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem('chunha-gongseong')||'{}'); });
for(let k=0;k<MIN*6;k++){ await p.evaluate(()=>window.B.tick(200)); if(k%60===59) process.stderr.write(`${(k+1)/6}분 `); }
const out=await p.evaluate(()=>({log:window.B.log,s:JSON.parse(localStorage.getItem('chunha-gongseong'))}));
console.log(out.log.join('\n')); console.log('최종: 제'+out.s.stage+'전 · 명성 누적 '+out.s.fame.total+' · 보석 '+(out.s.fame.gems||0)+' · 카드 '+Object.keys(out.s.fame.cards||{}).length+'종 · 오류 '+errs.length+'건'+(errs.length?'\n'+[...new Set(errs)].slice(0,5).join('\n'):''));
await b.close();
