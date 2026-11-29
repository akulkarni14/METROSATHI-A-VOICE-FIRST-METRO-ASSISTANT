import {test,expect} from '@playwright/test';

test('unsupported recognition never pretends to listen',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(window,'SpeechRecognition',{value:undefined});Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined})});
 await page.goto('/');await page.getByRole('button',{name:'Let’s go'}).click();
 await page.locator('.voice-settings select').selectOption('browser');await page.getByRole('button',{name:'Tap to speak',exact:true}).click();
 await expect(page.getByText('Speech recognition is unavailable in this browser.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Stop listening',exact:true})).toHaveCount(0);
});

test('recognition event feeds confirmed journey in selected language',async({page})=>{
 await page.addInitScript(()=>{
   class Recognition {
     lang='';onresult:any;onerror:any;onend:any;
     start(){setTimeout(()=>this.onresult?.({results:[[{transcript:'सीताबर्डी से एयरपोर्ट साउथ जाना है'}]]}),20)}
     stop(){this.onend?.()}abort(){this.onend?.()}
   }
   Object.defineProperty(window,'SpeechRecognition',{value:Recognition});
 });
 await page.goto('/');await page.getByRole('button',{name:'हिन्दी',exact:true}).click();await page.getByRole('button',{name:'चलें',exact:true}).click();
 await page.locator('.voice-settings select').selectOption('browser');await page.getByRole('button',{name:'बोलने के लिए दबाएँ',exact:true}).click();
 await expect(page.getByRole('button',{name:'हाँ, मार्ग दिखाएँ'})).toBeVisible();
 await page.getByRole('button',{name:'हाँ, मार्ग दिखाएँ'}).click();
 await expect(page.locator('.assistant-message')).toContainText('स्टॉप');
 await page.getByLabel('गंतव्य',{exact:true}).selectOption('khapri');
 await expect(page.getByRole('button',{name:'डेमो बुकिंग बनाएँ'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'हाँ, मार्ग दिखाएँ'})).toBeVisible();
});

test('microphone denial reports permission instead of noise',async({page})=>{
 await page.addInitScript(()=>{
   class Recognition {
     onerror:any;onend:any;
     start(){setTimeout(()=>this.onerror?.({error:'not-allowed'}),20)}stop(){}abort(){}
   }
   Object.defineProperty(window,'SpeechRecognition',{value:Recognition});
 });
 await page.goto('/');await page.getByRole('button',{name:'Let’s go'}).click();await page.locator('.voice-settings select').selectOption('browser');await page.getByRole('button',{name:'Tap to speak',exact:true}).click();
 await expect(page.getByText('Microphone access was denied.',{exact:false})).toBeVisible();
});
