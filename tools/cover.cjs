const {chromium}=require('playwright-core');
const fs=require('node:fs'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce',locale:'en-US'});
 p.on('pageerror',e=>console.error(e));
 const html=fs.readFileSync('index.html','utf8').replace('<script src="src/game.js"></script>','').replace('<script src="src/stage.js"></script>','');
 fs.writeFileSync('artboard.html',html);
 await p.goto(pathToFileURL('artboard.html').href);
 const stage=fs.readFileSync('src/stage.js','utf8')
 .replace('Math.max(7.11,11.88*height/width)','6.15')
 .replace('.407:.498','.407:.508').replace(':.468;',':.518;')
 .replace('x=xHome,y=0,z=.99,yaw=-.59,pitch=0,scale=1,chew=0,joy=0,surprise=0','x=3.50,y=0,z=1.68,yaw=-.62,pitch=0,scale=1.52,chew=0,joy=0,surprise=.48')
 .replace('g.rotation.y=theta;','g.rotation.y=theta;g.scale.setScalar(1.36);')
 .replace('model.group.rotation.y=rot;', 'model.group.rotation.y=rot;')
 .replace('const time=reduced.matches?0:animTime;','const time=0.7;');
 await p.addScriptTag({content:stage});
 await p.addStyleTag({content:'#hud>:not(h1),#loading{display:none!important} h1{top:12%;left:2.2%;width:36.6%; transform:rotate(-8deg);filter:drop-shadow(0 11px 7px #51220a88)} #game:before{filter:blur(7px) saturate(.8)}'});
 await p.evaluate(async()=>{
    const g=CakePuzzle.start(CakePuzzle.make(0,173));
    const st=Bakery(document.querySelector('#scene'),()=>{});
    st.changeHog(0);
    g.eaten[1][0]=true;g.eaten[1][1]=true;g.eaten[1][3]=true;g.bites=3;
    CakePuzzle.act(g,'scan',0,0);
    st.load(g);st.choose(0,g.board.bombs[0]);
    await document.querySelector('h1 img').decode();
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 });
 const bytes=await p.screenshot({type:'png'});
 for(let w of [480,960]){
   let b=await p.evaluate(async({image,width})=>{
     let im=new Image();im.src='data:image/png;base64,'+image;await im.decode();
     const c=document.createElement('canvas');c.width=width;c.height=width*9/16;
     const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,c.width,c.height);
     return c.toDataURL('image/webp',.92).split(',')[1];
   },{image:bytes.toString('base64'),width:w});
   console.log('SHA'+w,crypto.createHash('sha256').update(Buffer.from(b,'base64')).digest('hex'));
   for(const part of b.match(/.{1,5000}/g))console.log('ART'+w,part);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
