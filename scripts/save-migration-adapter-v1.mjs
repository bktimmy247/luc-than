import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const contract=JSON.parse(readFileSync(join(root,'content','save-migration-v1.json'),'utf8'));
const payload=JSON.stringify(contract).replace(/</g,'\\u003c');
const runtime=`<script id="hv-save-migration-v1">
(()=>{
  const contract=Object.freeze(${payload});
  const validate=save=>{const issues=[];if(!save||typeof save!=='object'||Array.isArray(save))issues.push('invalid-object');if(save?.schema&&save.schema!=='hon-viet-save/v2')issues.push('unsupported-schema');if(save&&!save.schema&&Number(save.v)!==1)issues.push('unsupported-version');return {valid:issues.length===0,issues};};
  window.HonVietSaveMigrationV1=Object.freeze({contract,validate,storageKey:'mong_gioi_save_v1',targetSchema:'hon-viet-save/v2',readOnly:true});
})();
</script>`;
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-save-migration-v1"'))html=html.replace('</body>',runtime+'\n</body>');
if(!html.includes('data-hv-save-migration')){
  const marker='function loadSave(){ try{ const s=SAFE_LS.getItem(SAVE_KEY);';
  const replacement='/* data-hv-save-migration */\nfunction loadSave(){ try{ const s=SAFE_LS.getItem(SAVE_KEY);';
  if(!html.includes(marker))throw new Error('Save Migration Adapter: loadSave hook not found');
  html=html.replace(marker,replacement);
}
writeFileSync(path,html);
console.log('Save Migration Adapter v1: save schema validation/migration surface exposed before persistence');
