// thay cho sharp khi dựng bản thử trên máy này (gọi Pillow)
import {spawn} from 'node:child_process';import {writeFileSync} from 'node:fs';
const N=4,W=[];let rr=0;
function mkw(){const c=spawn('python3',['-u',new URL('./sw.py',import.meta.url).pathname],{stdio:['pipe','pipe','inherit']});const q=[];let ch=[],len=0;c.unref();c.stdin.unref?.();c.stdout.unref?.();
 c.stdout.on('data',d=>{ch.push(d);len+=d.length;for(;;){if(len<8)return;let b=ch.length>1?Buffer.concat(ch):ch[0];ch=[b];const a=b.readUInt32LE(0),o=b.readUInt32LE(4);if(b.length<8+a+o)return;const j=JSON.parse(b.subarray(8,8+a)),out=Buffer.from(b.subarray(8+a,8+a+o));b=b.subarray(8+a+o);ch=b.length?[b]:[];len=b.length;const p=q.shift();if(!q.length){c.stdout.unref?.();}j.err?p[1](new Error('shim '+j.err)):p[0]([j.info,out]);}});
 return {c,q};}
function call(m,bufs){if(W.length<N)W.push(mkw());const w=W[rr++%W.length];return new Promise((ok,no)=>{w.q.push([ok,no]);w.c.stdout.ref?.();const j=Buffer.from(JSON.stringify(m)),h=Buffer.alloc(8);h.writeUInt32LE(j.length,0);h.writeUInt32LE(bufs.length,4);w.c.stdin.write(h);w.c.stdin.write(j);for(const b of bufs){const l=Buffer.alloc(4);l.writeUInt32LE(b.length);w.c.stdin.write(l);w.c.stdin.write(b);}});}
const srcOf=(x,o,bufs)=>{if(x&&typeof x==='object'&&!ArrayBuffer.isView(x)){return {create:x.create};}if(typeof x==='string')return {path:x};bufs.push(Buffer.from(x.buffer?x.buffer:x,x.byteOffset||0,x.byteLength));return {buf:bufs.length-1,raw:o?.raw};};
class S{constructor(x,o){this.x=x;this.o=o;this.ops=[];}
 clone(){const s=new S(this.x,this.o);s.ops=[...this.ops];return s;}
 async run(d){const bufs=[],src=srcOf(this.x,this.o,bufs),ops=this.ops.map(([k,a])=>k==='composite'?[k,[a[0].map(c=>({src:srcOf(c.input,c,bufs),left:c.left,top:c.top}))]]:[k,a]);return call({src,ops,do:d},bufs);}
 async metadata(){return (await new S(this.x,this.o).run('meta'))[0];}
 async toBuffer(o){const [info,data]=await this.run('out');return o?.resolveWithObject?{data,info}:data;}
 async toFile(p){const e=p.split('.').pop();if(!this.ops.some(([k])=>['png','webp','jpeg','raw'].includes(k)))this.ops.push([e==='jpg'?'jpeg':e,[]]);const [info,data]=await this.run('out');writeFileSync(p,data);return info;}}
for(const k of ['extract','resize','ensureAlpha','removeAlpha','flatten','extend','trim','composite','png','webp','raw','jpeg'])S.prototype[k]=function(...a){this.ops.push([k,a]);return this;};
const sharp=(x,o)=>new S(x??o,o);sharp.cache=()=>{};sharp.concurrency=()=>{};export default sharp;
