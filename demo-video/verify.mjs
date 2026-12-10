import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),out=path.join(here,'output'),file=path.join(out,'tindahub-launch.mp4');
const run=(bin,args)=>{const r=spawnSync(bin,args,{encoding:'utf8',maxBuffer:32*1024*1024});if(r.status!==0)throw new Error(r.stderr||r.error||`${bin} failed`);return r;};
const info=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]).stdout);
const video=info.streams.find(s=>s.codec_type==='video'),audio=info.streams.find(s=>s.codec_type==='audio'),duration=Number(info.format.duration);
const problems=[];
if(!video||video.codec_name!=='h264'||video.width!==1920||video.height!==1080||video.r_frame_rate!=='30/1')problems.push('Expected 1920×1080 H.264 at 30 fps.');
if(duration<30||duration>45)problems.push(`Duration ${duration}s is outside 30–45 seconds.`);
if(!audio||audio.codec_name!=='aac')problems.push('Expected AAC soundtrack.');
if(video?.color_space!=='bt709')problems.push('Missing BT.709 color tag.');
run('ffmpeg',['-v','error','-i',file,'-f','null','-']);
const black=run('ffmpeg',['-hide_banner','-i',file,'-vf','blackdetect=d=0.15:pix_th=0.03:pic_th=0.98','-an','-f','null','-']).stderr;
const blackRuns=[...black.matchAll(/black_start:([\d.]+) black_end:([\d.]+) black_duration:([\d.]+)/g)].map(m=>({start:Number(m[1]),end:Number(m[2]),duration:Number(m[3])}));
if(blackRuns.some(r=>r.start>.2&&r.end<duration-.2))problems.push('Unexpected interior black frames.');
const sound=run('ffmpeg',['-hide_banner','-i',file,'-af','ebur128=peak=true','-vn','-f','null','-']).stderr;
const loudness=[...sound.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1];
const peak=sound.match(/True peak:[\s\S]*?Peak:\s+(-?[\d.]+) dBFS/)?.[1];
run('ffmpeg',['-v','error','-y','-i',file,'-vf','fps=1/3,scale=480:-1,tile=4x4:padding=8:margin=8:color=0x080f21','-frames:v','1',path.join(out,'contact-sheet.png')]);
for(const [name,time] of [['poster',1.35],['overview',4.3],['analytics',9.5],['inventory',15.3],['checkout',27],['receipt',duration-3.4],['closing',duration-.8]]) {
    run('ffmpeg',['-v','error','-y','-ss',String(time),'-i',file,'-frames:v','1',path.join(out,`${name}.png`)]);
}
const report={file,duration,width:video?.width,height:video?.height,fps:video?.r_frame_rate,frames:Number(video?.nb_frames),videoCodec:video?.codec_name,audioCodec:audio?.codec_name,colorSpace:video?.color_space,loudnessLUFS:Number(loudness),truePeakDbfs:Number(peak),decodedWithoutErrors:true,blackRuns,problems,verifiedAt:new Date().toISOString()};
fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));if(problems.length)process.exitCode=1;
