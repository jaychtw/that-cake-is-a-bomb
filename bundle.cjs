// Rebuild an offline, double-clickable copy using only Node.
const fs = require('node:fs');
const read = file => fs.readFileSync(file,'utf8');
const url = (file,type) => 'data:'+type+';base64,'+fs.readFileSync(file).toString('base64');
const html = read('index.html')
  .replace('<link rel="icon" href="assets/logo.png">','')
  .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+read('game.css')+'</style>')
  .replaceAll('assets/kitchen.png',url('assets/kitchen.png','image/png'))
  .replaceAll('vendor/KitchenTC.woff2',url('vendor/KitchenTC.woff2','font/woff2'))
  .replaceAll('vendor/Nunito.ttf',url('vendor/Nunito.ttf','font/ttf'))
  .replace('<img src="assets/logo.png" alt="">','')
  .replaceAll('assets/logo.png',url('assets/logo.png','image/png'))
  .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>'<script>'+read(path).replace(/<\/script/gi,'<\\/script')+'\n</script>');
fs.writeFileSync('That-Cake-is-a-Bomb.html',html);
