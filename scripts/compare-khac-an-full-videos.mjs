// Actual continuous old and new recordings only. No synthetic frames, no speed changes, no invented SFX.
// Align the actual recorded native release nearest frame; keep a matched continuous time window.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';import {spawnSync} from 'node:child_process';
const [oldPath,newPath,out]=process.argv.slice(2).map(p=>resolve(p));
const raw=p=>JSON.parse(readFileSync(join(p,'meta.json'),'utf8'));
const [A,B]=[raw(oldPath),raw(newPath)];assert.equal(A.candidate,false);assert.equal(B.candidate,true);
for(const m of [A,B]){assert.equal(m.record,true);assert.equal(m.speed,1);assert.equal(m.side,'player');assert.ok(m.frames.length>=120);assert.deepEqual(m.errors,[]);assert.deepEqual(m.failRequests,[]);}
assert.equal(A.count,B.count);assert.equal(A.size,B.size);
assert.deepEqual(A.initial,B.initial);assert.deepEqual(A.final,B.final);assert.deepEqual(A.hps.map(p=>p.hp),B.hps.map(p=>p.hp));
const r=m=>m.proof.find(x=>x.marker==='release')?.at;
const hits=m=>m.proof.filter(x=>x.marker==='stage-hit').map(x=>x.at-r(m));
assert.equal(hits(A).length,A.count);assert.equal(hits(B).length,B.count);
for(let i=0;i<A.count;i++)assert.ok(Math.abs(hits(A)[i]-hits(B)[i])<=34,'actual contact times differ');
const k=m=>{assert.ok(Number.isFinite(r(m)));let i=m.frames.reduce((best,f,i)=>Math.abs(f.wall-r(m))<Math.abs(m.frames[best].wall-r(m))?i:best,0);assert.ok(Math.abs(m.frames[i].wall-r(m))<=1000/60);return i;};
const a=k(A),b=k(B),lead=Math.min(a,b),trimA=a-lead,trimB=b-lead,n=Math.min(A.frames.length-trimA,B.frames.length-trimB);
assert.ok(lead>30&&n-lead>90,'not enough continuous actual lead and release/post hit footage');
const inputs=[oldPath,newPath].map(p=>join(p,'khac-an-full-in-game.mp4'));assert.ok(inputs.every(existsSync));
const duration=n/60,font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';assert.ok(existsSync(font));
const v=(i,start,label)=>`[${i}:v]trim=start_frame=${start}:end_frame=${start+n},settb=1/60,setpts=N,scale=480:1038:flags=lanczos,setsar=1,pad=480:1090:0:52:color=0x201714,drawtext=fontfile=${font}:text='${label}':fontsize=27:fontcolor=0xffd790:x=(w-tw)/2:y=12[v${i}]`;
const filter=v(0,trimA,'BẢN CŨ')+';'+v(1,trimB,'BẢN MỚI')+';[v0][v1]hstack=inputs=2[v];[1:a]atrim=start='+trimB/60+':duration='+duration+',asetpts=PTS-STARTPTS[a]';
const run=(exe,args)=>{let p=spawnSync(exe,args,{encoding:'utf8',maxBuffer:20*1024*1024});if(p.status!==0)throw Error(exe+': '+(p.error||p.stderr));return p.stdout;};
run('ffmpeg',['-y','-v','error','-i',inputs[0],'-i',inputs[1],'-filter_complex',filter,'-map','[v]','-map','[a]','-r','60','-fps_mode','cfr','-c:v','libx264','-preset','medium','-crf','24','-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart','-t',String(duration),out]);
run('ffmpeg',['-v','error','-i',out,'-f','null','-']);
const probe=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',out]));
const stream=probe.streams.find(s=>s.codec_type==='video');assert.ok(stream.codec_name==='h264'&&stream.avg_frame_rate==='60/1');assert.equal(+stream.nb_frames,n);assert.ok(probe.streams.some(s=>s.codec_name==='aac'));
writeFileSync(out.replace(/\.mp4$/,'.json'),JSON.stringify({source:'Two native continuous captures. Release-aligned real frames, candidate original SFX (same cue schedule); no interpolation, no game edit.',base:A.revision,candidate:B.revision,trimA,trimB,releaseFrame:lead,contactsOld:hits(A),contactsNew:hits(B),frames:n,duration,bytes:statSync(out).size,probe},null,2));
