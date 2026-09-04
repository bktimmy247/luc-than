import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const root=process.cwd();
const charactersRoot=join(root,'assets','characters');
function walk(dir,out=[]){if(!existsSync(dir))return out;for(const name of readdirSync(dir)){const path=join(dir,name),stat=statSync(path);if(stat.isDirectory())walk(path,out);else if(name==='skill.json')out.push(path);}return out;}
const definitions=walk(charactersRoot).map(path=>JSON.parse(readFileSync(path,'utf8'))).filter(skill=>skill?.schema==='hon-viet-skill/v1');
const payload=JSON.stringify(definitions).replace(/</g,'\\u003c');
const runtime=`<script id="hv-skill-system-v1">
(()=>{
  if(window.HonVietSkillSystemV1)return;
  const definitions=Object.freeze(${payload}.map(skill=>Object.freeze({...skill,parts:Object.freeze({...skill.parts}),timing:Object.freeze({...skill.timing}),targeting:Object.freeze({...skill.targeting})})));
  const byId=new Map(definitions.map(skill=>[skill.id,skill]));
  const getById=id=>byId.get(id)||null;
  const get=(heroId,kind)=>definitions.find(skill=>skill.heroId===heroId&&(skill.kind===kind||skill.id.endsWith('.'+kind)))||null;
  const resolveActionPlan=({heroId,kind,actorId=null,targetIds=[]}={})=>{const skill=get(heroId,kind);if(!skill)return {valid:false,issues:['skill-not-found'],plan:null};const events=[];for(const pair of [['cast','cast'],['release','projectile'],['release','wave'],['release','link'],['impact','impact'],['status','status'],['status','shield'],['sfx','sfx']])if(skill.parts?.[pair[1]])events.push({event:pair[0],part:pair[1],timing:skill.timing});return {valid:true,issues:[],plan:{skillId:skill.id,heroId,kind,actorId,targetIds:[...targetIds],targeting:skill.targeting,anchors:skill.anchors||null,timing:skill.timing,effect:skill.effect||null,parts:skill.parts,events}};};
  window.HonVietSkillSystemV1=Object.freeze({schema:'hon-viet-skill-system/v1',definitions,getById,get,listHero:heroId=>definitions.filter(skill=>skill.heroId===heroId),listAll:()=>definitions.slice(),resolveActionPlan});
})();
</script>`;
const path=join(root,'dist','battle.html');
let html=readFileSync(path,'utf8');
if(!html.includes('id="hv-skill-system-v1"'))html=html.replace('</body>',runtime+'\n</body>');
writeFileSync(path,html);
console.log(`Skill System Adapter v1: ${definitions.length} skill definitions exposed`);
