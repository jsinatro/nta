'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../portrait-crop.js'),'utf8'),ctx);
for(const [w,h] of [[900,1600],[1600,900],[450,450],[1,2]]){
 for(const z of [1,2,12])for(const [x,y] of [[0,0],[.4,.2],[1,1]]){
  const c=vm.runInContext(`AtlasPortraitCrop.fit(${w},${h},${x},${y},${z})`,ctx);
  assert(c.x>=0&&c.y>=0&&c.x+c.w<=1.000001&&c.y+c.h<=1.000001);
  assert(Math.abs(c.w*w-c.h*h)<1e-6);
 }
}
console.log('Enquadramento em fotos horizontais/verticais: quadrado, limites, zoom e bordas OK.');
