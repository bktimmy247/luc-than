// Shared physical controls for the actual embedded or same-tab battle QA.
export const battleWindowExpr="(location.pathname.endsWith('/battle.html')?window:document.getElementById('hvBattleFrame')?.contentWindow)";
export async function tapBattleControl(page,selector,minTouch=false){
 const q=JSON.stringify(selector),e=`(()=>{const w=${battleWindowExpr},d=w?.document,b=d?.querySelector(${q});if(!b)return null;const r=b.getBoundingClientRect(),f=w===window?null:document.getElementById('hvBattleFrame'),fr=f?.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;let visible=!b.disabled;for(let n=b;n&&visible;n=n.parentElement){const c=w.getComputedStyle(n);visible=c.display!=='none'&&c.visibility==='visible'&&Number(c.opacity)>.95}return {x:x+(fr?.x||0),y:y+(fr?.y||0),w:r.width,h:r.height,visible,hit:b.contains(d.elementFromPoint(x,y)),within:r.left>=0&&r.top>=0&&r.right<=w.innerWidth+1&&r.bottom<=w.innerHeight+1};})()`;
 await page.wait(`(()=>{const p=${e};return p?.visible&&p.hit&&p.within&&(!${minTouch}||p.w>=44&&p.h>=44)})()`,30000);
 const p=await page.evaluate(e);
 await page.send('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});
 await page.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
 return p;
}
export async function confirmCampaignExit(page){
 await page.wait(`!!${battleWindowExpr}?.document.querySelector('#hvCampaignExitDialog[open]')`,30000);
 return tapBattleControl(page,'#hvCampaignExitDialog [data-exit-action="leave"]',true);
}
