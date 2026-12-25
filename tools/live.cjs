const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const crypto = require('node:crypto');
const site='https://jollychubbystudio.com', slug='that-cake-is-a-bomb', route='/'+slug+'/';
const assets=["index.html","game.css","src/cake.js","src/game.js","src/groundhog.js","src/puzzle.js","src/stage.js","vendor/three.min.js","vendor/Nunito.ttf","vendor/KitchenTC.woff2","assets/kitchen.png","assets/logo.png","vendor/THREE-LICENSE.txt","vendor/Nunito-OFL.txt","vendor/NotoSansTC-OFL.txt"];
const covers=["assets/covers/games/that-cake-is-a-bomb.480.cb8bd30954a9.webp","assets/covers/games/that-cake-is-a-bomb.960.8a727d76ab35.webp"];
const hashes=["cb8bd30954a9b516c05acd909ead8db1dec205ac065f98c790d5f487d8a11ffa","8a727d76ab35ccdd5e586af8a503a2cf3476add4a53e34ffd9bd358723e3c28e"];
const files=assets.map(path=>[route+path,fs.readFileSync(path)]);
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try {
  const context=await browser.newContext({locale:'en-US',viewport:{width:1280,height:720},reducedMotion:'reduce'});
  context.setDefaultTimeout(30000);
  const get=async path=>{
    const r=await context.request.get(site+path,{headers:{'Cache-Control':'no-cache'}});
    assert.equal(r.status(),200,path+' status '+r.status());
    return r.body();
  };
  const home=(await get('/')).toString();
  assert.ok(home.includes('data-project="'+slug+'"'),'catalog entry should be on homepage');
  const sitemap=(await get('/sitemap.xml')).toString();
  assert.ok(sitemap.includes(site+route+'</loc>')&&sitemap.includes(site+'/games'+route+'</loc>'),'both canonical URLs in sitemap');
  for(let i=0;i<2;i++)assert.equal(digest(await get('/'+covers[i])),hashes[i],covers[i]);
  for(let i=0;i<files.length;i+=4)await Promise.all(files.slice(i,i+4).map(async ([path,expected])=>{
     const received=await get(path);
     assert.equal(digest(received),digest(expected),path);
  }));
  console.log('Public domain matches all 15 approved files, two covers, catalog, sitemap.');
  const failures=[];
  const p=await context.newPage();
  p.on('pageerror',ex=>failures.push(ex.message.slice(0,150)));
  const card=p.locator('a[data-project="'+slug+'"]');
  const click=s=>p.locator(s).click();
  await p.goto(site+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await card.getAttribute('href'),route);
  assert.equal(await card.locator('h2').innerText(),'That Cake is a Bomb!');
  await card.locator('img').evaluate(img=>img.decode());
  await click('.language-toggle');
  assert.equal(await card.locator('h2').innerText(),'蛋糕有詐');
  await click('[data-filter="Puzzle"]');
  assert(await card.isVisible());
  await card.click();
  await p.waitForURL(site+route);
  await p.waitForSelector('#loading',{state:'hidden'});
  assert.equal(await p.title(),'That Cake is a Bomb!');
  await click('#lang');assert.equal(await p.title(),'蛋糕有詐');
  await click('#flag');assert(await p.isDisabled('#eat'));await click('#flag');
  for (let j=0;j<3;j++){
    await click('#notes');await click('[data-do="slice-0-'+[0,1,3][j]+'"]');await click('#eat');
    await p.waitForFunction(count=>document.querySelector('#count b').textContent===count+' / 15',j+1);
  }
  assert.equal(await p.locator('#power b').innerText(),'× 1');
  await click('#scan');await p.waitForSelector('#next:enabled');
  assert.equal(await p.locator('#power b').innerText(),'× 0');
  assert(await p.isDisabled('#eat'));assert.equal(await p.locator('#selection strong').innerText(),'炸彈！');
  console.log('Live English and Traditional Chinese listing, Puzzle filter, game launch, flag, three bites and X-ray passed.');
  const mobile=await browser.newPage({locale:'zh-TW',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});
  mobile.on('pageerror',ex=>failures.push(ex.message.slice(0,150)));
  await mobile.goto(site+'/games'+route,{waitUntil:'domcontentloaded'});
  assert.equal(await mobile.locator('h1').innerText(),'蛋糕有詐');
  assert.equal(await mobile.locator('.detail img').evaluate(async e=>{await e.decode();return new URL(e.currentSrc).pathname}),'/'+covers[1]);
  await mobile.tap('.primary-action');
  await mobile.waitForURL(site+route);
  await mobile.waitForSelector('#loading',{state:'hidden'});
  assert.equal(await mobile.title(),'蛋糕有詐');
  await mobile.tap('#player');await mobile.tap('[data-do="hog-4"]');
  await mobile.tap('#eat');await mobile.waitForFunction(()=>document.querySelector('#count b').innerText==='1 / 15');
  console.log('Live mobile-emulated zh-TW guide, cover, launch, character change and safe bite passed.');
  assert.deepEqual(failures,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
