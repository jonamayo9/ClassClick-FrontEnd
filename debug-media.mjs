import { chromium } from 'playwright'
const media='C:/Users/Jonathan Ezequiel/Desktop/Jony/Proyectos/ClassClick/ClassClick-FrontEnd/e2e-media'
async function test(name,file){
 const b=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',`--use-file-for-fake-video-capture=${media}/${file}.y4m`,`--use-file-for-fake-audio-capture=${media}/${file}.wav`]})
 const c=await b.newContext({permissions:['camera','microphone']}); const p=await c.newPage()
 await p.goto('http://127.0.0.1:5174/video-test?token=x')
 const r=await p.evaluate(async()=>{try{const s=await navigator.mediaDevices.getUserMedia({video:true,audio:true});const v=s.getVideoTracks().length,a=s.getAudioTracks().length;s.getTracks().forEach(t=>t.stop());return {ok:true,v,a}}catch(e){return {ok:false,error:String(e)}}})
 console.log(name,r); await b.close()
}
await test('one','teacher'); await test('two','student')
