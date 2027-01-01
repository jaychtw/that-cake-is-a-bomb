// Draw in local art units. The stage projects the bite point every frame so
// the same burst fits all three tiers, even if the viewport changes mid-bite.
function cakeBlast(canvas) {
  const c=canvas.getContext('2d'), tau=Math.PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const out=x=>1-(1-clamp(x))**3;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  // Stable variations keep each spark and puff on a continuous path.
  const vary=i=>.5+.5*Math.sin(i*73.31+3.4);
  const puffs=Array.from({length:10},(_,i)=>({
    angle:(i+.12*vary(i))*tau/10,
    radius:25+14*vary(i+8),
    reach:53+11*vary(i+17),
    delay:.065*vary(i+49)
  }));

  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function star(n,r,angle,color,inner){
    c.fillStyle=color;c.beginPath();
    for(let i=0;i<n;i++){
      const a=angle+tau*i/n;
      const tip=r*(.74+.37*vary(i+4));
      const valley=a-Math.PI/n;
      if(i)c.quadraticCurveTo(r*inner*Math.cos(valley),r*inner*Math.sin(valley),tip*Math.cos(a),tip*Math.sin(a));
      else c.moveTo(tip*Math.cos(a),tip*Math.sin(a));
    }
    const v=angle-Math.PI/n,first=r*(.74+.37*vary(4));
    c.quadraticCurveTo(r*inner*Math.cos(v),r*inner*Math.sin(v),first*Math.cos(angle),first*Math.sin(angle));
    c.fill();
  }

  function cloud(t){
    // Build the silhouette in passes so the inner highlights join cleanly.
    for(let band=0;band<3;band++){
      for(const p of puffs){
        const age=clamp((t-p.delay)/(.94-p.delay));
        const open=out(age/.36),clear=smooth((age-.29)/.62);
        const a=p.angle+.13*clear;
        const d=p.reach*open+43*clear;
        const r=p.radius*out(age/.26)*(1-clear);
        if(r<.2)continue;
        const x=Math.cos(a)*d,y=Math.sin(a)*d*.87-27*age*age;
        if(band===0){
          dot(x,y,r+1.7*(1-clear),'#bd3a0b');
          dot(x+r*.63,y-r*.32,r*.56,'#c43d0c');
        }else if(band===1){
          dot(x,y,r,'#e65612');
          dot(x+r*.61,y-r*.33,r*.52,'#ef6716');
        }else{
          dot(x-r*.11,y-r*.16,r*.78,'#ff8822');
          dot(x-r*.23,y-r*.27,r*.55,'#ffaf2d');
          c.fillStyle='#fff0a4';c.beginPath();
          c.ellipse(x-r*.48,y-r*.58,.23*r,.112*r,-.64,0,tau);c.fill();
          dot(x-r*.15,y-r*.76,r*.072,'#fff8dc');
        }
      }
    }
  }

  function rays(t){
    for(let i=0;i<18;i++){
      const a=tau*(i+.4*vary(i+3))/18;
      const u=clamp((t-.054*vary(i+8))/.56);
      const end=(100+64*vary(i+12))*out(u/.48);
      const start=end*smooth((u-.06)/.94),w=(i%3?4:9)*(1-u);
      if(end-start<1)continue;
      c.save();c.scale(1,.87);c.rotate(a);
      c.fillStyle=i%3?'#db480a':'#ffc02c';
      c.beginPath();c.moveTo(start,-w);c.lineTo(end,0);c.lineTo(start,w);c.fill();
      if(i%3===1)dot(end+3,0,w*1.46,'#e45508');
      c.restore();
    }
  }

  function sparks(t){
    for(let i=0;i<23;i++){
      const u=clamp((t-.14*vary(i))/(.7+.29*vary(i+14)));
      if(!u||u===1)continue;
      const a=i*2.4,d=(99+66*vary(i+5))*(1-(1-u)**2);
      const x=Math.cos(a)*d,y=Math.sin(a)*d*.79+u*(64*u-43);
      const r=(4+5*vary(i+13))*Math.sin(Math.PI*Math.sqrt(u));
      if(i%3){
        dot(x,y,r*.77,'#cb440a');dot(x,y-r*.12,r*.64,'#ff9316');
        dot(x-r*.19,y-r*.34,r*.25,'#ffe996');
      }else{
        c.save();c.translate(x,y);c.rotate(i+.9*u);c.scale(.76,1);
        star(4,r*2.15,0,'#f7770d',-.23);
        star(4,r*1.6,0,'#fff7ad',-.28);
        c.restore();
      }
    }
  }

  function draw(x,y,r,t){
    const side=Math.round(r*3.8);
    const size=Math.min(1024,Math.ceil(side*(devicePixelRatio||1)));
    if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
    canvas.style.width=canvas.style.height=side+'px';
    canvas.style.left=(x-side/2)+'px';canvas.style.top=(y-side/2)+'px';
    canvas.hidden=false;
    c.setTransform(size/380,0,0,size/380,size/2,size/2);
    c.clearRect(-190,-190,380,380);
    const flash=1-smooth((t-.14)/.48);
    if(flash>0){
      const glow=c.createRadialGradient(0,0,0,0,0,158);
      glow.addColorStop(0,'#ffef91');glow.addColorStop(.56,'#ffac1848');glow.addColorStop(1,'#ffb30b00');
      c.globalAlpha=flash;dot(0,0,158,glow);
    }
    c.globalAlpha=1;
    rays(t);
    cloud(t);
    if(flash>0){
      // A sharp first frame opens up into a softer, scalloped fireball.
      const core=(.35+.65*out(t/.16))*flash;
      c.save();c.scale(1,.86);
      star(13,116*core,.11,'#ef630d',-.08);
      star(13,107*core,.11,'#ffd138',-.11);
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        dot(Math.cos(a)*29*core,Math.sin(a)*29*core,(19+12*vary(i))*core,'#ffd138');
      }
      star(11,84*core,-.22,'#fff194',-.21);
      star(11,72*core,-.22,'#fffcd4',-.24);
      dot(0,0,21*core,'#fffcd4');
      c.restore();
    }
    sparks(t);
  }
  return {draw,hide(){canvas.hidden=true}};
}
