import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, statfs } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const output=path.resolve('device-verification');await mkdir(output,{recursive:true});
const profile=path.join(process.env.RUNNER_TEMP||os.tmpdir(),'tracefold-device-profile');await mkdir(profile,{recursive:true});
const disk=await statfs(profile);
const record={testedAt:new Date().toISOString(),platform:os.platform(),cores:os.cpus().length,ramBytes:os.totalmem(),freeProfileBytes:disk.bavail*disk.bsize,site:'https://tracefold-3447.web.app',browser:null,availability:[],sdkSource:null,passed:false};
let child,browser;
let page;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 if(record.cores<4||record.ramBytes<16e9||record.freeProfileBytes<22e9)throw new Error('Runner does not meet the documented CPU model requirements. No hardware eligibility override is used.');
 await writeFile(path.join(profile,'Local State'),JSON.stringify({browser:{enabled_labs_experiments:['prompt-api-for-gemini-nano-multimodal-input@1']}}));
 child=spawn('google-chrome',['--remote-debugging-port=9222',`--user-data-dir=${profile}`,'--no-first-run','--no-default-browser-check','--enable-features=PromptAPIForGeminiNanoMultimodalInput','about:blank'],{stdio:'ignore'});
 for(let n=0;n<30;n++){try{const r=await fetch('http://127.0.0.1:9222/json/version');if(r.ok)break;}catch{}await pause(1000);}
 browser=await chromium.connectOverCDP('http://127.0.0.1:9222');record.browser=browser.version();
 const context=browser.contexts()[0];page=await context.newPage();page.setDefaultTimeout(60000);
 for(let n=0;n<120;n++){const html=await(await fetch(record.site,{signal:AbortSignal.timeout(30000)})).text();const version=html.match(/name="tracefold-version" content="([^"]+)"/);if(version){record.appVersion=version[1];break;}if(n===119)throw new Error('Versioned application release is not deployed yet.');await pause(5000);}
 await page.goto(record.site,{waitUntil:'networkidle',timeout:90000});
 let availability;
 for(let n=0;n<24;n++){availability=await page.evaluate(async()=>typeof globalThis.LanguageModel==='undefined'?'api-unavailable':await globalThis.LanguageModel.availability({expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]}));record.availability.push({seconds:n*5,value:availability});console.log(JSON.stringify({availability}));if(['downloadable','available','downloading'].includes(availability))break;await pause(5000);}
 if(!['downloadable','available','downloading'].includes(availability))throw new Error('Chrome did not offer a local model on this hosted runner. This is not a device inference pass.');
 await page.reload({waitUntil:'networkidle'});
 await page.getByRole('button',{name:/Connections/i}).click();
 if(availability!=='available'){
   await page.getByRole('button',{name:/Prepare device model/i}).click();
   await page.waitForFunction(async()=>await globalThis.LanguageModel.availability({expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]})==='available',{},{timeout:600000});
 }
 await page.getByRole('button',{name:/Close connections/i}).click();
 // Native weights may be ready before the original model-creation promise settles.
 // A normal reload releases that pending session and tests a fresh real SDK call.
 await page.reload({waitUntil:'networkidle'});
 await page.getByRole('tab',{name:/Review privacy|Review sharing/i}).click();
 await page.getByRole('button',{name:/Review on device/i}).click();
 await Promise.race([page.locator('[role=status]').filter({hasText:'ON_DEVICE'}).waitFor({timeout:240000}),page.getByRole('alert').waitFor({timeout:240000}).then(async()=>{throw new Error(await page.getByRole('alert').innerText());})]);
 record.sdkSource='ON_DEVICE';record.result=await page.locator('[role=status]').filter({hasText:'ON_DEVICE'}).innerText();record.passed=true;
 await page.screenshot({path:path.join(output,'firebase-on-device.png'),fullPage:true});
 const internals=await context.newPage();try{await internals.goto('chrome://on-device-internals');record.modelInternals=(await internals.locator('body').innerText()).slice(0,12000);}catch{}
}catch(error){record.error=String(error.message);if(page){record.visibleErrors=await page.getByRole('alert').allTextContents().catch(()=>[]);await page.screenshot({path:path.join(output,'diagnostic.png'),fullPage:true}).catch(()=>{});}process.exitCode=1;}
finally{await writeFile(path.join(output,'result.json'),JSON.stringify(record,null,2));console.log(JSON.stringify(record,null,2));await browser?.close().catch(()=>{});child?.kill('SIGTERM');}
