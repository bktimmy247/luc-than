import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const p = join(process.cwd(), 'dist', 'index.html');
let s = readFileSync(p, 'utf8');

const oldTracks = "const BGM_TRACKS=Object.freeze({maincity:'assets/audio/bgm-lac-than-hub.mp3',combat:'assets/audio/bgm-combat.mp3',challenge:'assets/audio/bgm-challenge.mp3'});";
const newTracks = "const BGM_TRACKS=Object.freeze({maincity:'assets/audio/bgm-hub-new.mp3',hero:'assets/audio/bgm-hero-new.mp3',combat:'assets/audio/bgm-combat-new.mp3',challenge:'assets/audio/bgm-challenge-new.mp3'});const BGM_FALLBACKS=Object.freeze({maincity:'assets/audio/bgm-lac-than-hub.mp3',hero:'assets/audio/bgm_sanh.mp3',combat:'assets/audio/bgm-combat.mp3',challenge:'assets/audio/bgm-challenge.mp3'});";
if(!s.includes(oldTracks)) throw new Error('BGM patch: track table not found');
s=s.replace(oldTracks,newTracks);

const oldPlay = "function playBgm(track){\n  const src=BGM_TRACKS[track]||BGM_TRACKS.maincity;\n  if(bgmTrack!==src){ bgmTrack=src; bgmPlayer.src=src; bgmPlayer.currentTime=0; }\n  bgmPlayer.play().then(()=>{ bgmUnlocked=true; }).catch(()=>{});\n}";
const newPlay = "let bgmRequest=0;\nfunction playBgm(track){\n  const key=BGM_TRACKS[track]?track:'maincity';\n  const src=BGM_TRACKS[key];\n  const fallback=BGM_FALLBACKS[key]||BGM_FALLBACKS.maincity;\n  const request=++bgmRequest;\n  window.__HV_BGM_TRACK_KEY=key;\n  const bus=window.HonVietAudio;\n  if(bus?.context?.()&&bus.playMusic){\n    // Every screen uses the device unlocked by the first gesture. Keep the\n    // compatibility player for profile volume and unsupported-browser fallback.\n    bgmPlayer.pause();bgmTrack=src;\n    const options={loop:true,volume:bgmPlayer.volume,category:'bgm',fadeMs:260};\n    return bus.playMusic(src,options).then(async played=>{\n      if(request!==bgmRequest)return false;\n      if(played){bgmUnlocked=true;return true;}\n      // A locked context has retained this screen's request for first unlock.\n      // Do not replace it with a fallback or create a second gated player.\n      if(!bus.isUnlocked()||!fallback||fallback===src)return false;\n      if(bus.musicRequest?.()!==src)return false;\n      const ok=await bus.playMusic(fallback,options);\n      if(request===bgmRequest&&ok){bgmTrack=fallback;bgmUnlocked=true;}\n      return ok;\n    }).catch(()=>false);\n  }\n  if(bgmTrack!==src){bgmTrack=src;bgmPlayer.src=src;bgmPlayer.currentTime=0;}\n  bgmPlayer.onerror=()=>{\n    if(request===bgmRequest&&fallback&&fallback!==src){\n      bgmTrack=fallback;bgmPlayer.src=fallback;bgmPlayer.currentTime=0;\n      bgmPlayer.play().then(()=>{bgmUnlocked=true;}).catch(()=>{});\n    }\n  };\n  return bgmPlayer.play().then(()=>{bgmUnlocked=true;return true;}).catch(()=>false);\n}";
if(!s.includes(oldPlay)) throw new Error('BGM patch: playBgm not found');
s=s.replace(oldPlay,newPlay);

const oldDesired = "function desiredBgm(name){ if(name==='battle')return 'combat'; if(['tower','expedition','campaign','journey'].includes(name))return 'challenge'; return 'maincity'; }";
const newDesired = "function desiredBgm(name){ if(name==='battle')return 'combat'; if(['heroes','heroDetail'].includes(name))return 'hero'; if(['tower','expedition','campaign','journey'].includes(name))return 'challenge'; return 'maincity'; }";
if(!s.includes(oldDesired)) throw new Error('BGM patch: desiredBgm not found');
s=s.replace(oldDesired,newDesired);

s=s.replace('window.__MG_BGM={player:bgmPlayer,tracks:BGM_TRACKS,play:playBgm};','window.__MG_BGM={player:bgmPlayer,tracks:BGM_TRACKS,play:playBgm};window.__HV_BGM_RETRY=()=>playBgm(window.__HV_BGM_TRACK_KEY||desiredBgm(ST.screen));');
if(!s.includes('window.__HV_BGM_RETRY=')) throw new Error('BGM patch: retry hook not installed');
writeFileSync(p,s);
console.log('BGM routing patch applied: hub / hero / combat / challenge');

