import { chromium } from 'playwright'
import crypto from 'node:crypto'
const secret='dev-only-change-me'; const companyId=crypto.randomUUID(); const userId=crypto.randomUUID();
function b64(x){return Buffer.from(x).toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')}
function mint(){const c={iss:'classclick-api',aud:'classclick-video',sub:'classclick-api',companyId,exp:Math.floor(Date.now()/1000)+120,jti:crypto.randomUUID().replace(/-/g,'')};const p=b64(JSON.stringify(c));return `${p}.${b64(crypto.createHmac('sha256',secret).update(p).digest())}`}
async function api(path,body,method='POST'){const r=await fetch('http://127.0.0.1:8088'+path,{method,headers:{Authorization:`Bearer ${mint()}`,'X-Company-Id':companyId,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const t=await r.text();if(!r.ok)throw new Error(r.status+':'+t);return t?JSON.parse(t):null}
const room=await api('/internal/v1/rooms',{companyId,name:'debug',createdByUserId:userId,maxParticipants:5,recordingsEnabled:true,maxConcurrentRooms:2});
await api(`/internal/v1/rooms/${room.id}/grants`,{companyId,userId,role:'Teacher'});
const join=await api(`/internal/v1/rooms/${room.id}/join-token`,{companyId,userId,role:'Teacher'});
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const ctx=await browser.newContext({permissions:['camera','microphone']});
const page=await ctx.newPage(); page.on('console',m=>console.log('CONSOLE',m.type(),m.text())); page.on('pageerror',e=>console.log('PAGEERROR',e.message));
await page.goto(`http://127.0.0.1:5174/video-test?token=${encodeURIComponent(join.token)}&ws=${encodeURIComponent(join.wsUrl)}`);
await new Promise(r=>setTimeout(r,12000));
console.log('STATE', await page.evaluate(()=>window.__videoState));
console.log('TEXT', (await page.locator('body').innerText()).slice(0,500));
await browser.close();
