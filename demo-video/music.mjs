import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
export function generateMusic(duration=45) {
  // Adapt the project's original sample-free synthesizer to this film's length.
  // This reads the existing source and writes only into the demo renderer.
  const project=path.join(here,'programatic-demo');
  let code=fs.readFileSync(path.join(here,'../marketing/video/scripts/create-audio-upbeat.mjs'),'utf8');
  code=code.replace("const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');",`const project = ${JSON.stringify(project)};`)
    .replace('const duration = 36;',`const duration = ${duration};`)
    .replace('const samples = sampleRate * duration;','const samples = Math.ceil(sampleRate * duration);')
    .replace('bar < 18','bar < Math.ceil(duration / barLength)')
    .replaceAll('bar >= 16','bar >= Math.ceil(duration / barLength) - 2')
    .replaceAll('bar < 16','bar < Math.ceil(duration / barLength) - 2')
    .replaceAll('bar === 16','bar === Math.ceil(duration / barLength) - 2')
    .replaceAll('bar === 17','bar === Math.ceil(duration / barLength) - 1');
  const source=path.join(here,'.runtime/music-generated.mjs');fs.writeFileSync(source,code);
  const r=spawnSync(process.execPath,[source],{stdio:'inherit'});if(r.status!==0)throw new Error('Local soundtrack synthesis failed.');
  fs.mkdirSync(path.join(project,'public/audio'),{recursive:true});
  fs.copyFileSync(path.join(project,'public/soundtrack.wav'),path.join(project,'public/audio/tindahub.wav'));
}
