import assert from 'node:assert/strict';
import { pageFor, start, first, corridor, settle, back } from './common.mjs';

const transient = '.supply-fx,.energy-flight,.wind-streak,.stamina-delta';

// Use the real presentation code with the camera held still. No time passes between the
// three pickups, so all their particles must be owned by different animations.
function overlap() {
    const {feedback,engine,view}=qaRound, {position}=engine.board.nomad;
    const item = (x,kind,gain,depleted=false) => ({x,y:position.y,kind,gain,depleted});
    const pickups=[item(6,'crystal',5),item(7,'camp',2,true),item(8,'crystal',5)];
    const energy={before:25,spent:12,gain:12,chord:[],pickups};
    for(const p of pickups.slice(0,-1))feedback.collect(p);
    feedback.play({energy,windChanged:true});
    const nodes=Array.from(document.querySelectorAll('.supply-fx,.energy-flight,.wind-streak,.stamina-delta'));
    const reused=nodes.filter(n=>window.lastBurst?.has(n)).length;
    window.lastBurst=new WeakSet(nodes);
    const local=x=>view.tileAt({x,y:8}).parentElement;
    return {
        count:nodes.length, reused,
        playing:nodes.filter(n=>n.getAnimations().length===1).length,
        amounts:document.querySelector('.stamina-delta')?.textContent,
        compact:local(6).querySelectorAll('.supply-fx.compact').length,
        full:local(8).querySelectorAll('.supply-fx:not(.compact)').length,
        smoke:local(7).querySelectorAll('.camp-smoke').length,
        orbs:local(7).querySelectorAll('.camp-orb').length,
        flights:document.querySelectorAll('.energy-flight').length,
        gusts:document.querySelectorAll('.wind-streak').length,
    };
}

async function setup(p) {
    await start(p,'Nomad','medium');
    await first(p);
    await p.mouse.move(1,1);
    await p.waitForTimeout(800);
    await p.evaluate(corridor,{x:8});
    await p.evaluate(()=>{
        const b=qaRound.engine.board;
        b.cells[8][6].adjacentMines=2;
        b.cells[8][7].campReserve=2;
        qaRound.render();
    });
    await settle(p);
}

// Sample both peaks on their own clocks. A new wind direction must still turn
// along the short arc, even if a layout change interrupts the pulse.
function hudPulse() {
    const {engine,feedback}=qaRound;
    const {wind}=engine.board.nomad;
    const arrow=document.querySelector('.wind-arrow');
    const track=document.querySelector('.stamina-track');
    window.dispatchEvent(new Event('resize'));
    wind.current='West';
    qaRound.render();
    feedback.play({energy:{before:20,spent:0,gain:5,chord:[],pickups:[{kind:'crystal',gain:5,x:6,y:8}]}});
    const sample=node=>{
        const [animation]=node.getAnimations();
        const {duration,delay}=animation.effect.getTiming();
        animation.pause();
        animation.currentTime=delay+duration/2;
        return [duration,delay,getComputedStyle(node).opacity];
    };
    const rotation=arrow.getAnimations().find(a=>a.effect.getKeyframes()[0].rotate);
    const pulses=[sample(track.querySelector('.stamina-glow')),sample(arrow.querySelector('.wind-glow'))];
    const animations=[...arrow.getAnimations({subtree:true}),...track.getAnimations({subtree:true})];
    const filters=animations.some(a=>a.effect.getKeyframes().some(frame=>frame.filter));
    window.dispatchEvent(new Event('resize'));
    return {pulses,filters,arc:rotation.effect.getKeyframes().map(frame=>frame.rotate),
        turn:rotation.effect.getTiming().duration,final:arrow.style.rotate,
        cancelled:animations.every(a=>a.playState==='idle')};
}

// The entering award must not change the page width while the camera is moving.
async function campNotice(p) {
    const result=await p.evaluate(async()=>{
        const {events,achievements}=qaRound.services;
        const pickup=()=>events.emit('nomadPickup',{crystals:0,total:1,campEnergy:2});
        const width=document.documentElement.scrollWidth;
        pickup();
        const immediate=achievements.isUnlocked('home_sweet_home');
        await Promise.resolve();
        const toast=document.querySelector('#notifications .toast');
        const [animation]=toast.getAnimations();
        animation.pause();
        const sample=ms=>{
            animation.currentTime=ms;
            const r=toast.getBoundingClientRect();
            return [Math.round(innerWidth-r.right),r.top,Number(getComputedStyle(toast).opacity),
                document.documentElement.scrollWidth===width];
        };
        const frames=[250,500,3500,3750].map(sample);
        const duration=animation.effect.getTiming().duration;
        animation.finish();
        return {immediate,title:toast.querySelector('h2').textContent,duration,frames};
    });
    const half=[20-Math.min(360,p.viewportSize().width-40)*.6,20,.5,true];
    const still=[20,20,1,true];
    assert.deepEqual(result,{immediate:true,title:'Home Sweet Home',duration:4000,
        frames:[half,still,still,half]});
    const notices=p.locator('#notifications .toast');
    await notices.waitFor({state:'detached'});
    await p.evaluate(()=>qaRound.services.events.emit('nomadPickup',{crystals:0,total:1,campEnergy:2}));
    assert.equal(await notices.count(),0);
}

async function check(p,ctx,touch) {
    await setup(p);
    await campNotice(p);
    const counts=await p.evaluate(overlap);
    assert.deepEqual(counts,{count:83,reused:0,playing:83,amounts:'−12+12',compact:16,
        full:16, smoke:4,orbs:7,flights:16,gusts:8});
    await p.waitForFunction(selector=>!document.querySelector(selector),transient);
    const second=await p.evaluate(overlap);
    assert.deepEqual(second,{...counts,reused:counts.count});
    ctx.result[touch?'phone':'desktop']=second;
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
    assert.equal(await p.locator(transient).count(),0);

    // Five simultaneous crystals exceed the reserve. Every flight must still play.
    const overflow=await p.evaluate(()=>{
        const launch=()=>{
            for(let x=5;x<10;x++)qaRound.feedback.collect({x,y:8,kind:'crystal',gain:5});
            return [...document.querySelectorAll('.energy-flight')];
        };
        const first=new Set(launch());
        window.dispatchEvent(new Event('resize'));
        const next=launch();
        window.dispatchEvent(new Event('resize'));
        return [first.size,next.length,next.filter(node=>first.has(node)).length];
    });
    assert.deepEqual(overflow,[40,40,16]);

    assert.deepEqual(await p.evaluate(hudPulse),{
        pulses:[[425,390,'1'],[420,0,'1']],filters:false,arc:['0deg','-90deg'],
        turn:415,final:'270deg',cancelled:true,
    });

    // Cancel and reuse in one task. A pending cancel must not remove a new particle.
    const replay=await p.evaluate(async()=>{
        const {feedback,engine}=qaRound;
        const point={...engine.board.nomad.position};
        const pickup={...point,kind:'crystal',gain:5};
        const send=()=>feedback.play({windChanged:true,energy:{before:10,gain:5,spent:1,chord:[],pickups:[pickup]}});
        send();
        window.dispatchEvent(new Event('resize'));
        send();
        await new Promise(requestAnimationFrame);
        return document.querySelectorAll('.energy-flight,.wind-streak').length;
    });
    assert.equal(replay,16);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForFunction(selector=>!document.querySelector(selector),transient);
    assert.equal((await p.evaluate(overlap)).count,0);
    assert.deepEqual(await p.evaluate(()=>{
        qaRound.engine.board.nomad.wind.current='East';
        qaRound.render();
        const arrow=document.querySelector('.wind-arrow');
        return [arrow.style.rotate,arrow.getAnimations({subtree:true}).length,
            getComputedStyle(document.querySelector('.stamina-glow')).opacity];
    }),['90deg',0,'0']);
    await p.emulateMedia({reducedMotion:'no-preference'});
    await settle(p);
    assert.equal((await p.evaluate(overlap)).count,83);
    await p.evaluate(()=>document.querySelector('.hud .status').click());
    assert.equal(await p.locator(transient).count(),0);
    await back(p);
    assert.equal(await p.locator('#notifications').evaluate(el=>getComputedStyle(el).position),'absolute');
    await p.close();
}

export async function run(ctx) {
    for(const touch of [false,true]) await check(await pageFor(ctx,touch),ctx,touch);
}
