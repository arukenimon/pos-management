import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const engine=path.join(here,'programatic-demo');
const patch=(file,edit)=>{const p=path.join(engine,file);const before=fs.readFileSync(p,'utf8');const after=edit(before);if(before!==after)fs.writeFileSync(p,after);};

// Native WebCodecs stalls on this Windows GPU. CDP PNGs avoid repeated 4K
// decoder seeks, retaining the exact camera and multi-sample shutter.
fs.copyFileSync(path.join(here,'FrameVideo.tsx'),path.join(engine,'src/FrameVideo.tsx'));
patch('src/DemoClip.tsx',s=>s.replace('import { Video } from "@remotion/media";','import { FrameVideo as Video } from "./FrameVideo";').replace('import { OffthreadVideo as Video } from "remotion";','import { FrameVideo as Video } from "./FrameVideo";')
    .replace(/objectFit="(fill|cover)"\s+style=\{\{ width: "100%", height: "100%" \}\}/g,(_,fit)=>`style={{ width: "100%", height: "100%", objectFit: "${fit}" }}`));
// An optional silent review demo avoids rendering the same shutter twice.
// The final reel continues to use the full camera shutter by default.
patch('scripts/render.ts',s=>s.includes('DEMO_REVIEW_PREVIEW')?s:s.replace('    name,\n    speed,','    name,\n    speed,\n    ...(process.env.DEMO_REVIEW_PREVIEW === "1" ? { motionBlur: false } : {}),'));
patch('scripts/lib/brand-assets.ts',s=>s.replace('path.relative(root, src));','path.relative(root, src).replaceAll("\\\\", "/"));'));
patch('scripts/lib/session.ts',s=>s.replace('path.join(SESSIONS, `${sessionKey(url)}.json`);','path.join(SESSIONS, `${sessionKey(url)}.json`).replaceAll("\\\\", "/");'));
// FFmpeg filter strings treat a Windows drive colon as an option separator.
// Meter dumps use a plain basename in their own working directory instead.
patch('scripts/analyze.ts',s=>s.includes('metadata=print:file=${path.basename(dump)}')?s:s.replace('metadata=print:file=${dump}','metadata=print:file=${path.basename(dump)}').replace('    { maxBuffer: 64 * 1024 * 1024 },','    { maxBuffer: 64 * 1024 * 1024, cwd: WORK },'));
// The upstream registry test enumerates its one original brand explicitly.
patch('src/lib/brand.test.ts',s=>s.replace('unknown brand "acme". Known: agenta\'','unknown brand "acme". Known: agenta, tindahub\''));

// Invoke JS entry points with Node, avoiding POSIX-only .bin shims on Windows.
for(const file of ['scripts/lib/remotion.ts','scripts/lib/ffmpeg.ts','scripts/lib/chunks.ts','scripts/lib/reel-cut.ts','scripts/convert.ts']) {
    patch(file,s=>s.replaceAll('path.join(ROOT, "node_modules", ".bin", "remotion")','path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js")')
        .replace(/execFileSync\(\s*REMOTION_BIN,\s*\[/g,'execFileSync(process.execPath, [REMOTION_BIN,')
        .replace('execFileSync(REMOTION_BIN, renderArgs(id, out, props, opts),','execFileSync(process.execPath, [REMOTION_BIN, ...renderArgs(id, out, props, opts)],'));
}
for(const [file,base] of [['scripts/lib/screencast.ts','opts.root'],['scripts/lib/footage.ts','ROOT']]) {
    patch(file,s=>s.replace(new RegExp('execFileSync\\(\\s*path\\.join\\('+base.replace('.','\\.')+', "node_modules", "\\.bin", "remotion"\\),\\s*\\['),`execFileSync(process.execPath, [path.join(${base}, "node_modules", "@remotion", "cli", "remotion-cli.js"),`));
}
patch('scripts/clip.ts',s=>s.replace('path.join(ROOT, "node_modules", ".bin", "tsx")','path.join(ROOT, "node_modules", "tsx", "dist", "cli.mjs")').replace('execFileSync(TSX, [','execFileSync(process.execPath, [TSX, '));
// ffconcat treats backslashes as escapes. Use forward slashes in list files.
for(const file of ['scripts/lib/chunks.ts','scripts/lib/reel-cut.ts']) {
    patch(file,s=>s.replaceAll("`file '${f}'`","`file '${f.replaceAll('\\\\', '/').replaceAll(\"'\", \"'\\\\''\")}'`"));
}

for(const [src,dst] of [['flow.ts','flows/tindahub.ts'],['reel.ts','reels/tindahub.ts']]) {
    fs.mkdirSync(path.dirname(path.join(engine,dst)),{recursive:true});fs.copyFileSync(path.join(here,src),path.join(engine,dst));
}
patch('src/lib/brand.ts',s=>s.includes('import tindahub from')?s:s.replace('import agenta from','import tindahub from "../../brands/tindahub/brand.json";\nimport agenta from').replace('agenta: agenta as BrandPack,','agenta: agenta as BrandPack,\n  tindahub: tindahub as BrandPack,'));
const brandDir=path.join(engine,'brands/tindahub');fs.mkdirSync(path.join(brandDir,'logos'),{recursive:true});
const ground={ground:'navy',ink:'white',muted:'muted',logo:'dark',chip:{fill:'violet',label:'white',rim:'muted'},highlight:{fill:'violet',ink:'white'}};
const brand={id:'tindahub',source:'POS docs/skills/pos-ui-design/SKILL.md and public/favicon.svg',wordmark:'TindaHub',colors:{navy:'#080f21',white:'#ffffff',muted:'#afb4d1',violet:'#9128db',cyan:'#00bce8'},grounds:{light:ground,plain:ground,plate:ground},windowGround:'navy',faces:{heading:{family:'Inter',file:null,weight:500,cap:0.7275},body:{family:'Inter',file:null,weight:400,cap:0.7275}},fontDir:'public/fonts',fontSetup:'The open-source Inter font is vendored by programatic-demo.',logos:Object.fromEntries(['light','dark','accent'].map(t=>[t,{full:'logos/lockup.svg',mark:'logos/mark.svg'}]))};
fs.writeFileSync(path.join(brandDir,'brand.json'),JSON.stringify(brand,null,2));
const mark=fs.readFileSync(path.join(here,'../public/favicon.svg'),'utf8');fs.writeFileSync(path.join(brandDir,'logos/mark.svg'),mark);
fs.writeFileSync(path.join(brandDir,'logos/lockup.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="650" height="130" viewBox="0 0 650 130"><svg width="130" height="130" viewBox="0 0 64 64">${mark.replace(/<svg[^>]*>|<\/svg>/g,'')}</svg><text x="164" y="91" fill="white" font-family="Arial,sans-serif" font-size="82" font-weight="600" letter-spacing="-3">TindaHub</text></svg>`);
const back=`<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440"><defs><radialGradient id="v"><stop stop-color="#9128db" stop-opacity=".3"/><stop offset="1" stop-color="#080f21" stop-opacity="0"/></radialGradient><radialGradient id="c"><stop stop-color="#00bce8" stop-opacity=".18"/><stop offset="1" stop-color="#080f21" stop-opacity="0"/></radialGradient><filter id="grain"><feTurbulence baseFrequency=".85" numOctaves="3" seed="5" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></defs><rect width="2560" height="1440" fill="#080f21"/><ellipse cx="200" cy="100" rx="1400" ry="1100" fill="url(#v)"/><ellipse cx="2350" cy="1300" rx="1200" ry="900" fill="url(#c)"/><path d="M-100 1370L1350-80M2500 1540L3150 400" stroke="#b185f2" stroke-opacity=".09" stroke-width="2"/><rect width="2560" height="1440" filter="url(#grain)" opacity=".025"/></svg>`;
fs.writeFileSync(path.join(engine,'public/backdrops/tindahub.svg'),back);
const envFile=path.join(engine,'.env.example');const env=fs.readFileSync(envFile,'utf8');if(!env.includes('DEMO_URL_TINDAHUB'))fs.appendFileSync(envFile,'\n# Isolated TindaHub video server; run.mjs discovers and supplies the URL.\nDEMO_URL_TINDAHUB=\n');
const ignore=path.join(engine,'.gitignore');if(!fs.readFileSync(ignore,'utf8').includes('# TindaHub capture artifacts'))fs.appendFileSync(ignore,'\n# TindaHub capture artifacts\npublic/frames/\npublic/*.frames.json\npublic/soundtrack.wav\npublic/audio/tindahub.wav\n');
console.log('Configured TindaHub flow, reel, brand pack, background and Windows CLI adapters.');
