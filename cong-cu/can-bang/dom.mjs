// Minimal headless DOM so the game's own battle.html / index.html scripts run in Node with no pixels.
import vm from 'node:vm';
import {performance as perf} from 'node:perf_hooks';
import {openSync,readSync,closeSync,existsSync} from 'node:fs';
const ASSETS=process.env.SIM_ASSETS||(process.env.SIM_REPO?process.env.SIM_REPO.replace(/\/*$/,'/'):'./');const dims=new Map();
// real pixel size of a game image, read from the file header only
function sizeOf(src){const rel=String(src).replace(/^https?:\/\/[^/]+\//,'').split(/[?#]/)[0];if(dims.has(rel))return dims.get(rel);let r=[2048,2048];
  const f=[ASSETS+'dist/'+rel,ASSETS+rel].find(x=>existsSync(x));if(f){const b=Buffer.alloc(65536),fd=openSync(f,'r');readSync(fd,b,0,65536,0);closeSync(fd);
    if(b.toString('latin1',8,12)==='WEBP'){const t=b.toString('latin1',12,16);if(t==='VP8X')r=[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];else if(t==='VP8L'){const v=b.readUInt32LE(21);r=[(v&0x3fff)+1,((v>>>14)&0x3fff)+1];}else r=[b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];}
    else if(b[0]===0x89)r=[b.readUInt32BE(16),b.readUInt32BE(20)];}
  dims.set(rel,r);return r;}
const noop=()=>{};
export function makeContext({url='https://sim.local/battle.html',config=null,now=()=>perf.now(),quiet=true}={}){
  const grad={addColorStop:noop};
  const ctx2d=()=>new Proxy({canvas:null},{get(t,k){
    if(k in t)return t[k];
    if(k==='measureText')return()=>({width:10,actualBoundingBoxAscent:8,actualBoundingBoxDescent:2});
    if(k==='getImageData'||k==='createImageData')return(a,b,c,d)=>{const w=Math.abs((k==='getImageData'?c:a)|0)||1,h=Math.abs((k==='getImageData'?d:b)|0)||1;return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)};};
    if(/^create(Linear|Radial|Conic)Gradient$|^createPattern$/.test(String(k)))return()=>grad;
    if(k==='getTransform')return()=>({a:1,b:0,c:0,d:1,e:0,f:0});
    if(k==='isPointInPath')return()=>false;
    return noop;},set(t,k,v){t[k]=v;return true;}});
  const byId=new Map();
  class ClassList{constructor(){this.s=new Set();}add(...a){a.forEach(x=>this.s.add(x));}remove(...a){a.forEach(x=>this.s.delete(x));}toggle(x,f){const on=f===undefined?!this.s.has(x):!!f;on?this.s.add(x):this.s.delete(x);return on;}contains(x){return this.s.has(x);}replace(a,b){this.s.delete(a);this.s.add(b);}get length(){return this.s.size;}[Symbol.iterator](){return this.s[Symbol.iterator]();}}
  const style=()=>new Proxy({setProperty:noop,removeProperty:noop,getPropertyValue:()=>''},{get:(t,k)=>k in t?t[k]:'',set:(t,k,v)=>{t[k]=v;return true;}});
  class Node{}
  class Element extends Node{
    constructor(tag='div'){super();this.tagName=String(tag).toUpperCase();this.nodeName=this.tagName;this.nodeType=1;this.children=[];this.childNodes=this.children;this.dataset={};this.style=style();this.classList=new ClassList();this.attrs={};this.hidden=false;this.textContent='';this.innerHTML='';this.value='';this.id='';this.className='';this.clientWidth=1280;this.clientHeight=720;this.offsetWidth=1280;this.offsetHeight=720;this.scrollTop=0;this.scrollHeight=0;this.parentNode=null;this.width=1280;this.height=720;this.isConnected=true;}
    getContext(){return this._c||(this._c=ctx2d());}
    append(...a){a.forEach(x=>this.appendChild(x));}prepend(...a){a.reverse().forEach(x=>{if(x&&typeof x==='object')x.parentNode=this;this.children.unshift(x);if(this.children.length>40)this.children.length=40;});}
    appendChild(x){if(x&&typeof x==='object')x.parentNode=this;this.children.push(x);if(this.children.length>200)this.children.splice(0,100);return x;}
    insertBefore(x){return this.appendChild(x);}removeChild(x){const i=this.children.indexOf(x);if(i>=0)this.children.splice(i,1);return x;}
    remove(){this.parentNode?.removeChild?.(this);this.parentNode=null;}replaceChildren(...a){this.children.length=0;this.append(...a);}replaceWith(){}
    get lastElementChild(){return this.children.at(-1)||null;}get firstElementChild(){return this.children[0]||null;}get firstChild(){return this.children[0]||null;}get lastChild(){return this.children.at(-1)||null;}
    get parentElement(){return this.parentNode;}
    setAttribute(k,v){this.attrs[k]=String(v);if(k==='id'){this.id=v;byId.set(v,this);}}getAttribute(k){return this.attrs[k]??null;}removeAttribute(k){delete this.attrs[k];}hasAttribute(k){return k in this.attrs;}toggleAttribute(){}
    addEventListener(){}removeEventListener(){}dispatchEvent(){return true;}
    querySelector(){return new Element();}querySelectorAll(){return[];}closest(){return null;}matches(){return false;}contains(){return false;}
    getBoundingClientRect(){return{x:0,y:0,left:0,top:0,right:1280,bottom:720,width:1280,height:720};}getClientRects(){return[];}
    focus(){}blur(){}click(){}play(){return Promise.resolve();}pause(){}load(){}animate(){return{finished:Promise.resolve(),cancel:noop,play:noop,pause:noop,addEventListener:noop};}getAnimations(){return[];}
    cloneNode(){return new Element(this.tagName);}insertAdjacentHTML(){}insertAdjacentElement(){}scrollIntoView(){}scrollTo(){}setPointerCapture(){}showModal(){}close(){}toDataURL(){return'data:,';}toBlob(f){f(null);}canPlayType(){return'';}attachShadow(){return new Element();}
    get content(){return this._t||(this._t=new Element());}get options(){return[];}get files(){return[];}
  }
  class HTMLImage extends Element{constructor(){super('img');this.complete=true;this.naturalWidth=2048;this.naturalHeight=2048;this.onload=null;}decode(){return Promise.resolve();}
    set src(v){this._s=v;[this.naturalWidth,this.naturalHeight]=sizeOf(v);const f=()=>{this.onload?.({target:this});for(const g of this._l||[])g({target:this});};(HTMLImage.later||(()=>{}))(f);}addEventListener(t,g){if(t==='load')(this._l=this._l||[]).push(g);}get src(){return this._s||'';}}
  class Audio extends Element{constructor(){super('audio');this.paused=true;this.volume=1;this.currentTime=0;this.duration=1;}}
  const u=new URL(url),store=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size;}};};
  const document=new Element('document');
  Object.assign(document,{nodeType:9,readyState:'loading',visibilityState:'visible',hidden:false,cookie:'',title:'',fonts:{ready:Promise.resolve(),load:()=>Promise.resolve([]),add:noop,check:()=>true},activeElement:null,
    getElementById:id=>{if(!byId.has(id)){const e=new Element(id==='battleCanvas'||/canvas/i.test(id)?'canvas':'div');e.id=id;byId.set(id,e);}return byId.get(id);},
    createElement:t=>/^img$/i.test(t)?new HTMLImage():/^(audio|video)$/i.test(t)?new Audio():new Element(t),createElementNS:(n,t)=>new Element(t),createTextNode:t=>({nodeType:3,textContent:t}),createDocumentFragment:()=>new Element('fragment'),createComment:()=>({}),createRange:()=>({selectNodeContents:noop,createContextualFragment:()=>new Element()}),
    getElementsByTagName:()=>[],getElementsByClassName:()=>[],hasFocus:()=>true,elementFromPoint:()=>null});
  document.body=new Element('body');document.head=new Element('head');document.documentElement=new Element('html');document.scrollingElement=document.documentElement;document.defaultView=null;
  const listeners={};
  const w={document,Node,Element,HTMLElement:Element,HTMLCanvasElement:Element,HTMLImageElement:HTMLImage,HTMLMediaElement:Audio,HTMLAudioElement:Audio,HTMLButtonElement:class extends Element{},HTMLInputElement:class extends Element{},HTMLIFrameElement:class extends Element{},CanvasRenderingContext2D:class{},Image:HTMLImage,Audio,
    location:{href:u.href,origin:u.origin,protocol:u.protocol,host:u.host,hostname:u.hostname,pathname:u.pathname,search:u.search,hash:'',assign:noop,replace:noop,reload:noop},
    navigator:{userAgent:'sim',platform:'sim',language:'vi',languages:['vi'],maxTouchPoints:0,hardwareConcurrency:4,onLine:true,mediaDevices:{},serviceWorker:undefined,vibrate:noop},
    localStorage:store(),sessionStorage:store(),history:{pushState:noop,replaceState:noop,back:noop,state:null,length:1},screen:{width:1280,height:720,orientation:{type:'landscape-primary',addEventListener:noop}},
    innerWidth:1280,innerHeight:720,devicePixelRatio:1,scrollX:0,scrollY:0,name:'',
    performance:{now,mark:noop,measure:noop,getEntriesByType:()=>[],getEntriesByName:()=>[],timeOrigin:0,clearMarks:noop,clearMeasures:noop},
    requestAnimationFrame:()=>0,cancelAnimationFrame:noop,requestIdleCallback:()=>0,cancelIdleCallback:noop,
    setTimeout,clearTimeout,setInterval:()=>0,clearInterval:noop,setImmediate,queueMicrotask,structuredClone,
    matchMedia:q=>({matches:false,media:q,addEventListener:noop,removeEventListener:noop,addListener:noop,removeListener:noop}),
    getComputedStyle:()=>style(),addEventListener:(t,f)=>{(listeners[t]=listeners[t]||[]).push(f);},removeEventListener:noop,dispatchEvent:()=>true,postMessage:noop,scrollTo:noop,alert:noop,confirm:()=>true,open:()=>null,focus:noop,blur:noop,
    fetch:()=>new Promise(noop),Request:class{},Response,Headers,URL:Object.assign(function(...a){return new URL(...a);},{createObjectURL:()=>'blob:x',revokeObjectURL:noop}),URLSearchParams,AbortController,AbortSignal,Blob,TextEncoder,TextDecoder,atob,btoa,crypto:globalThis.crypto,
    Event:class{constructor(t,o){this.type=t;Object.assign(this,o);}preventDefault(){}},CustomEvent:class{constructor(t,o){this.type=t;this.detail=o?.detail;}},DOMException,
    MutationObserver:class{observe(){}disconnect(){}takeRecords(){return[];}},ResizeObserver:class{observe(){}disconnect(){}unobserve(){}},IntersectionObserver:class{observe(){}disconnect(){}unobserve(){}},PerformanceObserver:class{observe(){}disconnect(){}},
    CSS:{supports:()=>false,escape:s=>s},Path2D:class{constructor(){return new Proxy(this,{get:()=>noop});}},OffscreenCanvas:Element,FileReader:class{},XMLHttpRequest:class{open(){}send(){}setRequestHeader(){}},WebSocket:class{},BroadcastChannel:class{postMessage(){}close(){}addEventListener(){}},
    console:quiet?{log:noop,info:noop,warn:noop,debug:noop,error:noop,table:noop,group:noop,groupEnd:noop}:console};
  w.URL=class extends URL{};w.URL.createObjectURL=()=>'blob:x';w.URL.revokeObjectURL=noop;
  w.window=w;w.self=w;w.globalThis=w;w.top=w;w.frames=w;w.parent=w;document.defaultView=w;
  if(config){w.frameElement={dataset:{config:JSON.stringify(config)},addEventListener:noop,classList:new ClassList(),style:style()};}
  const context=vm.createContext(w);
  return{context,window:w,document,listeners,byId,HTMLImage};
}
export function inlineScripts(html){
  const out=[];const re=/<script\b([^>]*)>([\s\S]*?)<\/script>/g;let m;
  while((m=re.exec(html))){if(/\bsrc=/.test(m[1])||/type="(application\/json|module|text\/)/.test(m[1]))continue;out.push({id:/id="([^"]+)"/.exec(m[1])?.[1]||null,code:m[2]});}
  return out;
}
