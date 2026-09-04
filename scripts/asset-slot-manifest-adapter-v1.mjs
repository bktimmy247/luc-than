import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const manifest=JSON.parse(readFileSync(join(root,'content','asset-slot-manifest-v1.json'),'utf8'));
const payload=JSON.stringify(manifest).replace(/</g,'\\u003c');
const runtime=`<script id="hv-asset-slot-manifest-v1">
(()=>{
  if(window.HonVietAssetSlotManifestV1)return;
  const manifest=Object.freeze(${payload}),kinds=new Set(manifest.kinds),clone=value=>JSON.parse(JSON.stringify(value));
  const validate=source=>{const issues=[];if(source?.schema!=='hon-viet-asset-slot-manifest/v1')issues.push('invalid-schema');for(const [id,slot] of Object.entries(source?.slots||{})){if(!id.includes('.'))issues.push('invalid-slot:'+id);if(!kinds.has(slot?.kind))issues.push('invalid-kind:'+id);if(!slot?.fallback)issues.push('missing-fallback:'+id);if(slot?.status==='approved'&&!slot.source)issues.push('approved-without-source:'+id);}return {valid:issues.length===0,issues};};
  const resolve=(id)=>{const slot=manifest.slots?.[id];if(!slot)return {slotId:id,source:'missing',approved:false,url:null};const approved=slot.status==='approved'&&Boolean(slot.source);return {slotId:id,kind:slot.kind,status:slot.status,approved,source:approved?'asset':'fallback',url:approved?slot.source:slot.fallback,logicalSize:slot.logicalSize||null,pivot:slot.pivot||null};};
  window.HonVietAssetSlotManifestV1=Object.freeze({manifest,validate,resolve,snapshot:()=>clone(manifest)});
})();
</script>`;
for(const file of ['index.html','battle.html']){const path=join(root,'dist',file);let html=readFileSync(path,'utf8');if(!html.includes('id="hv-asset-slot-manifest-v1"'))html=html.replace('</body>',runtime+'\n</body>');writeFileSync(path,html);}
console.log('Asset Slot Manifest Adapter v1: placeholder/fallback/approved asset resolver exposed read-only');
