import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const engine=path.join(here,'programatic-demo');
const revision='5104336d21edec84c78c1a35964e7d08b93703bf';
function run(command,args,cwd=here){const r=spawnSync(command,args,{cwd,stdio:'inherit',shell:command==='pnpm'&&process.platform==='win32'});if(r.status!==0)throw new Error(`${command} failed (${r.status}): ${r.error??''}`);}
if(!fs.existsSync(path.join(engine,'.git'))){run('git',['clone','https://github.com/ashrafchowdury/programatic-demo.git',engine]);run('git',['-c',`safe.directory=${engine.replaceAll('\\','/')}`,'checkout',revision],engine);}
const current=spawnSync('git',['-c',`safe.directory=${engine.replaceAll('\\','/')}`,'rev-parse','HEAD'],{cwd:engine,encoding:'utf8'});
if(current.stdout.trim()!==revision)throw new Error(`Expected renderer ${revision}; found ${current.stdout.trim()}. Review upgrades explicitly.`);
for(const [source,target] of [['renderer-package.json','package.json'],['renderer-pnpm-lock.yaml','pnpm-lock.yaml']]) {
    if(fs.existsSync(path.join(here,source)))fs.copyFileSync(path.join(here,source),path.join(engine,target));
}
if(!process.argv.includes('--configure-only')) {
    run('pnpm',['install','--frozen-lockfile'],engine);
    run(process.execPath,[path.join(engine,'node_modules/playwright/cli.js'),'install','chromium'],engine);
    run(process.execPath,[path.join(engine,'node_modules/@remotion/cli/remotion-cli.js'),'browser','ensure'],engine);
}
await import('./adapt-renderer.mjs');
