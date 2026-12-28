// The source-age QA captured a continuous sequence of actual game browser frames.
// Mux only ORIGINAL native SFX with their measured invocation offsets; no music.
import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';import {spawnSync} from 'node:child_process';
const O=resolve(process.argv[2]),R=resolve(process.argv[3]||'.'),m=JSON.parse(readFileSync(join(O,'meta.json')));
if(m.frames.length<75||m.hps.length<2||m.errors.length)throw Error('Incomplete actual cast');
if(m.frames.some((x,i)=>i>0&&Math.abs(x.wall-m.frames[i-1].wall-100/3)>.1))throw Error('Discontinuous frames');
const keys=['huong-hoa-vo-dau-tang-ultimate-vfx','huong-hoa-vo-dau-tang-ultimate','huong-hoa-vo-dau-tang-ultimate-hit'],c=m.cues.filter(([,c])=>keys.includes(c));
if(keys.some(k=>!c.some(([,v])=>v===k))||c.length>15)throw Error('Unexpected native cues '+JSON.stringify(c));
const delay=c.map(([t])=>Math.max(0,Math.round(t-m.frames[0].wall))),duration=m.frames.length/30;
const audio=delay.map((d,i)=>'['+(i+1)+':a]adelay='+d+':all=1,volume=0.62[a'+i+']').join(';')+';'+delay.map((d,i)=>'[a'+i+']').join('')+'amix=inputs='+delay.length+':normalize=0,alimiter=limit=0.80:level=false,apad[a]';
const clips=c.map(([,v])=>join(R,'assets/audio/sfx/huong-hoa-vo-dau-tang',v.slice('huong-hoa-vo-dau-tang-'.length)+'.wav')),video=join(O,'huong-hoa-v8-native.mp4');
const ff=(exe,args)=>{const q=spawnSync(exe,args,{encoding:'utf8',maxBuffer:20*1024*1024});if(q.status!==0)throw Error(exe+' '+(q.error?.message||q.stderr||q.signal||q.status));return q.stdout;};
for(const [scale,crf] of [['540:-2','23'],['480:-2','26'],['420:-2','27']]){
 ff('ffmpeg',['-y','-hide_banner','-loglevel','error','-framerate','30','-i',join(O,'f%04d.jpg'),...clips.flatMap(s=>['-i',s]),'-filter_complex',audio,'-map','0:v:0','-map','[a]','-vf','scale='+scale+':flags=lanczos','-c:v','libx264','-preset','medium','-crf',crf,'-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart','-t',String(duration),video]);if(statSync(video).size<=4.8*1024*1024)break;
}
ff('ffmpeg',['-v','error','-i',video,'-f','null','-']);
const probe=JSON.parse(ff('ffprobe',['-v','error','-show_format','-show_streams','-of','json',video]));
if(statSync(video).size>4.8*1024*1024||!probe.streams.some(v=>v.codec_name==='h264'&&v.avg_frame_rate==='30/1')||!probe.streams.some(v=>v.codec_name==='aac'))throw Error('Bad encoded video');
const level=spawnSync('ffmpeg',['-hide_banner','-i',video,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8'}).stderr.split('\n').filter(x=>x.includes('_volume'));
const r={revision:m.revision,source:'Actual engine frames, native x1 cadence; original SFX only, aligned to actual measured events.',frames:m.frames.length,duration,delay,bytes:statSync(video).size,audioLevels:level,probe};
writeFileSync(join(O,'video-report.json'),JSON.stringify(r,null,2));console.log('HV_HH_VIDEO:'+JSON.stringify(r));
