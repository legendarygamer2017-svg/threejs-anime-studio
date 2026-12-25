// Free BGM + SFX for shooting. Included tracks: original synth, commercial,
// no credit (see BGM-LIBRARY.md + audio-manifest.json). External CC0 sources
// are catalogue-only until a track is verified + added to the manifest.
export const BGM_TRACKS=[
 {id:'epic-battle',kind:'bgm',file:'assets/audio/bgm-epic-battle-loop.ogg',loop:true,mood:'fight boss payoff'},
 {id:'emotional-piano',kind:'bgm',file:'assets/audio/bgm-emotional-piano-loop.ogg',loop:true,mood:'betrayal wake romance sad'},
 {id:'dungeon-ambient',kind:'bgm',file:'assets/audio/bgm-dungeon-ambient-loop.ogg',loop:true,mood:'dungeon cave night'},
 {id:'city-calm',kind:'bgm',file:'assets/audio/bgm-city-calm-loop.ogg',loop:true,mood:'city academy daily'},
 {id:'suspense',kind:'bgm',file:'assets/audio/bgm-suspense-loop.ogg',loop:true,mood:'cliffhanger danger'},
 {id:'victory-sting',kind:'bgm',file:'assets/audio/bgm-victory-sting.ogg',loop:false,mood:'win rank-up end-card'},
 {id:'whoosh',kind:'sfx',file:'assets/audio/sfx-whoosh.ogg',mood:'dodge transition'},
 {id:'sword-slash',kind:'sfx',file:'assets/audio/sfx-sword-slash.ogg',mood:'blade fan attack'},
 {id:'impact',kind:'sfx',file:'assets/audio/sfx-impact.ogg',mood:'hit landing'},
 {id:'punch',kind:'sfx',file:'assets/audio/sfx-punch.ogg',mood:'close hit'},
 {id:'explosion',kind:'sfx',file:'assets/audio/sfx-explosion.ogg',mood:'spell blast boss'},
 {id:'thunder',kind:'sfx',file:'assets/audio/sfx-thunder.ogg',mood:'storm power'},
 {id:'magic-sparkle',kind:'sfx',file:'assets/audio/sfx-magic-sparkle.ogg',mood:'system summon heal'},
 {id:'portal',kind:'sfx',file:'assets/audio/sfx-portal.ogg',mood:'gate teleport'},
 {id:'system-ding',kind:'sfx',file:'assets/audio/sfx-system-ding.ogg',mood:'SYSTEM quest'},
 {id:'ui-click',kind:'sfx',file:'assets/audio/sfx-ui-click.ogg',mood:'ui menu'},
];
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
 return {tracks:BGM_TRACKS,playBGM,stopBGM,duck,playSFX,
  get current(){return currentId},get ctx(){return ctx},get destination(){return master}};
}
