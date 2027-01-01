// Production-only validation in a fresh Chrome session.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
const assert=require('node:assert/strict');

// Sample rendered pixels in the browser so a short impact is observable even on
// slow software WebGL. A visible, empty canvas should never count as a burst.
function observeImpact(){
  const sample=document.createElement('canvas');
  const n=sample.width=sample.height=80;
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  const frames=[];
  let raf;
  function record(time){
    raf=requestAnimationFrame(record);
    const blast=document.querySelector('#game canvas#blast');
    if(!blast||blast.hidden||!blast.width||!blast.height)return;
    const box=blast.getBoundingClientRect(),css=getComputedStyle(blast);
    if(!box.width||!box.height||css.visibility==='hidden'||!+css.opacity)return;
    ctx.clearRect(0,0,n,n);
    ctx.drawImage(blast,0,0,n,n);
    const {data}=ctx.getImageData(0,0,n,n);
    let area=0,warm=0,x=0,y=0;
    for(let k=0;k<n*n;k++){
      const a=data[4*k+3]/255;
      if(!a)continue;
      area+=a;x+=(k%n+.5)*a;y+=(Math.floor(k/n)+.5)*a;
      if(data[4*k]>180&&data[4*k+2]<150)warm+=a;
    }
    if(!area)return;
    frames.push({
      time,square:Math.abs(box.width-box.height)<1,
      x:(box.left+box.width*x/(n*area))/innerWidth,
      y:(box.top+box.height*y/(n*area))/innerHeight,
      size:area*box.width*box.height/(n*n),
      warm:warm/area,
      locked:document.querySelector('#eat').disabled&&!document.querySelector('dialog').open,
      transparent:css.pointerEvents==='none'
    });
  }
  raf=requestAnimationFrame(record);
  window.stopImpactCheck=()=>{cancelAnimationFrame(raf);return frames};
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:720},locale:'en-US',hasTouch:true,reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(70000);
    const url='https://jollychubbystudio.com/that-cake-is-a-bomb/';
    const received=new Map();
    page.on('response',r=>received.set(r.url(),r));
    const res=await page.goto(url);
    assert.equal(res.status(),200);
    for(const path of ['src/blast.js','src/stage.js','game.css']){
      const asset=received.get(url+path+'?v=ecc62b69b024');
      assert(asset,'Game must load approved '+path);
      assert.equal(asset.status(),200);
      assert((await asset.body()).equals(fs.readFileSync(path)),path+' differs from release');
      console.log('Matched approved asset',asset.url());
    }
    await page.waitForSelector('#loading',{state:'hidden'});
    const bombs=await page.evaluate(()=>CakePuzzle.make(0,173).bombs);
    const pick=async(t,i)=>{
      await page.tap('#notes');
      await page.tap('[data-do="slice-'+t+'-'+i+'"]');
    };
    async function hit({feast=false,reduced=false}={}){
      if(feast)await page.tap('#feast');
      await page.evaluate(observeImpact);
      await page.tap(feast?'[data-do="do-feast"]':'#eat');
      await page.waitForSelector('dialog[open][data-view="result"] [data-do="do-restart"]');
      const frames=await page.evaluate(()=>window.stopImpactCheck());
      assert.ok(frames.length>=(reduced?2:5),'Give the burst time to register before Retry');
      const duration=frames.at(-1).time-frames[0].time;
      // Slow WebGL extends wall time, so check lower bounds, not exact FPS.
      assert.ok(duration>=(reduced?100:450),'Burst ended too quickly');
      assert.ok(frames.every(f=>f.square&&f.locked&&f.transparent),'Keep the square overlay click-through and input locked');
      const peak=frames.reduce((a,b)=>a.size>b.size?a:b);
      assert.ok(peak.size>400&&peak.warm>.1,'Expected a substantial warm-colored burst');
      assert.ok(peak.x>.2&&peak.x<.72&&peak.y>.08&&peak.y<.88,'Impact should be on the cake');
      if(reduced){
        assert.ok(frames.every(f=>f.size===peak.size&&f.x===peak.x&&f.y===peak.y&&f.warm===peak.warm),
          'Reduced motion should hold one static image');
      }else assert.ok(frames.some(f=>f.size<.9*peak.size),'Blast must animate');
      assert.ok(await page.locator('#blast').isHidden(),'Clear before Retry');
      await page.tap('[data-do="do-restart"]');
      assert.equal(await page.locator('#count b').textContent(),'0 / 15');
      assert.ok(await page.locator('#blast').isHidden());
      assert.ok(await page.locator('#eat').isEnabled());
      console.log({feast,reduced,frames:frames.length,duration,peak});
      return peak.y;
    }
    await page.evaluate(observeImpact);
    await page.tap('#eat'); // Opening strawberry is always safe.
    await page.waitForFunction(()=>document.querySelector('#count b').textContent==='1 / 15');
    assert.deepEqual(await page.evaluate(()=>window.stopImpactCheck()),[],'Safe bites must not explode');
    await pick(0,bombs[0]);
    const top=await hit();

    // Misflag the bottom tier and place the cursor just before its bomb.
    for(let t=0;t<3;t++){
      await pick(t,(bombs[t]+(t===2?1:0))%6);
      await page.tap('#flag');
    }
    await pick(2,(bombs[2]+5)%6);
    const bottom=await hit({feast:true});
    assert.ok(bottom>top+.15,'Burst follows the tier instead of a fixed screen position');

    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.tap('#lang');
    await pick(1,bombs[1]);
    await hit({reduced:true});
    await page.evaluate(observeImpact);
    await page.tap('#eat');
    await page.waitForFunction(()=>document.querySelector('#count b').textContent==='1 / 15');
    assert.deepEqual(await page.evaluate(()=>window.stopImpactCheck()),[]);
    assert.deepEqual(errors,[]);
    console.log('Live safe bites, all three tiers, incorrect Feast, Retry, and reduced motion in Traditional Chinese passed.');
    console.log('Explosion checks passed');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
