import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

assert.equal(process.platform,'win32','This smoke test requires Windows and WebView2');
const config = JSON.parse(readFileSync('tauri/tauri.conf.json','utf8'));
const override = resolve('build/qa646/window.json');
mkdirSync('build/qa646',{recursive:true});
writeFileSync(override,JSON.stringify({
    identifier: 'com.detona.qa646isolated',
    app: { windows: config.app.windows.map(w=>({...w, visible:false, focus:false})) },
},null,2));
const manifest='tauri/Cargo.toml';
const original=readFileSync(manifest,'utf8');
try {
    execFileSync(process.execPath, ['node_modules/@tauri-apps/cli/tauri.js','build','--no-bundle','--config',override,'--','--locked'],{
        stdio:'inherit',windowsHide:true,
        env:{...process.env,CARGO_TARGET_DIR:resolve('tauri/target/qa646'),CARGO_BUILD_JOBS:'4'},
    });
} finally {
    // Tauri normalizes the Windows manifest to LF. Leave content edits intact.
    const current=readFileSync(manifest,'utf8');
    if(current!==original && current===original.replaceAll('\r\n','\n'))writeFileSync(manifest,original);
}

const probe=createServer().listen(0,'127.0.0.1');
await once(probe,'listening');
const {port}=probe.address();probe.close();
const url='http://127.0.0.1:'+port;
const app=spawn('tauri/target/qa646/release/Detona.exe',[],{windowsHide:true,env:{...process.env,
  WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+port+' --remote-debugging-address=127.0.0.1 --mute-audio --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows'}});
let browser;
try{
 for(let i=0;i<60;i++){
  if(app.exitCode!==null) throw Error('Tauri exited '+app.exitCode);
  try{const list=await(await fetch(url+'/json/list')).json();if(list.some(t=>t.url.includes('tauri.localhost')))break;}catch{}
  await wait(180)
 }
 browser=await chromium.connectOverCDP(url,{timeout:9000});
 const page=browser.contexts()[0].pages().find(p=>p.url().includes('tauri.localhost'));
 assert(page);page.setDefaultTimeout(6000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 assert(await page.evaluate(()=>!!window.__TAURI_INTERNALS__));
 console.log('WebView2',browser.version(),await page.evaluate(()=>[innerWidth,innerHeight,document.visibilityState,!!window.__TAURI_INTERNALS__]));
 assert.equal(config.app.windows[0].backgroundColor,'#000000');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.reload();
 const backgrounds=await page.locator('.splash').evaluate(el=>
  [document.documentElement,el].map(node=>getComputedStyle(node).backgroundColor));
 assert.deepEqual(backgrounds,['rgb(0, 0, 0)','rgb(0, 0, 0)']);
 console.log('WebView2 splash background PASS');
 await page.emulateMedia({reducedMotion:'reduce'});
 if(await page.locator('.splash img').count())await page.locator('.splash img').evaluate(n=>n.getAnimations().forEach(a=>a.finish()));
 const click=async selector=>{await page.locator(selector).first().evaluate(n=>n.click())};
 const press=async name=>page.getByRole('button',{name,exact:true}).evaluate(n=>n.click());
 await press('Settings');
 if(await page.getByRole('button',{name:'Effects: ON'}).count())await press('Effects: ON');
 await page.getByRole('button',{name:'Effects: OFF'}).waitFor({state:'attached'});
 await wait(350);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.reload();
 await page.locator('html[data-effects-off] .splash').waitFor({state:'attached'});
 assert.equal(await page.locator('.splash canvas').count(),0);
 await click('.splash');
 await press('Settings');
 assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
 await press('Effects: OFF');
 assert.equal(await page.locator('.menu-route.moving').count(),1);
 await page.emulateMedia({reducedMotion:'reduce'});
 await press('Back');
 console.log('WebView2 Effects OFF on reload and ON after toggle PASS');
 for(const mode of ['Classic','Nomad']){
  await click('.main-menu .start');
  await page.getByRole('button',{name:mode,exact:true}).evaluate(n=>n.click());
  await click('.difficulty .massive');
  const c=page.locator('.board .cell').nth(mode==='Nomad'?820:1275);
  await c.evaluate(n=>n.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'mouse'})));
  assert(await c.locator('.tile:not(.hidden)').count());
  assert.equal(await page.locator('.board .cell').count(),mode==='Nomad'?1600:2500);
  console.log(mode,await page.locator('.board .cell').count(),await page.locator('.game-screen').getAttribute('class'));
  if(mode==='Nomad'){
   await click('.expedition-kit');await click('.kit-build');
   assert.equal(await page.locator('.stamina-current').textContent(),'57');
  }
  await click('.hud .status');
  await page.locator('.restarted').waitFor({state:'attached'});
  if(mode==='Classic'){ await click('.hud .back');await page.evaluate(()=>document.getAnimations().forEach(a=>{if(a.effect.getTiming().iterations===1)a.finish()})); }
 }
 // Use WebView2's own touch input on the restarted Nomad board.
 const client=await page.context().newCDPSession(page);
 await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await client.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await page.locator('.portrait-nomad').waitFor({state:'attached'});
 const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:0}]:[]});
 const at=loc=>loc.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return {x:r.x+r.width/2,y:r.y+r.height/2};
 });
 const cells=page.locator('.board .cell');
 const tap=async loc=>{await touch('touchStart',await at(loc));await touch('touchEnd')};
 await tap(cells.nth(820));
 await cells.nth(820).locator('.tile:not(.hidden)').waitFor({state:'attached'});
 await wait(650);
 const start=await at(cells.nth(819)),end=await at(cells.nth(821));
 await touch('touchStart',start);
 await touch('touchMove',end);
 assert(await page.locator('.route-layer line').count()>0);
 await touch('touchEnd');
 await wait(900);
 assert.equal(await page.locator('.route-layer line').count(),0);
 await tap(page.locator('.minimap'));
 await page.locator('.map-dialog[open]').waitFor({state:'attached'});
 await tap(page.locator('.map-close'));
 await page.locator('.map-dialog[open]').waitFor({state:'detached'});
 console.log('WebView2 touch emulation: route swipe, first map tap, close PASS');
 await client.detach();
 assert.deepEqual(errors,[]);
 console.log('Tauri PASS')
}finally{
 if(browser)await browser.close();
 if(app.exitCode===null)app.kill();
}
