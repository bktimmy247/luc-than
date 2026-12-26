import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,n){if(s==='sharp')return{url:new URL('./shim.mjs',import.meta.url).href,shortCircuit:true};return n(s,c);}});
