import { chromium } from 'playwright'
import crypto from 'node:crypto'
const secret='dev-only-change-me'; const companyId=crypto.randomUUID(); const u1=crypto.randomUUID(); const u2=crypto.randomUUID();
function b64(x){return Buffer.from(x).toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')}
function mint(){const c={iss:'classclick-api',aud:'classclick-video',sub:'classclick-api',companyId,exp:Math.floor(Date.now()/1000)+180,jti:crypto.randomUUID().replace(/-/g,'')};const p=b64(JSON.stringify(c));return `${p}.${b64(crypto.createHmac('sha256',secret).update(p).digest())}`}
async function api(path,body,method='POST'){const r=await fetch('http://127.0.0.1:8088'+path,{method,headers:{Authorization:`Bearer ${mint()}`,'X-Company-Id':companyId,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const t=await r.text();if(!r.ok)throw new Error(r.status+':'+t);return t?JSON.parse(t):null}
const room=await api('/internal/v1/rooms',{companyId,name:'debug2',createdByUserId:u1,maxParticipants:5,recordingsEnabled:false,maxConcurrentRooms:2});
await api(`/internal/v1/rooms/${room.id}/grants`,{companyId,userId:u1,role:'Teacher'});
await api(`/internal/v1/rooms/${room.id}/grants`,{companyId,userId:u2,role:'Student'});
const j1=await api(`/internal/v1/rooms/${room.id}/join-token`,{companyId,userId:u1,role:'Teacher'});
const j2=await api(`/internal/v1/rooms/${room.id}/join-token`,{companyId,userId:u2,role:'Student'});
const b1=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const b2=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c1=await b1.newContext({permissions:['camera','microphone']}); const c2=await b2.newContext({permissions:['camera','microphone']});
const p1=await c1.newPage(); const p2=await c2.newPage();
p1.on('console',m=>console.log('P1',m.type(),m.text())); p2.on('console',m=>console.log('P2',m.type(),m.text()));
await p1.goto(`http://127.0.0.1:5174/video-test?token=${encodeURIComponent(j1.token)}&ws=${encodeURIComponent(j1.wsUrl)}`);
await p2.goto(`http://127.0.0.1:5174/video-test?token=${encodeURIComponent(j2.token)}&ws=${encodeURIComponent(j2.wsUrl)}`);
await new Promise(r=>setTimeout(r,12000));
console.log('S1',await p1.evaluate(()=>window.__videoState)); console.log('S2',await p2.evaluate(()=>window.__videoState));
await b1.close(); await b2.close();
