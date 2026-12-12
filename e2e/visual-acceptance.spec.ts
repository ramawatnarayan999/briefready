import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const widths=[1280,768,390];
const themes=['light','dark'] as const;
const gym='hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs';
function rgba(v:string):[number,number,number,number]{
  const h=v.match(/^#([0-9a-f]{6})$/i);
  if(h){const n=h[1];return [parseInt(n.slice(0,2),16),parseInt(n.slice(2,4),16),parseInt(n.slice(4,6),16),1]}
  const m=v.match(/rgba?\(([^)]+)\)/);if(!m)throw new Error('Unsupported computed color: '+v);
  const p=m[1].split(',').map(x=>parseFloat(x.trim()));return [p[0],p[1],p[2],p[3]??1];
}
function luminance(c:number[]){const x=c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2]}
function contrast(a:number[],b:number[]){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function blend(fg:number[],bg:number[]){return [0,1,2].map(i=>fg[i]*fg[3]+bg[i]*(1-fg[3]))}
function oldBrown(v:string){const x=rgba(v).slice(0,3).join(',');return ['53,39,30','114,95,80','102,73,48','153,126,103','181,154,125'].includes(x)}
test('design acceptance matrix, contrast, accessibility and screenshots',async({browser,browserName})=>{
 test.setTimeout(240000);
 for(const theme of themes)for(const width of widths){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  await page.addInitScript(t=>localStorage.setItem('briefready-theme',t),theme);
  await page.goto('http://127.0.0.1:5173');
  await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
  await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-empty.png`,fullPage:true});
  await page.getByRole('button',{name:'Gym booking'}).click();
  await page.getByRole('button',{name:/analyse request/i}).click();
  await expect(page.getByRole('heading',{name:'Review the evidence'})).toBeVisible();
  const data=await page.evaluate(()=>{
   const root=document.documentElement,s=getComputedStyle(root),body=getComputedStyle(document.body);
   const tok=(n:string)=>s.getPropertyValue(n).trim();
   const label=document.querySelector('.request-label')!.getBoundingClientRect(),area=document.querySelector('#request')!.getBoundingClientRect();
   const h1=document.querySelector('h1')!,hs=getComputedStyle(h1),hb=h1.getBoundingClientRect();
   const marks=[...document.querySelectorAll('.sourcecontent mark')].map(m=>({status:m.classList.contains('confirmed')?'confirmed':'unclear',bg:getComputedStyle(m).backgroundColor,color:getComputedStyle(m).color}));
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const texts:string[]=[];let n:Node|null;while(n=walker.nextNode())if(n.textContent?.trim())texts.push(n.textContent.trim());
   const elements=[...document.querySelectorAll('*')];
   const styles=elements.map(el=>{const c=getComputedStyle(el);return {el,cls:(el as HTMLElement).className?.toString?.()||'',radius:c.borderRadius,shadow:c.boxShadow,image:c.backgroundImage,transform:c.textTransform,font:c.fontFamily}});
   const serif=styles.filter(x=>x.font.toLowerCase().includes('newsreader')&&!x.el.closest('.paperinput textarea,.sourcecontent,.empty-sample p,.note blockquote,.hero h1 em,.principle p'));
   const textColors=elements.filter(el=>(el.textContent||'').trim()).map(el=>getComputedStyle(el).color);
   const allColors=elements.flatMap(el=>{const c=getComputedStyle(el);return [c.color,c.backgroundColor,c.borderTopColor,c.borderRightColor,c.borderBottomColor,c.borderLeftColor]});
   return {page:tok('--page'),sheet:tok('--sheet'),ink:tok('--ink'),muted:tok('--muted'),accent:tok('--accent'),onAccent:tok('--on-accent'),confirmed:tok('--confirmed-fill'),confirmedText:tok('--confirmed-text'),unclear:tok('--unclear-fill'),unclearText:tok('--unclear-text'),missing:tok('--missing'),body:body.backgroundColor,sheetBg:getComputedStyle(document.querySelector('.sourcepane')!).backgroundColor,buttonBg:getComputedStyle(document.querySelector('.primary')!).backgroundColor,buttonText:getComputedStyle(document.querySelector('.primary')!).color,marks,labelBottom:label.bottom,areaTop:area.top,h1Font:hs.fontFamily,h1Lines:hb.height/parseFloat(hs.lineHeight),texts,serif:serif.map(x=>x.cls),textColors,allColors,styles:styles.map(x=>({radius:x.radius,shadow:x.shadow,image:x.image,transform:x.transform,cls:x.cls})),scrollWidth:document.documentElement.scrollWidth,innerWidth};
  });
  const sheet=rgba(data.sheetBg),ink=rgba(data.ink),muted=rgba(data.muted);
  expect(rgba(data.body).slice(0,3)).toEqual(rgba(data.page).slice(0,3));
  expect(data.labelBottom).toBeLessThanOrEqual(data.areaTop);
  expect(data.h1Font.toLowerCase().replace(/^['\"]/, '')).toMatch(/^schibsted grotesk/);
  if(width===1280)expect(data.h1Lines).toBeLessThanOrEqual(2.05);
  expect(data.serif).toEqual([]);
  expect(data.scrollWidth).toBeLessThanOrEqual(data.innerWidth);
  expect(data.marks.length).toBeGreaterThan(0);
  for(const m of data.marks){
   expect(m.bg).not.toBe('rgb(255, 255, 0)');
   expect(rgba(m.bg)).toEqual(rgba(m.status==='confirmed'?data.confirmed:data.unclear));
   expect(contrast(rgba(m.color),blend(rgba(m.bg),sheet))).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(ink,sheet)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(muted,sheet)).toBeGreaterThanOrEqual(4.5);
  for(const status of [data.confirmedText,data.unclearText,data.missing])expect(contrast(rgba(status),sheet)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(rgba(data.buttonText),rgba(data.buttonBg))).toBeGreaterThanOrEqual(4.5);
  expect(data.textColors.map(rgba).some(c=>(c[0]===0&&c[1]===0&&c[2]===0)||(c[0]===255&&c[1]===255&&c[2]===255))).toBe(false);
  expect(data.allColors.some(oldBrown)).toBe(false);
  expect(data.styles.every(x=>x.transform!=='uppercase'&&x.shadow==='none'&&x.image==='none')).toBe(true);
  const oversized=data.styles.filter(x=>!x.cls.includes('brandmark')&&!x.cls.includes('privacy-pill')&&!x.cls.includes('theme-toggle')&&!x.cls.includes('sample')&&!x.cls.includes('browser-status')&&!x.cls.includes('number')&&[...x.radius.matchAll(/([\d.]+)px/g)].some(m=>Number(m[1])>6));
  expect(oversized).toEqual([]);
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(axe.violations.filter(v=>['serious','critical'].includes(v.impact||'')).map(v=>v.id)).toEqual([]);
  await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-results.png`,fullPage:true});
  for(const [tab,file] of [['Project brief','brief'],['Checklist','checklist'],['Client questions','questions']] as const){
   await page.getByRole('tab',{name:tab}).click();
   await page.screenshot({path:`screenshots/after/${browserName}-${theme}-${width}-${file}.png`,fullPage:true});
  }
  await context.close();
 }
});
