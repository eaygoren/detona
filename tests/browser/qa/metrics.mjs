import { execFileSync } from 'node:child_process';

export const round = n => +n.toFixed(2);

export function summary(values) {
    const sorted = [...values].sort((a,b) => a-b);
    const at = q => round(sorted[Math.ceil(q * sorted.length)-1]);
    return { n: values.length, median: at(.5), p95: at(.95), max: at(1) };
}

export async function metrics(browser, page) {
    const client = await page.context().newCDPSession(page);
    const host = await browser.newBrowserCDPSession();
    await client.send('Performance.enable');
    async function read() {
        const { metrics } = await client.send('Performance.getMetrics');
        const { processInfo } = await host.send('SystemInfo.getProcessInfo');
        const value = key => metrics.find(m=>m.name===key).value;
        return { time: value('Timestamp'), task: value('TaskDuration'), heapMiB: round(value('JSHeapUsedSize')/2**20),
            processes: processInfo.filter(x=>x.id>0) };
    }
    async function memory(label) {
        await client.send('HeapProfiler.collectGarbage');
        const { heapMiB, processes } = await read();
        const counts = await client.send('Memory.getDOMCounters');
        const ids = processes.filter(x=>x.type==='renderer' && Number.isInteger(x.id)).map(x=>x.id);
        let workingSetMiB;
        if (process.platform==='win32' && ids.length) {
            const bytes = execFileSync('powershell.exe',['-NoProfile','-Command',
                '(Get-Process -Id '+ids.join(',')+' -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum'],
                {windowsHide:true,encoding:'utf8'});
            workingSetMiB = round(Number(bytes.trim())/2**20);
        }
        const row = { label, heapMiB, workingSetMiB, ...counts, renderers: ids.length };
        console.log('Memory', JSON.stringify(row));
        return row;
    }
    return {read, memory, close:async()=>{await client.detach();await host.detach()}};
}

export function utilization(before, after) {
    const seconds = after.time-before.time;
    const cpu = after.processes.reduce((s, x)=>{
        const prior=before.processes.find(p=>p.id===x.id);
        return s+(prior ? x.cpuTime-prior.cpuTime : 0);
    },0);
    return { seconds:round(seconds), browserCpuCores:round(cpu/seconds),
        mainThreadPct:round(100*(after.task-before.task)/seconds), heapMiB:after.heapMiB };
}
