import {test,expect} from '@playwright/test';
for(const automatic of [false,true]){
test(`server recording submits ${automatic?'after silence':'on tap'} without a key`,async({page})=>{
 await page.addInitScript((automatic)=>{
  if(automatic){
   class AudioMeter {
    resume(){return Promise.resolve()}
    close(){return Promise.resolve()}
    createMediaStreamSource(){return {connect(){}}}
    createAnalyser(){let frames=0;return {fftSize:2048,getFloatTimeDomainData(samples:Float32Array){samples.fill(++frames<=4?0.1:0)}}}
   }
   Object.defineProperty(window,'AudioContext',{value:AudioMeter});
  }
  Object.defineProperty(window,'SpeechRecognition',{value:undefined});
  Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined});
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>({getTracks:()=>[{stop(){}}]})});
  class Recorder {
   static isTypeSupported(){return true}
   state='inactive';ondataavailable:any;onstop:any;
   start(){this.state='recording'}
   stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['test recorded audio'])});this.onstop?.()}
  }
  Object.defineProperty(window,'MediaRecorder',{value:Recorder});
 },automatic);
 let uploads=0;
 await page.route('**/api/sessions/*/transcribe',async route=>{
  uploads++;expect(route.request().postDataBuffer()?.length).toBeGreaterThan(0);
  await route.fulfill({json:{text:'Sitabuldi to Airport South'}});
 });
 await page.goto('/');await page.getByRole('button',{name:'Let’s go'}).click();
 await expect(page.locator('.voice-settings select')).toHaveValue('server');
 await page.getByRole('button',{name:'Tap to speak',exact:true}).click();
 await expect(page.getByRole('button',{name:'Stop listening',exact:true})).toBeVisible();
 if(!automatic)await page.getByRole('button',{name:'Stop listening',exact:true}).click();
 await expect(page.getByRole('button',{name:'Yes, show my route'})).toBeVisible();
 expect(uploads).toBe(1);
});
}

test('spoken confirmation is accepted without clicking the route button',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>({getTracks:()=>[{stop(){}}]})});
  class Recorder {static isTypeSupported(){return true};state='inactive';ondataavailable:any;onstop:any;start(){this.state='recording'}stop(){this.state='inactive';this.ondataavailable?.({data:new Blob(['recording'])});this.onstop?.()}}
  Object.defineProperty(window,'MediaRecorder',{value:Recorder});
 });
 const spoken=['सीताबर्डी से एयरपोर्ट साउथ जाना है','हाँ जी'];
 await page.route('**/api/sessions/*/transcribe',async route=>await route.fulfill({json:{text:spoken.shift()}}));
 await page.route('**/api/tts',async route=>await route.fulfill({status:204}));
 await page.goto('/');await page.getByRole('button',{name:'हिन्दी',exact:true}).click();await page.getByRole('button',{name:'चलें',exact:true}).click();
 await page.getByRole('button',{name:'बोलने के लिए दबाएँ',exact:true}).click();
 await page.getByRole('button',{name:'सुनना रोकें',exact:true}).click();
 await expect(page.getByRole('button',{name:'हाँ, मार्ग दिखाएँ'})).toBeVisible();
 await page.getByRole('button',{name:'बोलने के लिए दबाएँ',exact:true}).click();
 await page.getByRole('button',{name:'सुनना रोकें',exact:true}).click();
 await expect(page.locator('.route-card')).toBeVisible();
});

test('self-hosted reply is browser-decodable',async({page})=>{
 await page.goto('/');
 const result=await page.evaluate(async()=>{
  const response=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language:'en',text:'Metro Saathi ready'})});
  const bytes=await response.arrayBuffer();
  const byteLength=bytes.byteLength;
  try{await new AudioContext().decodeAudioData(bytes);return {status:response.status,bytes:byteLength,error:''}}
  catch(error){return {status:response.status,bytes:byteLength,error:String(error)}}
 });
 expect(result.error,JSON.stringify(result)).toBe('');
});
