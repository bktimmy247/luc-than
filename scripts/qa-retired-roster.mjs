import {startBrowser} from './qa-battle-readiness-browser.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='evidence/retired-roster';mkdirSync(out,{recursive:true});
const browser=await startBrowser();
try{
 const page=await browser.page(430,932,1);
 await page.send('Page.navigate',{url:browser.origin+'/'});
 await page.wait('!!document.getElementById("hvLoginContinue")');
 await page.click('#hvLoginContinue');
 await page.wait('window.HV_BOOT_DONE===true&&!document.getElementById("hvBoot")',120000);
 // Existing-save reproduction: explicitly own all retired heroes without writing the profile.
 await page.evaluate(`for(const id of RETIRED_HERO_IDS){if(P.heroes[id])P.heroes[id].owned=true;}navTo('heroes');`);
 await page.wait('document.querySelector("#hvHeroRosterV4.is-open [data-hero-id]")');
 const report=await page.evaluate(`(()=>{const ids=[...document.querySelectorAll('#hvHeroRosterV4 [data-hero-id]')].map(e=>e.dataset.heroId);return {ids,retired:RETIRED_HERO_IDS.filter(id=>ids.includes(id)),dinhLoi:ids.includes('dinh_loi'),ownedRetired:RETIRED_HERO_IDS.filter(id=>P.heroes[id]?.owned)};})()`);
 assert.deepEqual(report.retired,[]);assert.equal(report.dinhLoi,true);
 await page.screenshot(out+'/roster.png');
 await page.click('[data-roster-scope="all"]');
 const dex=await page.evaluate(`Array.from(document.querySelectorAll('#hvHeroRosterV4 [data-hero-id]'),e=>e.dataset.heroId)`);
 assert.equal(dex.some(id=>report.ownedRetired.includes(id)),false);
 await page.evaluate(`document.querySelector('[data-hero-id="dinh_loi"]').scrollIntoView({block:'center'})`);
 await page.screenshot(out+'/dex-dinh-loi.png');
 await page.click('[data-hero-id="dinh_loi"]');
 await page.wait('ST.screen==="heroDetail"');
 await page.screenshot(out+'/dinh-loi-detail.png');
 await page.evaluate(`renderHeroDetail('co_dao_ganh_hoi')`);
 assert.equal(await page.evaluate('ST.screen'),'heroes');
 report.dex=dex;report.directRetiredDetailBlocked=true;
 writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
 await page.close();
}finally{await browser.close();}
