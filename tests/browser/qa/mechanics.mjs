import assert from 'node:assert/strict';
import { pageFor, start, first, sizes, back } from './common.mjs';

export function specialCells(effects = true){
    const {engine,view}=qaRound;
    const {board:b,timer}=engine;
    const a=Math.floor(b.width/2), row=b.cells[a];
    function click(dx,button=0) {
        view.tileAt({x:a+dx,y:a}).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse',button}));
    }
    const check=(test,msg)=>{if(!test)throw Error(msg)};
    check(!row[a].mine && row[a].state===1,'Unsafe opening');
    const plain={mine:false,distortion:false,tunnel:0,shield:false,magnet:false,state:0,mutated:false,fuzzy:false,
        crystal:undefined,campReserve:undefined,magnetMarked:false,confused:false,adjacentMines:1,adjacentSafe:7};
    const setup=(dx,props={})=>{
        Object.assign(row[a+dx],plain,props);
        qaRound.render();
    };
    setup(1,{shield:true});
    click(1,2);check(b.flagCount===1,'Flag missing');
    click(1,2);check(!b.flagCount,'Flag stuck');
    click(1);
    check(b.collectedShields===1,'Shield missing');
    setup(2,{mine:true});
    click(2);
    check(!b.collectedShields && !row[a+2].mine && b.status==='playing','Shield not consumed');
    setup(3,{magnet:true});
    click(3);
    check(b.magnetActive && view.grid.classList.contains('scanning'),'Missing magnet');
    const scan=a+4;
    for(let y=a-1;y<=a+1;y++)for(let x=scan-1;x<=Math.min(scan+1,b.width-1);x++)
        if(x!==scan-1||y!==a) Object.assign(b.cells[y][x],plain);
    b.cells[a-1][scan].mine=true;
    qaRound.render();
    click(4);
    check(!b.magnetActive && b.cells[a-1][scan].magnetMarked &&
        view.tileAt({x:scan,y:a-1}).classList.contains('marked'),'Magnetic pulse');
    if(!b.nomad){
        setup(4,{mine:true,distortion:true});
        click(4);
        check(timer.countdown && b.triggeredDistortions===1 && b.cells[a+1][scan].confused,'Distortion');
        const logo=document.querySelector('.hud .game-logo');
        check(logo && getComputedStyle(logo).filter.includes('#distortion') === effects,'Logo distortion');
        timer.deadline=Date.now()-1;
        click(-1);
        check(b.status==='lost' && !timer.running,'Timeout');
    }else{
        setup(-1,{state:1,fuzzy:true,fuzzyOffset:1,adjacentMines:2});
        const tile=view.tileAt({x:a-1,y:a});
        check(tile.textContent==='3' && tile.classList.contains('fuzzy'),'Fuzzy');
        setup(-1,{state:1,fuzzy:true,mutated:true,adjacentSafe:4});
        check(tile.textContent==='4' && tile.classList.contains('mutated'),'Mutation priority');
        setup(-1,{state:1});
        const base=getComputedStyle(tile);
        for(const item of [{tunnel:1},{shield:true},{magnet:true},{campReserve:2},{crystal:true}]){
            setup(-2,{...item,state:1});
            const other=view.tileAt({x:a-2,y:a}), style=getComputedStyle(other,'::after');
            check(other.dataset.clue==='1' && style.fontSize==='21px' && style.color==='rgb(255, 255, 255)','Clue');
            for(const prop of ['fontFamily','fontStyle','fontWeight','textShadow']){
                check(style[prop]===base[prop],prop+' differs '+style[prop]+' / '+base[prop]);
            }
        }
    }
}

export async function run(ctx){
    const p=await pageFor(ctx);
    ctx.result.cases=[];
    for(const mode of ['Classic','Nomad'])for(const level of sizes){
        const label=mode+' '+level;
        await start(p,mode,level);
        try{
            await first(p);
            await p.evaluate(specialCells);
            for(const win of [false,true]){
                await p.evaluate(()=>document.querySelector('.hud .status').click());
                await first(p);
                const status=await p.evaluate(win=>{
                    const {engine,view}=qaRound, b=engine.board;
                    const a=Math.floor(b.width/2);
                    if(win)for(const c of b.cells.flat())if(!c.mine)c.state=1;
                    Object.assign(b.cells[a][a+1],{state:0,mine:!win,distortion:false,tunnel:0,magnet:false,shield:false,
                        adjacentMines:1,crystal:undefined,campReserve:undefined});
                    qaRound.render();
                    view.tileAt({x:a+1,y:a}).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));
                    return [b.status,engine.timer.running];
                },win);
                assert.deepEqual(status,[win?'won':'lost',false]);
                if(mode==='Nomad')await p.locator('.expedition-summary[open]').waitFor();
            }
            ctx.result.cases.push(label);
            console.log('passed',label);
        }catch(e){
            ctx.result.errors.push(label+' '+e.stack);console.log(label,e.message.slice(0,130));
        }
        await p.evaluate(()=>document.querySelector('.hud .status').click());
        await back(p);
    }
    await p.close();
}
