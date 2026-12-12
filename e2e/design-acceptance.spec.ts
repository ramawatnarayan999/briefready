import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const widths = [1280, 768, 390];
const gym = 'hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I’ll send the logo and photos. Need it before 20 December. Budget around 15000 rs';

function rgb(value: string): [number, number, number, number] {
  const hex=value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if(hex){const raw=hex[1].length===3?[...hex[1]].map(c=>c+c).join(''):hex[1];return [parseInt(raw.slice(0,2),16),parseInt(raw.slice(2,4),16),parseInt(raw.slice(4,6),16),1]}
  const m = value.match(/rgba?\(([^)]+)\)/)!;
  const p = m[1].split(',').map(x => Number.parseFloat(x.trim()));
  return [p[0], p[1], p[2], p[3] ?? 1];
}
function blend(fg: number[], bg: number[]) {
  const a = fg[3] ?? 1;
  return [0,1,2].map(i => fg[i] * a + bg[i] * (1-a));
}
function luminance(rgbv: number[]) {
  const c = rgbv.map(v => v/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}
function contrast(a: number[], b: number[]) {
  const l1=luminance(a),l2=luminance(b);
  return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
}
function isBrown(value:string){const [r,g,b]=rgb(value);if(r===127&&g===80&&b===0)return false;const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0;if(delta){if(max===r)h=60*(((g-b)/delta)%6);else if(max===g)h=60*((b-r)/delta+2);else h=60*((r-g)/delta+4)}if(h<0)h+=360;const l=(max+min)/510,s=delta===0?0:delta/(255*(1-Math.abs(2*l-1)));return h>=10&&h<=40&&s>.18&&l<.6;}
async function analyse(page:any) {
  await page.goto('/');
  await page.getByRole('button',{name:'Gym booking'}).click();
  await page.getByRole('button',{name:/analyse request/i}).click();
  await expect(page.getByRole('heading',{name:'Review the evidence'})).toBeVisible();
}
test('design tokens, typography, contrast, geometry and overflow', async ({page}) => {
  for (const theme of ['light','dark'] as const) {
    await page.setViewportSize({width:1280,height:900});
    await page.goto('/');
    if (theme==='dark') await page.getByRole('button',{name:'Switch to dark mode'}).click();
    await page.getByRole('button',{name:'Gym booking'}).click();
    await page.getByRole('button',{name:/analyse request/i}).click();
    for (const width of widths) {
      await page.setViewportSize({width,height:900});
      const data=await page.evaluate(() => {
        const css=getComputedStyle(document.documentElement);
        const body=getComputedStyle(document.body);
        const sheet=getComputedStyle(document.querySelector('.sourcecontent')!);
        const mark=document.querySelector('.sourcecontent mark.confirmed')!;
        const expectedMark=document.createElement('span');expectedMark.style.backgroundColor=css.getPropertyValue('--confirmed-fill');document.body.append(expectedMark);const expectedConfirmed=getComputedStyle(expectedMark).backgroundColor;expectedMark.remove();
        const expectedUnclearMark=document.createElement('span');expectedUnclearMark.style.backgroundColor=css.getPropertyValue('--unclear-fill');document.body.append(expectedUnclearMark);const expectedUnclear=getComputedStyle(expectedUnclearMark).backgroundColor;expectedUnclearMark.remove();
        const unclear=document.querySelector('.sourcecontent mark.unclear')!;
        const label=document.querySelector('.request-label')!.getBoundingClientRect();
        const area=document.querySelector('#request')!.getBoundingClientRect();
        const h1=document.querySelector('h1')!;
        const h1Style=getComputedStyle(h1);
        const allowed=(el:Element)=>!!el.closest('.paperinput textarea,.sourcecontent,.empty-sample p,.note blockquote,.hero h1 em,.principle p');
        const serif=[...document.querySelectorAll('*')].filter(el=>getComputedStyle(el).fontFamily.toLowerCase().includes('newsreader')&&!allowed(el));
        const radii=[...document.querySelectorAll('*')].filter(el=>!el.matches('.brandmark,.browser-status i,.privacy-pill,.theme-toggle,.sample,.number')).map(el=>parseFloat(getComputedStyle(el).borderTopLeftRadius)||0);
        const textNodes=[];const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode())textNodes.push(n.textContent||'');
        return {
          page:css.getPropertyValue('--page').trim(),sheetColor:getComputedStyle(document.querySelector('.sourcepane')!).backgroundColor,
          sheetBg:getComputedStyle(document.querySelector('.sourcepane')!).backgroundColor,body:body.backgroundColor,
          ink:css.getPropertyValue('--ink').trim(),muted:css.getPropertyValue('--muted').trim(),rule:css.getPropertyValue('--rule').trim(),
          accent:css.getPropertyValue('--accent').trim(),onAccent:css.getPropertyValue('--on-accent').trim(),
          cf:css.getPropertyValue('--confirmed-fill').trim(),ct:css.getPropertyValue('--confirmed-text').trim(),
          uf:css.getPropertyValue('--unclear-fill').trim(),ut:css.getPropertyValue('--unclear-text').trim(),missing:css.getPropertyValue('--missing').trim(),
          mark:getComputedStyle(mark).backgroundColor,unclear:getComputedStyle(unclear).backgroundColor,expectedConfirmed,expectedUnclear,
          markColor:getComputedStyle(mark).color,unclearColor:getComputedStyle(unclear).color,
          labelBottom:label.bottom,areaTop:area.top,h1Family:h1Style.fontFamily,h1Height:h1.getBoundingClientRect().height,h1LineHeight:parseFloat(h1Style.lineHeight),
          serif:serif.map(el=>el.tagName+'.'+el.className),radiiMax:Math.max(...radii),
          scrollWidth:document.documentElement.scrollWidth,innerWidth,
          text:textNodes.join(' '),transforms:[...document.querySelectorAll('*')].map(el=>getComputedStyle(el).textTransform),
          shadows:[...document.querySelectorAll('*')].map(el=>getComputedStyle(el).boxShadow),
          gradients:[...document.querySelectorAll('*')].map(el=>getComputedStyle(el).backgroundImage),
          status:[...document.querySelectorAll('.group.confirmed h3,.group.unclear h3,.group.missing h3')].map(el=>getComputedStyle(el).color),
          button:getComputedStyle(document.querySelector('.primary')!).color,buttonBg:getComputedStyle(document.querySelector('.primary')!).backgroundColor,
          colors:[...document.querySelectorAll('*')].flatMap(el=>{const c=getComputedStyle(el);return [c.color,c.backgroundColor,c.borderTopColor,c.borderRightColor,c.borderBottomColor,c.borderLeftColor]}),textColors:[...document.querySelectorAll('*')].filter(el=>(el.textContent||'').trim()).map(el=>getComputedStyle(el).color)
        };
      });
      const pageColor=rgb(data.body),sheetColor=rgb(data.sheetBg),ink=rgb(data.ink),muted=rgb(data.muted);
      expect(data.body).toBe(theme==='dark'?'rgb(13, 17, 20)':'rgb(243, 245, 244)');
      expect(rgb(data.body).slice(0,3)).toEqual(rgb(data.page).slice(0,3));
      expect(data.colors.filter(v=>!rgb(v).slice(0,3).every((n,i)=>n===rgb(data.ut)[i])).some(isBrown)).toBe(false);
      expect(data.textColors.map(rgb).some(([r,g,b])=>(r===0&&g===0&&b===0)||(r===255&&g===255&&b===255))).toBe(false);
      expect(data.mark).not.toBe('rgb(255, 255, 0)');
      expect(data.mark).toBe(data.expectedConfirmed);
      expect(data.unclear).toBe(data.expectedUnclear);
      expect(data.labelBottom).toBeLessThanOrEqual(data.areaTop);
      expect(data.h1Family.toLowerCase().replace(/^['\"]/, '')).toMatch(/^schibsted grotesk/);
      if(width===1280) expect(data.h1Height/data.h1LineHeight).toBeLessThanOrEqual(2.1);
      expect(data.serif).toEqual([]);
      expect(data.radiiMax).toBeLessThanOrEqual(6);
      expect(data.scrollWidth).toBeLessThanOrEqual(data.innerWidth);
      if (width > 680) await expect(page.locator('.keyhint')).toBeVisible();
      expect(contrast(ink,sheetColor)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(muted,sheetColor)).toBeGreaterThanOrEqual(4.5);
      for(const c of [data.ct,data.ut,data.missing].map(rgb)) expect(contrast(c,sheetColor)).toBeGreaterThanOrEqual(4.5);
      const mfg=rgb(data.mark),ufg=rgb(data.unclear),mtext=rgb(data.markColor),utext=rgb(data.unclearColor);
      expect(contrast(mtext,blend(mfg,sheetColor))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(utext,blend(ufg,sheetColor))).toBeGreaterThanOrEqual(4.5);
      expect(contrast(rgb(data.button),rgb(data.buttonBg))).toBeGreaterThanOrEqual(4.5);
      expect(data.transforms.every(v=>v!=='uppercase')).toBe(true);
      expect(data.shadows.every(v=>v==='none')).toBe(true);
      expect(data.gradients.every(v=>v==='none')).toBe(true);
    }
  }
});
test('axe serious and critical issues are absent in both themes at all widths',async({page})=>{
  await analyse(page);
  for(const theme of ['light','dark'] as const){
    if(theme==='dark') await page.getByRole('button',{name:'Switch to dark mode'}).click();
    for(const width of widths){
      await page.setViewportSize({width,height:900});
      const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      expect(result.violations.filter(v=>['serious','critical'].includes(v.impact||'')).map(v=>v.id)).toEqual([]);
    }
  }
});

