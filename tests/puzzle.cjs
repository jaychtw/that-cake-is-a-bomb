const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../src/puzzle.js'),'utf8');
const puzzle=Function(source+';return CakePuzzle')();
function check(P,runs){
 let checks=0;
 const assert=(cond,what)=>{if(!cond)throw new Error(what);checks++};
 for(let l=0;l<3;l++){
  for(let seed=0;seed<runs;seed++){
   const board=P.make(l,seed),{toppings:[a,b,c],bombs,n}=board;
   assert(board.seed===seed,'Generator exceeded retry limit');
   const viable=[];
   for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++){
    const aligned=x===y,opposite=(u,v)=>Math.abs(u-v)===n/2;
    let consistent;
    if(l===0)consistent=a[x]==='cherry'&&b[y]==='cherry'&&c[z]==='cherry'&&aligned&&opposite(z,x);
    if(l===1)consistent=a[x]==='berry'&&b[y]!=='mint'&&c[z]==='cherry'&&y===(x+1)%n&&opposite(z,y);
    if(l===2)consistent=a[(x+n-1)%n]==='mint'&&a[(x+1)%n]==='mint'&&opposite(y,x)&&z===(y+2)%n&&a[x]===c[z];
    if(consistent)viable.push([x,y,z]);
   }
   assert(viable.length===1&&viable[0].join()===bombs.join(),'Board disagrees with notes');
   if(!l)assert(a[0]==='berry','Opening selection cannot be dangerous');
   for(let j=0;j<3;j++){
    const g=P.start(board);
    assert(P.act(g,'flag',j,bombs[j])&&!P.act(g,'eat',j,bombs[j]),'Flag failed to protect');
    assert(P.act(g,'flag',j,bombs[j])&&P.act(g,'eat',j,bombs[j])&&g.status==='lost','Unflag or bomb failed');
    assert(!P.act(g,'flag',j,bombs[j]),'Acted after loss');
   }
   const g=P.start(board);
   assert(!P.act(g,'scan',0,0),'Free scan');
   let scanned=0;
   for(let j=0;j<3;j++)for(let k=0;k<n;k++){
    if(k===bombs[j])continue;
    assert(P.act(g,'eat',j,k)&&!P.act(g,'eat',j,k),'Ate twice');
    assert(P.stars(g)===Math.floor(g.bites/3)-scanned,'Star mismatch');
    if(scanned<3&&g.bites%3===0){
     assert(P.act(g,'scan',scanned,0),'Scan failed');
     assert(!P.act(g,'scan',scanned,0)&&!P.act(g,'flag',scanned,0)&&g.flags[scanned]===bombs[scanned],'Scan was not locked');
     scanned++;
    }
   }
   assert(g.status==='won'&&g.spent===3&&g.bites===3*(n-1),'Win condition failed');
  }
 }
 return {boards:3*runs,checks};
}

console.log(check(puzzle,1500));
