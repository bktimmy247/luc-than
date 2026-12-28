// Mux continuous actual 60 Hz browser screenshots and original/authorized native SFX at measured cue starts.
// No BGM, no frame interpolation, no mock combat. The sound layer is an offline mix from measured runtime
// events rather than an OS audio recording, so the review video stays portable.
import {readFileSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';import {spawnSync} from 'node:child_process';
const O=resolve(process.argv[2]),m=JSON.parse(readFileSync(join(O,'meta.json'),'utf8'));
if(!m.candidate||!m.record||m.errors.length||m.hps.length<2||m.frames.length<120)throw Error('native record metadata incomplete');
const cueMap={'toan-ban-thuong-nhan-ultimate':'ultimate.wav','toan-ban-thuong-nhan-ultimate-vfx':'ultimate-vfx.wav','toan-ban-thuong-nhan-ultimate-hit':'ultimate-hit.wav','toan-ban-thuong-nhan-ultimate-count':'count.wav','toan-ban-thuong-nhan-ultimate-coinfall':'coinfall.wav'};
const cues=m.cues.filter(([,k])=>cueMap[k]);
if(cues.length<5||cues.filter(([,c])=>c==='toan-ban-thuong-nhan-ultimate-count').length!==1||cues.filter(([,c])=>c==='toan-ban-thuong-nhan-ultimate-coinfall').length!==1)throw Error('expected real native SFX cues');
const duration=m.frames.length/60,video=join(O,'toan-ban-gold-in-game.mp4'),input=cues.map(([,k])=>join(O,cueMap[k]));
if(input.some(f=>!existsSync(f)))throw Error('missing authorized SFX file');
const delays=cues.map(([t])=>Math.max(0,Math.round(t-m.frames[0].wall)));
const af=cues.map(([_,key,rate],i)=>'['+(i+1)+':a]aresample=48000,atempo='+Math.max(.5,Math.min(2,rate||1))+',adelay='+delays[i]+':all=1,volume='+(/(count|coinfall)$/.test(key)?.72:.64)+'[a'+i+']').join(';')+';'+cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,alimiter=limit=0.90,apad[a]';
const run=(exe,args)=>{const r=spawnSync(exe,args,{encoding:'utf8',maxBuffer:20*1024*1024});if(r.status!==0)throw Error(exe+': '+(r.error||r.stderr));return r};
for(const [scale,crf] of [['540:-2','24'],['540:-2','27'],['480:-2','28']]){
 run('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','60','-i',join(O,'f%04d.jpg'),...input.flatMap(p=>['-i',p]),'-filter_complex',af,'-map','0:v:0','-map','[a]','-vf','scale='+scale+':flags=lanczos','-c:v','libx264','-preset','medium','-crf',crf,'-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart','-t',String(duration),video]);
 if(statSync(video).size<=4.8*1024*1024)break;
}
const probe=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',video]).stdout);
if(statSync(video).size>4.8*1024*1024||!probe.streams.some(x=>x.codec_name==='h264'&&x.avg_frame_rate==='60/1')||!probe.streams.some(x=>x.codec_name==='aac')||Math.abs(+probe.format.duration-duration)>.16)throw Error('unexpected recording encoding');
run('ffmpeg',['-v','error','-i',video,'-f','null','-']);
const audio=run('ffmpeg',['-hide_banner','-i',video,'-af','volumedetect','-vn','-f','null','-']).stderr;
writeFileSync(join(O,'video-report.json'),JSON.stringify({revision:m.revision,source:'Continuous 60 fps actual engine frames, actual native cue timing, original three SFX plus synthesized original nonmusical contact layers (offline mix).',frames:m.frames.length,duration,bytes:statSync(video).size,cues,delays,probe,audioLevels:audio.split('\n').filter(x=>x.includes('_volume'))},null,2));
