export const heroes=[{id:'linh-dong',name:'Linh Đồng',role:'Pháp sư',element:'Âm Hồn',rarity:'S+',art:'linh-dong/card.webp',power:18640},{id:'bach-dien',name:'Bạch Diện',role:'Pháp sư',element:'Hư Mộng',rarity:'S+',art:'bach-dien/card.webp',power:17820},{id:'luc-anh',name:'Lục Ảnh',role:'Đấu sĩ',element:'Mộc Tinh',rarity:'S',art:'luc-anh/card.webp',power:16450},{id:'ong-pho',name:'Ông Phở',role:'Đấu sĩ',element:'Viêm Hỏa',rarity:'S',art:'ong-pho/card.png',power:15320}];
export const tabs=['hub','heroes','team','daily','campaign'];
export function createState(){return {screen:'hub',hero:null,gold:128500,gems:1040,energy:86,claimed:[],squad:heroes.map(h=>h.id),filter:'Tất cả'};}
export function navigate(s,screen,hero=null){if(!tabs.includes(screen)&&screen!=='hero')throw Error('Unknown screen');if(screen==='hero'&&!heroes.some(h=>h.id===hero))throw Error('Unknown hero');s.screen=screen;s.hero=hero;}
export function back(s){navigate(s,s.screen==='hero'?'heroes':'hub');}
export function claim(s,id){if(!['login','formation'].includes(id)||s.claimed.includes(id))return false;s.claimed.push(id);s.gold+=id==='login'?500:1000;return true;}
export function toggleHero(s,id){if(!heroes.some(h=>h.id===id))throw Error('Unknown hero');if(s.squad.includes(id))s.squad=s.squad.filter(x=>x!==id);else if(s.squad.length<6)s.squad.push(id);}
