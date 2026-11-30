import {test,expect} from '@playwright/test';

for(const available of [true,false]){
 test(`browser voice ${available?'takes priority':'falls back to self-hosted audio'}`,async({page})=>{
  await page.addInitScript(available=>{
   (window as any).spoken=[];
   Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {text:string;constructor(text:string){this.text=text}}});
   Object.defineProperty(window,'speechSynthesis',{value:{
    getVoices:()=>available?[{lang:'en-IN',localService:true}]:[],
    addEventListener(){},removeEventListener(){},cancel(){},
    speak(utterance:any){(window as any).spoken.push(utterance.text);setTimeout(()=>utterance.onend?.(),10)},
   }});
  },available);
  await page.route('**/api/network',route=>route.fulfill({json:{stations:[],lines:{orange:{id:'orange',stations:[],color:'orange'},aqua:{id:'aqua',stations:[],color:'cyan'}},source:{}}}));
  await page.route('**/api/voice/capabilities',route=>route.fulfill({json:{server_transcription:true,recognition_models:['small','medium'],default_model:'small'}}));
  await page.route('**/api/sessions',route=>route.fulfill({json:{id:'test',language:'en',state:'origin',origin:null,destination:null,route:null,booking:null,candidates:[],message:'Welcome to MetroSathi.'}}));
  await page.clock.setFixedTime(new Date('2026-11-30T04:30:00Z'));
  await page.route('**/api/sessions/test/turn',route=>route.fulfill({json:{id:'test',language:'en',state:'route',origin:'a',destination:'b',booking:null,candidates:[],message:'The token fare is 20 rupees.',route:{origin:'a',destination:'b',stops:1,path:['a','b'],interchanges:[],fare:{status:'verified',value:20,currency:'INR'},legs:[{line:'orange',stations:['a','b'],towards:'b',schedule:{first_departure:'09:00',last_departure:'11:00',trips:['09:00','10:01','10:10','10:20','11:00'].map((departure,i)=>({id:String(i),departure,arrival:departure,source_page:1}))}}]}}}));
  let fallback=0;
  await page.route('**/api/tts',route=>{fallback++;return route.fulfill({status:503})});
  await page.goto('/');await page.getByRole('button',{name:'Let’s go'}).click();
  if(available){
   await expect.poll(()=>page.evaluate(()=>(window as any).spoken)).toEqual(['Welcome to MetroSathi.']);
   expect(fallback).toBe(0);
  }else await expect.poll(()=>fallback).toBe(1);
  await expect(page.getByLabel('Recognition quality')).toHaveValue('small');
  await page.getByLabel('Recognition quality').selectOption('medium');
  await expect(page.getByLabel('Recognition quality')).toHaveValue('medium');
  expect(await page.getByLabel('Recognition quality').locator('option[value="large"]').getAttribute('disabled')).not.toBeNull();
  await expect(page.getByLabel('Speaking voice')).toHaveValue('browser');
  const fallbackBeforePiper=fallback;
  const browserSpeechBeforePiper=await page.evaluate(()=>(window as any).spoken.length);
  await page.getByLabel('Speaking voice').selectOption('piper');
  await page.getByRole('button',{name:'Listen again'}).click();
  await expect.poll(()=>fallback).toBe(fallbackBeforePiper+1);
  expect(await page.evaluate(()=>(window as any).spoken.length)).toBe(browserSpeechBeforePiper);
  await page.getByLabel('Speaking voice').selectOption('browser');
  await page.getByLabel('Or type your journey').fill('a to b');
  const journeyResponse=page.waitForResponse('**/api/sessions/test/turn');
  await page.getByRole('button',{name:'Send',exact:true}).click();
  const snapshot=await (await journeyResponse).json();
  const preview=page.locator('.scheduled-leg table').first();
  await expect(preview.locator('tbody tr')).toHaveCount(3);
  await expect(preview).toContainText('10:01');
  await expect(preview).not.toContainText('09:00');
  await page.getByRole('button',{name:/View all scheduled trips/}).click();
  await expect(page.locator('#full-schedule-0 tbody tr')).toHaveCount(5);
  await page.getByRole('button',{name:'Hide full schedule (5)'}).click();
  await expect(page.locator('#full-schedule-0')).toHaveCount(0);
  const fareBox=await page.locator('.actual-fare').boundingBox();
  const bookingBox=await page.getByRole('button',{name:'Book ticket',exact:true}).boundingBox();
  expect(fareBox!.y+fareBox!.height).toBeLessThanOrEqual(bookingBox!.y);
  await page.route('**/api/sessions/test/turn',route=>{
   const action=route.request().postDataJSON().action;
   expect(['book','confirm_booking']).toContain(action);
   return route.fulfill({json:{...snapshot,state:action==='book'?'confirm_booking':'booked',
    booking:action==='book'?null:{id:'TKT-1234',status:'booked',demo:true,payment_taken:false},
    message:action==='book'?'Would you like to book a ticket? Say yes to confirm.':'Your ticket booking is confirmed.',
   }});
  });
  await page.getByRole('button',{name:'Book ticket',exact:true}).click();
  await page.getByRole('button',{name:'Confirm ticket booking',exact:true}).click();
  await expect(page.locator('.booking')).toContainText('TKT-1234');
  await expect(page.locator('.booking')).toContainText('not valid for travel');
  await expect(page.locator('.booking')).toContainText('official student concessions');
  if(available)await expect.poll(()=>page.evaluate(()=>(window as any).spoken.at(-1))).toBe('Your ticket booking is confirmed.');
 });
}
