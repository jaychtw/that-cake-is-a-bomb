// Smoke checks against both the source tree and the offline bundle.
// Run from the repository root with playwright-core and Chrome installed.
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async()=>{
 const browser=await chromium.launch({
   channel:'chrome',headless:true,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']
 });
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce',locale:'en-US',hasTouch:true});
   page.setDefaultTimeout(16000);
   const errors=[];
   page.on('pageerror',error=>{console.error(error);errors.push(error.message)});
   page.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text().slice(0,380));errors.push(msg.text().slice(0,220))}});
   const click=s=>page.locator(s).click();
   const key=s=>page.keyboard.press(s);
   const wait=()=>page.waitForSelector('#eat:enabled, dialog[open]');
   async function start(file){
     await page.goto(pathToFileURL(file).href);
     await page.waitForSelector('#loading',{state:'hidden'});
     await page.evaluate(()=>document.fonts.ready);
   }
   async function layout(name,shot=true){
     const info=await page.evaluate(()=>{
       const list=['#levels','#progress','#quick','#notes','#commands','#turn','#player','h1'];
       const rect=s=>document.querySelector(s).getBoundingClientRect();
       return list.map(s=>{const r=rect(s);return [s,...[r.x,r.y,r.right,r.bottom].map(Math.round)]});
     });
     console.log(name,JSON.stringify(info));
     if(name==='tablet'){
       const boxes=Object.fromEntries(info.map(([s,...r])=>[s,r]));
       assert(boxes['#progress'][1]>boxes['#quick'][3]);
       assert(boxes['#levels'][1]>boxes.h1[3]);
       assert(boxes['#turn'][1]>boxes['#notes'][3]);
     }
     if(name==='compact')assert(info[3][3]<info[5][1]);
     if(shot){
       await page.screenshot({path:name+'.jpg',type:'jpeg',quality:79});

     }
   }
   await start('index.html');await layout('kitchen');
   if(process.env.CAKE_PREVIEW==='1'){
     await click('#lang');
     await page.setViewportSize({width:390,height:844});
     await page.evaluate(()=>document.fonts.ready);
     await layout('mobile');
     await page.setViewportSize({width:1280,height:720});await layout('chinese');
     await click('#lang');
     await page.setViewportSize({width:1200,height:710});
     await click('#levels');await click('[data-do="level-2"]');await layout('chocolate');
     await click('#player');await layout('cast');await click('#close');
     await page.setViewportSize({width:768,height:1024});await layout('tablet');
     await page.setViewportSize({width:850,height:510});await layout('compact');
     await click('#levels');await click('[data-do="level-0"]');
     await page.emulateMedia({reducedMotion:'no-preference'});
     await page.evaluate(()=>{
       window.captures=[];
       const target=document.querySelector('#scene');
       const old=window.requestAnimationFrame;
       let start=false;
       window.requestAnimationFrame=fn=>old.call(window,t=>{
         fn(t);
         if(document.querySelector('#next').disabled)start=true;
         if(start&&window.captures.length<24)window.captures.push(target.toDataURL('image/jpeg',.84).split(',')[1]);
       });
     });
     await click('#eat');await page.waitForSelector('#next:enabled');
     await layout('bitten');
     const frames=await page.evaluate(()=>window.captures);
     console.log('bite frames',frames.length);
     assert.ok(frames.length>=4);
     for(let j of [3,5,7,10])if(frames[j])fs.writeFileSync('dive'+j+'.jpg',Buffer.from(frames[j],'base64'));
     assert.equal(await page.locator('#count b').textContent(),'1 / 15');
     return;
   }
   await page.mouse.click(640,360);
   assert.match(await page.locator('#selection').textContent(),/Middle · 1/);
   console.log('picked',await page.locator('#selection').textContent());
   await page.mouse.move(614,338);await page.mouse.down();
   await page.mouse.move(858,340,{steps:5});await page.mouse.up();
   console.log('rotated',await page.locator('#selection').textContent());
   assert.notEqual(await page.locator('#selection small').textContent(),'Middle · 1');
   await click('#player');await layout('roster');await click('[data-do="hog-4"]');
   await click('#lang');assert.equal(await page.locator('html').getAttribute('lang'),'zh-TW');
   await click('#help');await key('Escape');await click('#options');await click('#mute');await click('#close');
   await page.setViewportSize({width:390,height:844});await layout('phone');
   await page.tap('#notes');await page.tap('[data-do="slice-0-0"]');
   await page.tap('#flag');assert(await page.isDisabled('#eat'));await page.tap('#flag');
   await page.tap('#eat');await page.waitForFunction(()=>document.querySelector('#count b').textContent==='1 / 15');
   await page.reload();await page.waitForSelector('#loading',{state:'hidden'});
   assert.equal(await page.locator('#count b').textContent(),'1 / 15');
   await click('#lang');
   await page.setViewportSize({width:1200,height:760});
   async function pick(t,i){
     await key('m');await click('[data-do="slice-'+t+'-'+i+'"]');
   }
   for(let j of [1,3]){await pick(0,j);await key('e');await wait()}
   assert.equal(await page.locator('#power b').textContent(),'× 1');
   await key('x');await page.waitForSelector('#next:enabled');assert(await page.isDisabled('#eat'));
   await layout('scan');
   await pick(1,5);await click('#eat');await click('[data-do="do-restart"]');
   assert.equal(await page.locator('#count b').textContent(),'0 / 15');
   await page.setViewportSize({width:844,height:390});await layout('wide');
   await page.setViewportSize({width:850,height:510});
   for(let level=0;level<3;level++){
     const solution=await page.evaluate(l=>CakePuzzle.make(l,173+l).bombs,level);
     if(level>0)await layout('cake'+level);
     for(let a=0;a<3;a++){await pick(a,solution[a]);await click('#flag')}
     await click('#feast');await click('[data-do="do-feast"]');
     await page.waitForSelector('dialog[open][data-view="result"]',{timeout:70000});
     assert.equal(await page.locator('#heading').textContent(),'Perfect deduction!');
     console.log('solved',level);
     if(level<2)await click('dialog .primary');
   }
   await start('That-Cake-is-a-Bomb.html');
   await page.evaluate(()=>localStorage.removeItem('cake.v1.round'));
   await page.reload();await page.waitForSelector('#loading',{state:'hidden'});
   await click('#notes');await layout('map');
   await click('[data-do="slice-1-4"]');await click('#eat');await wait();
   assert.equal(await page.locator('#count b').textContent(),'1 / 15');
   // Deliberately trust one wrong flag to check the risk of taking a shortcut.
   for(const [a,b] of [[0,4],[1,5],[2,2]]){await pick(a,b);await click('#flag')}
   await pick(0,4);await click('#feast');await click('[data-do="do-feast"]');
   await page.waitForSelector('[data-do="do-restart"]',{timeout:30000});
   await click('[data-do="do-restart"]');
   assert.equal(await page.locator('#count b').textContent(),'0 / 15');
   assert.deepEqual(errors,[]);
   console.log('All interaction checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
