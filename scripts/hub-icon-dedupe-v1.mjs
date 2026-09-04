import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.cwd();
const path=join(root,'dist','index.html');
let html=readFileSync(path,'utf8');
const oldMap="const cleanMenuIcons={festival:'festival',summon:'summon',daily:'daily',expedition:'expedition'";
const newMap="const cleanMenuIcons={festival:'festival',summon:'summon',daily:'daily',quests:'quests.svg',expedition:'expedition'";
if(html.includes(oldMap))html=html.replace(oldMap,newMap);
const oldIcon="const icon=(name)=>cleanMenuIcons[name]?`assets/ui/menu-v3233/icons/${cleanMenuIcons[name]}.png`:`assets/ui/menu-v3233/icons/story.png`;";
const newIcon="const icon=(name)=>{const file=cleanMenuIcons[name];return file?`assets/ui/menu-v3233/icons/${file}${file.endsWith('.svg')?'':'.png'}`:`assets/ui/menu-v3233/icons/story.png`;};";
if(html.includes(oldIcon))html=html.replace(oldIcon,newIcon);
const oldQuest="labelAct('daily','daily','Nhiệm vụ')";
const newQuest="labelAct('daily','quests','Nhiệm vụ')";
if(!html.includes(newQuest)){
  if(!html.includes(oldQuest))throw new Error('Hub Icon Dedupe: Nhiệm vụ mapping not found');
  html=html.replace(oldQuest,newQuest);
}
if(!html.includes("labelAct('daily','quests','Nhiệm vụ')"))throw new Error('Hub Icon Dedupe: quest icon replacement failed');
writeFileSync(path,html);
console.log('Hub Icon Dedupe v1: Nhiệm vụ uses quests.svg; Lịch Luyện keeps daily.png; Giao việc keeps jobs.png');
