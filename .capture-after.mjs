import { chromium } from '/home/nr/briefready-frontend/node_modules/playwright/index.mjs';
const browser=await chromium.launch({headless:true});
for(const theme of ['light','dark']) for(const width of [1280,768,390]){
 const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:5173/');
 await page.evaluate(t=>localStorage.setItem('briefready-theme',t),theme); await page.reload(); await page.screenshot({path:`/home/nr/briefready-frontend/screenshots/after/${theme}-${width}-chromium-empty.png`,fullPage:true});
 await page.getByRole('button',{name:'Gym booking'}).click(); await page.getByRole('button',{name:/analyse request/i}).click(); await page.getByRole('heading',{name:'Review the evidence'}).waitFor();
 await page.screenshot({path:`/home/nr/briefready-frontend/screenshots/after/${theme}-${width}-chromium-results.png`,fullPage:true});
 for(const [tab,name] of [['Project brief','brief'],['Checklist','checklist'],['Client questions','questions']]){
  await page.getByRole('tab',{name:tab}).click(); await page.screenshot({path:`/home/nr/briefready-frontend/screenshots/after/${theme}-${width}-chromium-${name}.png`,fullPage:true});
 }
 await page.close();
}
await browser.close();
