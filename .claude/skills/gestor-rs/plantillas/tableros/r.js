const {chromium}=require('playwright');const fs=require('fs');(async()=>{fs.mkdirSync(__dirname+'/out',{recursive:true});
const b=await chromium.launch();const n=6;
const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
p.on('pageerror',e=>console.error('ERR',e.message));
for(let i=0;i<n;i++){await p.goto('file://'+__dirname+'/tablero.html?i='+i);await p.waitForFunction(()=>window.DONE);await p.waitForTimeout(150);const s=await p.evaluate(()=>G.slug);await p.screenshot({path:__dirname+`/out/${s}.png`});}
const q=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
for(let i=0;i<n;i++){await q.goto('file://'+__dirname+'/por-que.html?i='+i);await q.waitForTimeout(400);const s=await q.evaluate(()=>G.slug);await q.screenshot({path:__dirname+`/out/${s}-porque.png`});}
const h=await b.newPage({viewport:{width:1960,height:800},deviceScaleFactor:1});
await h.goto('file://'+__dirname+'/hoja.html');await h.waitForTimeout(500);await h.screenshot({path:__dirname+'/out/_hoja.png',fullPage:true});
await b.close()})();
