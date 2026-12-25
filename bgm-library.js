// Free BGM + SFX for shooting. Included tracks: original synth, commercial,
// no credit (see BGM-LIBRARY.md + audio-manifest.json). External CC0 sources
// are catalogue-only until a track is verified + added to the manifest.
import {AUDIO_CATALOGUE,AUDIO_CATEGORIES} from './audio-catalogue.js';
export {AUDIO_CATALOGUE,AUDIO_CATEGORIES};
export const BGM_TRACKS=AUDIO_CATALOGUE;
// Search by category, mood, tag or use-case, e.g. searchAudio('boss'), searchAudio('footstep'), byCategory('battle')
export function searchAudio(q=''){q=String(q).toLowerCase();return AUDIO_CATALOGUE.filter(t=>JSON.stringify(t).toLowerCase().includes(q));}
export function byCategory(cat){return AUDIO_CATALOGUE.filter(t=>t.category===cat);}
export function byKind(kind){return AUDIO_CATALOGUE.filter(t=>t.kind===kind);}
export function pickAudio(q){const r=searchAudio(q);return r.length?r[Math.floor(Math.random()*r.length)]:null;}
export function createBGM(base=''){
 let ctx=null,master=null,bgmGain=null,sfxGain=null,current=null,currentId=null;
 function ensure(){
  if(ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return false;
  ctx=new AC(); master=ctx.createGain(); master.gain.value=0.9; master.connect(ctx.destination);
  bgmGain=ctx.createGain(); bgmGain.gain.value=0.25; bgmGain.connect(master);
  sfxGain=ctx.createGain(); sfxGain.gain.value=0.9; sfxGain.connect(master);
  return true;
 }
 async function load(id){
  const tr=BGM_TRACKS.find(x=>x.id===id); if(!tr)throw new Error('unknown track '+id);
  const res=await fetch(base+tr.file); if(!res.ok)throw new Error('audio fetch '+res.status+' '+tr.file);
  return {tr,buf:await ctx.decodeAudioData(await res.arrayBuffer())};
 }
 async function playBGM(id,{volume=0.25,fade=1.2}={}){
  if(!ensure())return 'no-audio'; await ctx.resume();
  const {tr,buf}=await load(id); stopBGM(fade);
  const src=ctx.createBufferSource(); src.buffer=buf; src.loop=!!tr.loop; src.connect(bgmGain);
  bgmGain.gain.cancelScheduledValues(ctx.currentTime);
  bgmGain.gain.setValueAtTime(0.0001,ctx.currentTime);
  bgmGain.gain.exponentialRampToValueAtTime(Math.max(volume,0.0002),ctx.currentTime+fade);
  src.start(); current=src; currentId=id; return id;
 }
 function stopBGM(fade=0.8){
  if(!ctx||!current)return;
  const src=current; current=null; currentId=null;
  bgmGain.gain.cancelScheduledValues(ctx.currentTime);
  bgmGain.gain.setTargetAtTime(0.0001,ctx.currentTime,Math.max(fade/3,0.05));
  setTimeout(()=>{try{src.stop()}catch(e){}},fade*1000+100);
 }
 // Duck BGM under narration/dialogue, restore after.
 function duck(on=true,level=0.08,restore=0.25){
  if(!ctx)return; bgmGain.gain.setTargetAtTime(on?level:restore,ctx.currentTime,0.15);
 }
 async function playSFX(id,{volume=0.9,rate=1}={}){
  if(!ensure())return 'no-audio'; await ctx.resume();
  const {buf}=await load(id);
  const src=ctx.createBufferSource(); src.buffer=buf; src.playbackRate.value=rate;
  const g=ctx.createGain(); g.gain.value=volume; src.connect(g); g.connect(sfxGain); src.start();
  return id;
 }
 return {tracks:BGM_TRACKS,categories:AUDIO_CATEGORIES,searchAudio,byCategory,byKind,pickAudio,playBGM,stopBGM,duck,playSFX,
  get current(){return currentId},get ctx(){return ctx},get destination(){return master}};
}
