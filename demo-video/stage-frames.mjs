import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
export function stageFrames(name) {
  const engine=path.join(here,'programatic-demo'),dir=path.join(engine,'recordings',`${name}.frames`),file=path.join(dir,'frames.ffconcat');
  const rows=fs.readFileSync(file,'utf8').split(/\r?\n/);
  const fps=60,files=[],ends=[];let current,total=0;
  const dest=path.join(engine,'public','frames',name);fs.mkdirSync(dest,{recursive:true});
  for(const row of rows){
    if(row.startsWith("file '"))current=row.slice(6,-1).replaceAll("'\\''", "'");
    if(row.startsWith('duration ')){
      const base=path.basename(current);const source=path.isAbsolute(current)?current:path.join(dir,current);
      fs.copyFileSync(source,path.join(dest,base));
      total+=Math.round(Number(row.slice(9))*fps);files.push(`frames/${name}/${base}`);ends.push(total);
    }
  }
  if(!files.length)throw new Error('No CDP frames were staged.');
  fs.writeFileSync(path.join(engine,'public',`${name}.frames.json`),JSON.stringify({fps,files,ends}));
  console.log(`Staged ${files.length} lossless frame runs (${(total/fps).toFixed(2)}s) for ${name}.`);
}
if(process.argv[1]===fileURLToPath(import.meta.url))stageFrames(process.argv[2]??'tindahub');
