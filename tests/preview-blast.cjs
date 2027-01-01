// Render a deterministic replay for reviewing timing on slow software WebGL.
// The fixed frame clock and audio recorder run only in this test context.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const fps=30, frames=90;
function emit(key,bytes){
  for(const s of bytes.toString('base64').match(/.{1,7000}/g))console.log('BURST-'+key,s);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US',reducedMotion:'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(({fps,frames})=>{
      let step=0,next;
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>fn.name==='frame'?(next=fn,0):raf(fn);
      window.tick=n=>{step=n;next(1000+step*1000/fps)};
      const mix=new OfflineAudioContext(1,44100*frames/fps,44100);
      Object.defineProperties(mix,{currentTime:{get:()=>step/fps},resume:{value:()=>Promise.resolve()}});
      window.AudioContext=function(){return mix};
      window.track=async()=>{
        const a=(await mix.startRendering()).getChannelData(0);
        return Array.from(a,n=>Math.round(Math.min(1,Math.max(-1,n))*32767));
      };
    },{fps,frames});
    await page.goto(pathToFileURL('That-Cake-is-a-Bomb.html').href);
    await page.waitForSelector('#loading',{state:'hidden'});
    await page.evaluate(()=>document.fonts.ready);
    let hit=-1,last=null;
    fs.mkdirSync('shots',{recursive:true});
    for(let i=0;i<frames;i++){
      const state=await page.evaluate(i=>{
        if(i===4){
          document.querySelector('#notes').click();
          const bomb=CakePuzzle.make(0,173).bombs[1];
          document.querySelector('[data-do="slice-1-'+bomb+'"]').click();
        }
        if(i===20)document.querySelector('#eat').click();
        tick(i);
        return {burst:!document.querySelector('#blast').hidden,result:document.querySelector('dialog').open};
      },i);
      if(state.burst&&hit<0)hit=i;
      if(!state.result||!last){
        const shot=await page.screenshot({type:'jpeg',quality:94});
        if([hit+2,hit+6,hit+12,hit+17,hit+22].includes(i)&&hit>=0)emit('f'+(i-hit),shot);
        if(state.result)last=shot;
        fs.writeFileSync('shots/'+i+'.jpg',shot);
      }else fs.writeFileSync('shots/'+i+'.jpg',last);
    }
    assert(hit>0&&last);assert.deepEqual(errors,[]);
    const wav=Int16Array.from(await page.evaluate(()=>track()));
    assert(wav.some(v=>v>1000));
    fs.writeFileSync('shots/audio.raw',wav);
    const out='That-Cake-is-a-Bomb-Explosion.mp4';
    execFileSync('node_modules/@ffmpeg-installer/linux-x64/ffmpeg',[
      '-loglevel','error','-y','-framerate',String(fps),'-i','shots/%d.jpg',
      '-f','s16le','-ar','44100','-ac','1','-i','shots/audio.raw',
      '-vf','scale=out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-colorspace','bt709','-c:v','libx264','-preset','fast','-crf','17',
      '-c:a','aac','-b:a','112k','-movflags','+faststart',out
    ]);
    emit('movie',fs.readFileSync(out));
    console.log('Rendered',frames,'frames at',fps,'fps. Contact frame',hit);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
