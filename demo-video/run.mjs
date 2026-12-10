import {spawn} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {stageFrames} from './stage-frames.mjs';
import {generateMusic} from './music.mjs';
import {execFileSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here),engine=path.join(here,'programatic-demo'),runtime=path.join(here,'.runtime');
fs.mkdirSync(runtime,{recursive:true});fs.mkdirSync(path.join(here,'output'),{recursive:true});
await import('./adapt-renderer.mjs');
const env={...process.env,DEMO_SPEED:'1.25',DEMO_KEEP_FRAMES:'1',DEMO_CONCURRENCY:process.env.DEMO_CONCURRENCY??'2',DEMO_GL:process.env.DEMO_GL??'angle',TINDAHUB_DEMO_RUNTIME:runtime};
function command(bin,args,cwd=root,extra={}) {return new Promise((resolve,reject)=>{const p=spawn(bin,args,{cwd,env,stdio:'inherit',...extra});p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(new Error(`${bin} ${args.join(' ')} exited ${code}`)));});}
const tsx=path.join(engine,'node_modules/tsx/dist/cli.mjs');
const stage=(script,...args)=>command(process.execPath,[tsx,`scripts/${script}.ts`,...args],engine);
const flags=new Set(process.argv.slice(2));
if(flags.has('--smoke')) {await stage('record-demo','smoke');stageFrames('smoke');await stage('convert','smoke');await stage('render','smoke');console.log('Offline record → convert → render passed.');process.exit(0);}
let server;
try {
  if(!flags.has('--render-only')) {
    if(!flags.has('--skip-build'))await command(process.platform==='win32'?'cmd.exe':'npm',process.platform==='win32'?['/d','/s','/c','npm run build']:['run','build']);
    const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
    const base=`http://127.0.0.1:${port}`;
    Object.assign(env,{APP_ENV:'testing',APP_DEBUG:'false',APP_KEY:`base64:${Buffer.alloc(32,9).toString('base64')}`,APP_URL:base,APP_CONFIG_CACHE:path.join(runtime,'config.php'),APP_ROUTES_CACHE:path.join(runtime,'routes.php'),DB_CONNECTION:'sqlite',DB_DATABASE:path.join(runtime,'demo.sqlite'),DB_URL:'',SESSION_DRIVER:'file',SESSION_FILES:path.join(runtime,'sessions'),SESSION_COOKIE:'tindahub_video',SESSION_DOMAIN:'',SESSION_SECURE_COOKIE:'false',CACHE_STORE:'array',QUEUE_CONNECTION:'sync',MAIL_MAILER:'array',BROADCAST_CONNECTION:'null',DEMO_URL_TINDAHUB:`${base}/login`});
    // Remove only the explicitly owned fixture file. Never use .env's database.
    if(fs.existsSync(env.DB_DATABASE))fs.unlinkSync(env.DB_DATABASE);fs.writeFileSync(env.DB_DATABASE,'');
    fs.mkdirSync(path.join(runtime,'sessions'),{recursive:true});
    await command('php',['artisan','migrate','--force','--no-interaction']);await command('php',['demo-video/seed.php']);
    const log=fs.openSync(path.join(runtime,'server.log'),'w');
    server=spawn('php',['-S',`127.0.0.1:${port}`,'-t','public','demo-video/router.php'],{cwd:root,env,stdio:['ignore',log,log],windowsHide:true});
    server.on('error',e=>{console.error(e);});
    let ready=false;for(let n=0;n<100;n++){try{const r=await fetch(`${base}/login`);if(r.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}
    if(!ready)throw new Error('The isolated Laravel server did not start. See .runtime/server.log.');
    fs.writeFileSync(path.join(runtime,'server.json'),JSON.stringify({url:base,database:env.DB_DATABASE,rendererRevision:'5104336d21edec84c78c1a35964e7d08b93703bf'},null,2));
    console.log(`Detected local application URL: ${base}`);
    await stage('record-live','tindahub',...(flags.has('--check')?['--check']:[]));
    await command('php',['demo-video/verify-sale.php']);
    if(flags.has('--check')){console.log('Real browser flow and checkout passed.');process.exitCode=0;}
    else {stageFrames('tindahub');await stage('convert','tindahub');}
  }
  if(!flags.has('--check')&&!flags.has('--record-only')) {
    const map=path.join(engine,'public/tindahub.frames.json');
    if(!fs.existsSync(map))throw new Error('Missing lossless capture map. Run npm run video to record the current website.');
    const frames=JSON.parse(fs.readFileSync(map,'utf8'));
    for(const file of frames.files)if(!fs.existsSync(path.join(engine,'public',file)))throw new Error(`Missing capture frame ${file}. Run npm run video to reshoot.`);
    generateMusic(45);
    // Standalone demo is an efficient review copy; the delivered reel renders
    // the full 8/16-sample camera shutter once from the original lossless frames.
    env.DEMO_REVIEW_PREVIEW='1';
    await stage('render','tindahub','--backdrop=tindahub.svg');
    delete env.DEMO_REVIEW_PREVIEW;
    await stage('reel','tindahub','--check');
    await stage('reel','tindahub');
    const rendered=path.join(engine,'out/reel/tindahub.mp4');
    const duration=Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',rendered],{encoding:'utf8'}).trim());
    generateMusic(duration);
    await command('ffmpeg',['-v','error','-y','-i',rendered,'-i',path.join(engine,'public/audio/tindahub.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t',String(duration),'-movflags','+faststart',path.join(here,'output/tindahub-launch.mp4')],here);
    await command(process.execPath,[path.join(here,'verify.mjs')],here);
    console.log(`Final reel: ${path.join(here,'output/tindahub-launch.mp4')}`);
  }
} finally {if(server){server.kill();}}
