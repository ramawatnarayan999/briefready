const {chromium,firefox}=require('/home/nr/briefready-frontend/node_modules/playwright');
(async()=>{
 for(const [browserName,type] of [['chromium',chromium],['firefox',firefox]].filter(([n])=>!process.env.BROWSER||process.env.BROWSER===n)){
  const browser=await type.launch({headless:true});
  for(const theme of ['light','dark'])for(const width of [1280,768,390]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.addInitScript(t=>localStorage.setItem('briefready-theme',t),theme);
   await page.goto('http://127.0.0.1:5173');await page.waitForTimeout(150);
   await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-empty.png`,fullPage:true});
   await page.getByRole('button',{name:'Gym booking'}).click();
   await page.getByRole('button',{name:/analyse request/i}).click();
   await page.waitForSelector('#review');await page.waitForTimeout(250);
   await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-results.png`,fullPage:true});
   for(const [tab,file] of [['Brief','brief'],['Checklist','checklist'],['Questions','questions']]){
    await page.getByRole('tab',{name:tab}).click();
    await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-${file}.png`,fullPage:true});
   }
   await page.close();
  }
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exit(1)});
