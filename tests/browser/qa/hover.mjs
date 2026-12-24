import assert from 'node:assert/strict';
import { pageFor, start, first, corridor } from './common.mjs';
import { summary } from './metrics.mjs';
import { preview } from './performance.mjs';

// Check that a new destination updates the drawing even when its forecast is identical.
async function verifyUpdates(p) {
    await p.evaluate(corridor,{x:20,y:20,stamina:60});
    const result=await p.evaluate(()=>{
        const {engine,view,nomadControls,navigation}=qaRound;
        const mode=engine.board.nomad, meter=nomadControls.meter;
        const summary=document.querySelector('.route-summary');
        const svg=view.grid.querySelector('.route-layer');
        const show=x=>view.tileAt({x,y:20}).dispatchEvent(
            new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
        const visible=()=>[...svg.querySelectorAll('line')].filter(line=>!line.style.display);
        const check=(test,message)=>{if(!test)throw Error(message)};
        show(23);
        const marker=svg.querySelector('rect'), first=visible()[0];
        const map=view.minimap.node.toDataURL();
        const observer=new MutationObserver(()=>{});
        for(const node of [meter.track,summary,meter.strip.querySelector('.return-trail')])
            observer.observe(node,{subtree:true,attributes:true,childList:true,characterData:true});
        for(let i=0;i<80;i++){
            const x=i%2?23:17;
            show(x);
            check(marker.getAttribute('x')===String(x*view.size+1),'Wrong marker');
            if(i===0)check(view.minimap.node.toDataURL()!==map,'Stale minimap');
        }
        const identical=observer.takeRecords().length;
        observer.disconnect();
        show(38);
        observer.observe(svg,{childList:true});
        observer.observe(summary,{childList:true,subtree:true});
        for(let i=0;i<80;i++){
            const x=37-i%8;
            show(x);
            const lines=visible();
            check(lines.length===x-20 && lines[0]===first,'Wrong segment count or reuse');
            check(lines.at(-1).getAttribute('x2')===String(view.center({x,y:20}).x),'Stale endpoint');
            check(summary.firstChild.textContent===(x-20)+' steps','Stale step count');
        }
        const structural=observer.takeRecords().length;
        observer.disconnect();
        mode.wind.current='East';show(23);
        check(visible().every(l=>l.classList.contains('free')) && marker.classList.contains('free'),'Tailwind');
        show(17);
        check(visible().every(l=>l.classList.contains('headwind') && !l.classList.contains('free')),'Headwind');
        mode.wind.current='North';mode.stamina=3;show(23);
        check(svg.dataset.state==='last' && summary.querySelector('.route-note').textContent==='Last stamina','Last step');
        show(24);
        check(svg.dataset.state==='short' && !marker.classList.contains('free'),'Short route');
        engine.board.cells[20][21].state=0;show(23);
        check(svg.dataset.state==='blocked' && !visible().length,'Blocked route');
        navigation.clear();
        check(!svg.childElementCount && summary.hidden && !view.grid.classList.contains('planning'),'Stale preview');
        return {identical,structural};
    });
    assert.deepEqual(result,{identical:0,structural:0});
    return result;
}

// Measure nested calls without omitting or changing the original work.
export async function run(ctx) {
    const p=await pageFor(ctx);
    await start(p,'Nomad','massive');await first(p);await p.mouse.move(1,1);
    await p.waitForTimeout(800);
    // Same short and long paths as the full benchmark, before installing timing hooks.
    ctx.result.runs=[];
    for(let i=0;i<3;i++){
        ctx.result.runs.push({near:await preview(p,10),far:await preview(p,38)});
    }
    await p.evaluate(corridor,{x:1,y:20,stamina:60});
    const data=await p.evaluate(async()=>{
        const {engine,navigation,nomadControls,view}=qaRound;
        const rows=[];
        let row;
        function trace(object,method,key){
            const original=object[method];
            if(typeof original!=='function')throw Error('Missing method '+method);
            object[method]=function(...args) {
                const start=performance.now();
                const result=original.apply(this,args);
                if(row)row[key]=(row[key]??0)+(performance.now()-start);
                if(row && key==='getAnimations')row.fillQueries++;
                return result;
            };
        }
        trace(engine.board.nomad,'planWalk','plan');
        trace(navigation.preview,'draw','routeDrawing');
        trace(nomadControls,'preview','controls');
        trace(nomadControls.meter,'preview','meter');
        trace(nomadControls.meter.fill,'getAnimations','getAnimations');
        trace(view.minimap,'preview','minimap');
        for(let i=0;i<84;i++){
            await new Promise(requestAnimationFrame);
            const x=(i%2?38:10)-Math.floor(i/2)%8;
            const event=new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'});
            row={getAnimations:0,fillQueries:0};
            const start=performance.now();
            view.tileAt({x,y:20}).dispatchEvent(event);
            row.total=performance.now()-start;
            if(!navigation.visible || !('meter' in row) || !('routeDrawing' in row))throw Error('Missing trace');
            if(i>=4)rows.push(row);
            row=null;
        }
        return rows;
    });
    assert.equal(data.length,80);
    ctx.result.fillQueries=data.reduce((sum,row)=>sum+row.fillQueries,0);
    const keys=Object.keys(data[0]).filter(key=>key!=='fillQueries');
    ctx.result.timings=Object.fromEntries(keys.map(key=>[key,summary(data.map(row=>row[key]))]));
    console.log(ctx.result.timings);
    assert.equal(ctx.result.fillQueries,0,'Preview queried the browser for fill animations');
    ctx.result.redundantWrites=await verifyUpdates(p);
    await p.close();
}
