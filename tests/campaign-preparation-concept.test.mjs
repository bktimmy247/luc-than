import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const canonical=read('src/ui/campaign-scene.js');
const folded=read('src/ui/folded/afk-chest-runtime-v1-body.html');
const css=read('src/ui/campaign-scene.css');
const foldedCss=read('src/ui/folded/afk-chest-runtime-v1-head.html');
const functionText=name=>{const i=canonical.indexOf('function '+name+'(');assert.ok(i>=0);return canonical.slice(i,canonical.indexOf('\nfunction ',i+1));};
test('campaign preparation presentation canonical and folded agree',()=>{
 for(const name of ['mountPreparationView','renderPreparationFilters','renderPreparationBench','renderPreparationField','updateLaunchState'])assert.ok(folded.includes(functionText(name)),name);
 assert.ok(foldedCss.includes(css));
 const geometry=canonical.match(/x = w \* \(pick.enemy[\s\S]*?bodyH = Math.min\(w \* .245, h \* .205, Math.max\(24, h \* .27 - 24\)\);/)[0];assert.ok(folded.includes(geometry));
 assert.ok(canonical.includes("ctx.fillStyle = 'rgba(15,30,23,.24)'; ctx.beginPath(); ctx.ellipse(x, y, bodyH * .31, bodyH * .075, 0, 0, Math.PI * 2); ctx.fill();"));
});
test('actual field renderer reserves all 6 ally slots and only real foes, with symmetric columns',()=>{
 const nodes={'[data-prep-slots]':{},'[data-prep-enemy-labels]':{}};
 const board=[{id:'be_an'},null,null,{id:'other'},null,null];
 const context=vm.createContext({
 sceneState:{draft:board.filter(Boolean),slot:1,root:{querySelector:s=>nodes[s]}},
 expandCampaignBoard:()=>board,setSceneText:()=>{},resizeScene:()=>{},
 DATA:{heroes:{be_an:{name:'Bé An'},other:{name:'Tướng thử'}}},escapeScene:s=>s,
 heroStars:()=>4,heroLevel:()=>30,preparationEnemies:()=>[{id:'real-foe',name:'Địch thật',row:'front',slot:0}]
 });
 vm.runInContext(functionText('renderPreparationField')+'\nrenderPreparationField();',context);
 const allies=nodes['[data-prep-slots]'].innerHTML,foes=nodes['[data-prep-enemy-labels]'].innerHTML;
 assert.equal((allies.match(/data-scene-slot=/g)||[]).length,6);
 assert.match(allies,/left:37.5%;top:30%/);assert.match(allies,/left:12.5%;top:30%/);
 assert.match(allies,/is-empty is-selected/);assert.match(allies,/Bé An/);assert.match(allies,/★★★★<\/i><em>Lv30<\/em>/);
 assert.equal((foes.match(/cs-field-empty-enemy/g)||[]).length,5);
 assert.match(foes,/left:62.5%;top:30%/);assert.match(foes,/Địch thật/);assert.doesNotMatch(foes,/<button/);
});
test('launch display uses real cost, is disabled for invalid picks or insufficient stamina',()=>{
 const label={},cost={},status={},stamina={},button={attrs:{},setAttribute(k,v){this.attrs[k]=v}};
 const context=vm.createContext({sceneState:{root:{querySelector:()=>button},draft:[{id:'be_an'}],launching:false},DATA:{daily:{costCampaign:6,stamCap:120},heroes:{}},P:{stamina:5},prepareFormationChange:()=>({ok:true}),setSceneText:(q,v)=>{({'[data-prep-launch-label]':label,'[data-prep-cost]':cost,'[data-prep-stamina]':stamina,'[data-prep-status]':status}[q]).textContent=v;}});
 vm.runInContext(functionText('updateLaunchState')+'\nupdateLaunchState()',context);assert.equal(button.disabled,true);assert.equal(cost.textContent,'6');assert.match(status.textContent,/Cần thêm 1/);
 vm.runInContext('P.stamina=6;updateLaunchState()',context);assert.equal(button.disabled,false);assert.equal(label.textContent,'Xuất chiến');assert.match(status.textContent,/Hoạt Lực 6\/120/);assert.equal(stamina.textContent,'6/120');assert.match(button.attrs['aria-label'],/6 thể lực/);
});

test('Bày trận filter follows acquired roster without losing valid selection',()=>{
 const filter={dataset:{},children:[],querySelector(){return this.children.find(x=>x.attrs['aria-pressed']==='true')},replaceChildren(){this.children=[]},append(x){this.children.push(x)}};
 const context=vm.createContext({sceneState:{root:{querySelector:()=>filter}},DATA:{heroes:{a:{he:'moc'},b:{he:'hoa'}}},HE:{moc:{nm:'Mộc'},hoa:{nm:'Hỏa'}},document:{createElement:()=>({dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v}})}});
 vm.runInContext(functionText('renderPreparationFilters')+'\nrenderPreparationFilters(["a"])',context);
 assert.deepEqual(filter.children.map(x=>x.dataset.sceneElement),['all','moc']);
 filter.children[0].attrs['aria-pressed']='false';filter.children[1].attrs['aria-pressed']='true';
 vm.runInContext('renderPreparationFilters(["a","b"])',context);
 assert.deepEqual(filter.children.map(x=>x.dataset.sceneElement),['all','moc','hoa']);
 assert.equal(filter.children[1].attrs['aria-pressed'],'true');
 vm.runInContext('renderPreparationFilters(["b"])',context);assert.equal(filter.children[0].attrs['aria-pressed'],'true');
});
