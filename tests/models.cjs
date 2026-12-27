// Model review. Use the same camera scale, pose and game lighting for both rows.
// Both models are procedural, including fur shading and skinned accessories.
const {chromium}=require('playwright-core');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base='aa968962f1f5402be47b72cb693464f0ecfd1952';
const old=execFileSync('git',['show',base+':src/groundhog.js'],{encoding:'utf8'});
function save(file,bytes){
  fs.writeFileSync(file+'.jpg',bytes);
  if(process.env.REVIEW_MODELS==='1')
    for(const part of bytes.toString('base64').match(/.{1,6000}/g))console.log('MODEL-'+file,part);
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1360,height:768},locale:'en-US',hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,280))});
  page.setDefaultTimeout(25000);
  const click=id=>page.locator(id).click();
  await page.goto(pathToFileURL('That-Cake-is-a-Bomb.html').href);
  await page.waitForSelector('#loading',{state:'hidden'});
  await page.evaluate(()=>document.fonts.ready);
  const photo=()=>page.screenshot({type:'jpeg',quality:89});
  save('table',await photo());
  for(let id=0;id<5;id++){
    await click('#player');
    if(!id)save('menu',await photo());
    await click('[data-do="hog-'+id+'"]');
    assert.equal(await page.locator('#player strong').textContent(),['Bella','Pippa','Momo','Theo','Bruno'][id]);
    await click('#notes');await click('[data-do="slice-1-'+[0,1,2,3,4][id]+'"]');
    await click('#eat');
    await page.waitForFunction(n=>document.querySelector('#count b').textContent===n+' / 15',id+1);
  }
  await page.setViewportSize({width:390,height:844});
  await page.tap('#lang');
  save('phone',await photo());
  await page.setViewportSize({width:1700,height:930});
  await page.addScriptTag({content:old.replace('function makeHog(','function originalHog(')});
  // Use the scene lighting rig directly for the comparison.
  const lights=fs.readFileSync('src/stage.js','utf8').match(/  function lights\(parent,shadow\)\{[\s\S]*?\n  \}/)[0];
  await page.addScriptTag({content:'const T=THREE;\n'+lights});
  const stats=await page.evaluate(async()=>{
    const renders=[];
    const sheet=document.createElement('canvas');sheet.width=3400;sheet.height=1860;
    const c=sheet.getContext('2d');c.scale(2,2);
    const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    gl.setSize(620,780);gl.outputColorSpace=T.SRGBColorSpace;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
    const camera=new T.OrthographicCamera(-1.15,1.15,1.447,-1.447,.2,30);
    camera.position.set(0,3.06,12);camera.lookAt(0,1.275,0);
    const palette=['#bc402e','#ad4362','#85509b','#2d6957','#356d9a'];
    const names=['Bella','Pippa','Momo','Theo','Bruno'];
    const zh=['貝拉','皮帕','桃桃','提歐','布魯諾'];
    await document.fonts.load('960 32px Nunito');
    await document.fonts.load('800 24px KitchenTC',zh.join(''));
    for(let row=0;row<2;row++){
      const y=row*423;
      const bg=c.createLinearGradient(0,y,0,y+423);
      bg.addColorStop(0,row?'#fff4db':'#f6efe6');bg.addColorStop(.73,row?'#fff9e9':'#fffaf2');bg.addColorStop(1,row?'#f2dbb2':'#ebdfcd');
      c.fillStyle=bg;c.fillRect(0,y,1700,425);
      c.fillStyle=row?'#783519':'#786556';c.textAlign='center';
      c.font='940 24px Nunito';
      c.fillText(row?'AFTER':'BEFORE',78,y+214);
      c.beginPath();c.moveTo(152,y+40);c.lineTo(152,y+391);c.strokeStyle='#ad845e55';c.lineWidth=2;c.stroke();
      for(let i=0;i<5;i++){
        const actor=(row?makeHog:originalHog)(T,i);
        const scene=new T.Scene();lights(scene,true);scene.add(actor.group);
        actor.group.rotation.y=-.355;actor.pose(.39);
        const x=306+306*i;
        let count=0;
        actor.group.traverse(o=>{
          if(!o.isMesh)return;
          const g=o.geometry;
          count+=g.index.count/3;
          for(const attr of Object.values(g.attributes))if(!attr.array.every(Number.isFinite))throw Error('Nonfinite vertices');
        });
        const poses=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
        for(const args of poses){
          actor.pose(1,...args);actor.group.updateMatrixWorld(true);
          actor.group.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid pose')});
        }
        actor.pose(.39);
        gl.render(scene,camera);
        renders.push([actor.group.name,Math.round(count),gl.info.render.calls]);
        c.save();c.translate(x,y+383);c.scale(1,.175);
        const shadow=c.createRadialGradient(0,0,0,0,0,131);
        shadow.addColorStop(0,'#4b230e94');shadow.addColorStop(.52,'#6e391e58');shadow.addColorStop(1,'#8b592600');
        c.fillStyle=shadow;c.fillRect(-135,-135,270,270);c.restore();
        c.drawImage(gl.domElement,x-155,y+15,310,390);
        scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}o.shadow?.dispose()});
      }
    }
    c.fillStyle='#fff9ec';c.fillRect(0,846,1700,84);c.textAlign='center';
    for(let i=0;i<5;i++){
      const x=306+i*306;
      c.fillStyle=palette[i];c.font='980 32px Nunito';const w=c.measureText(names[i]).width;
      c.fillText(names[i],x-(zh[i].length*24+15)/2,897);
      c.fillStyle='#593925';c.font='800 24px KitchenTC';c.fillText(zh[i],x+(w+15)/2,895);
    }
    gl.dispose();
    return [sheet.toDataURL('image/jpeg',.92).split(',')[1],renders];
  });
  save('lineup',Buffer.from(stats[0],'base64'));
  console.log('Geometry totals',JSON.stringify(stats[1]));
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
