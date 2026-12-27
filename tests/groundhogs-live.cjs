// Exercise the release in a new browser context, independent of players' saves.
const {chromium} = require('playwright-core');
const {readFileSync} = require('node:fs');
const assert = require('node:assert/strict');
const root = 'https://jollychubbystudio.com/that-cake-is-a-bomb/';
const target = root + 'src/groundhog.js?v=0f9c83fb695d';
const expected = readFileSync('src/groundhog.js');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1360,height:768}, locale:'en-US', hasTouch:true, reducedMotion:'reduce'});
    const bad = [];
    page.on('pageerror',e=>bad.push(e.message));
    page.on('response',r=>{if (r.status()>=400) bad.push(r.status()+' '+r.url())});
    let model;
    page.on('response',r=>{if(r.url()===target)model=r});
    page.setDefaultTimeout(35000);
    const res = await page.goto(root,{waitUntil:'load'});
    assert.equal(res.status(),200);
    assert(model,'The normal launch URL should load the new model URL');
    assert.equal(model.status(),200);
    assert((await model.body()).equals(expected),'Live script should be identical to the reviewed model');
    console.log('Verified',root,'and',target,expected.length,'matching bytes');
    await page.waitForSelector('#loading',{state:'hidden'});
    const click=s=>page.locator(s).click();
    const names=['Bella','Pippa','Momo','Theo','Bruno'];
    const images=new Set();
    for(let i=0;i<names.length;i++){
      await click('#player');
      assert.equal(await page.locator('#people button').count(),5);
      await click('[data-do="hog-'+i+'"]');
      assert.equal(await page.locator('#player strong').textContent(),names[i]);
      await page.waitForFunction(()=>document.querySelector('#player img').naturalWidth>0);
      images.add(await page.locator('#player img').getAttribute('src'));
      await click('#notes');
      await page.locator('#map button:not(.gone):is([aria-label*="Strawberry"],[aria-label*="Mint"])').first().click();
      await click('#eat');
      await page.waitForFunction(n=>document.querySelector('#count b').textContent===n+' / 15',i+1);
      console.log(names[i],'selected and ate a safe slice');
    }
    assert.equal(images.size,5);
    await page.setViewportSize({width:390,height:844});
    await page.tap('#lang');
    assert.equal(await page.locator('#player strong').textContent(),'布魯諾');
    await page.tap('#player');
    assert.equal(await page.locator('#people button').count(),5);
    await page.tap('[data-do="hog-0"]');
    assert.equal(await page.locator('#player strong').textContent(),'貝拉');
    assert.equal(await page.locator('#count b').textContent(),'5 / 15');
    assert.deepEqual(bad,[]);
    console.log('PASS: five distinct portraits, desktop gameplay, Traditional Chinese touch controls, progress preserved');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
