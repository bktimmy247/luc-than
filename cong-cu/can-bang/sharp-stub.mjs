// image library stand-in: the simulator never looks at pixels
import {writeFileSync} from 'node:fs';
const b=Buffer.alloc(16);
const mk=()=>new Proxy(function(){}, {get(t,k){
 if(k==='then')return undefined;
 if(k==='metadata')return async()=>({width:4096,height:4096,channels:4,format:'png',hasAlpha:true});
 if(k==='toBuffer')return async(o)=>o?.resolveWithObject?{data:b,info:{width:1,height:1,channels:4}}:b;
 if(k==='toFile')return async(p)=>{writeFileSync(p,b);return{width:1,height:1,size:16};};
 if(k==='stats')return async()=>({channels:[]});
 return()=>mk();},apply(){return mk();}});
const f=mk();export default f;
