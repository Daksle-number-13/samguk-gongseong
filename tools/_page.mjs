// 시뮬레이션 공통: 저장소의 index.html 을 헤드리스 브라우저에서 빠르게 돌리는 도우미
// (2026-12 부터 index.html 이 원본. 같은 폴더에 임시 html 을 만들어 pixi.min.js·lang.js 를 그대로 불러옴)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
let pw; try{ pw=require('playwright'); }catch(e){ pw=require('/usr/lib/node_modules/playwright'); }
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
// renderer: '2d'(기본, 시뮬레이션 속도용) | 'pixi' / rank:false 면 랭킹을 꺼서 실제 서버에 기록이 올라가지 않음
export function makePage({noTimer=false,renderer='2d',rank=false}={}){
  let s=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
  if(noTimer) s=s.replace('siegeT-=dt; if(siegeT<=0){','siegeT-=0; if(siegeT<=0){');
  if(!rank) s=s.replace('<head>','<head><script>window.__norank=1</script>');
  const f=path.join(ROOT,`.sim-${noTimer?'bench':'run'}-${process.pid}.html`);
  fs.writeFileSync(f,s); process.on('exit',()=>{ try{ fs.unlinkSync(f); }catch(e){} });
  return 'file://'+f+'?lang=ko'+(renderer==='2d'?'&r=2d':'');
}
export async function launch(){ return pw.chromium.launch(); }
// 저장 데이터를 넣고, 화면 갱신을 수동 프레임으로 돌림 (1프레임 = 0.05초)
export async function openGame(browser,url,save){
  const p=await browser.newPage({viewport:{width:400,height:850}});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(o=>{ if(o) localStorage.setItem('chunha-gongseong',JSON.stringify(o)); else localStorage.clear(); window.__cb=null; window.__sim=0; window.requestAnimationFrame=cb=>{window.__cb=cb;return 1;}; },save||null);
  await p.goto(url); await p.waitForTimeout(400);
  return {p,errs};
}
