import React, {useEffect, useState} from 'react';
import {Img, OffthreadVideo, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
type Frames={fps:number;files:string[];ends:number[]};
const manifests=new Map<string,Promise<Frames|null>>();
// Decode the original CDP PNGs directly. All shutter samples share Chromium's
// image cache, avoiding repeated 4K FFmpeg seeks on Windows. No image is redrawn.
export function FrameVideo(props:{src:string;trimBefore?:number;playbackRate?:number;style?:React.CSSProperties}) {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const name=props.src.split('/').at(-1)!.replace(/\.mp4$/,'');
  const [manifest,setManifest]=useState<Frames|null>();
  const [handle]=useState(()=>delayRender(`Load ${name} lossless frame map`));
  useEffect(()=>{
    let active=true;
    if(!manifests.has(name))manifests.set(name,fetch(staticFile(`${name}.frames.json`)).then(r=>r.ok?r.json():null));
    manifests.get(name)!.then(value=>{
      if(!active)return;
      if(value&&(!value.files.length||value.files.length!==value.ends.length||!(value.fps>0)))throw new Error(`Invalid lossless frame map for ${name}`);
      setManifest(value);continueRender(handle);
    }).catch(error=>{if(active)cancelRender(new Error(`Could not load ${name} capture: ${String(error)}`));});
    return()=>{active=false;continueRender(handle);};
  },[name,handle]);
  if(manifest===undefined)return null;
  if(!manifest)return <OffthreadVideo {...props}/>;
  const source=Math.max(0,((frame/fps)*(props.playbackRate??1)+(props.trimBefore??0)/fps)*manifest.fps);
  let lo=0,hi=manifest.ends.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(source<manifest.ends[mid])hi=mid;else lo=mid+1;}
  return <Img src={staticFile(manifest.files[lo])} style={props.style}/>;
}
