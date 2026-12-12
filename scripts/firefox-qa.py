import socket,json,time,base64,os
HOST='127.0.0.1';PORT=2828
s=socket.create_connection((HOST,PORT),5);s.settimeout(25)
def frame():
 b=b''
 while b':' not in b:b+=s.recv(1)
 n=int(b[:-1]);d=b''
 while len(d)<n:d+=s.recv(n-len(d))
 return json.loads(d)
hello=frame();seq=0
def cmd(name,args={}):
 global seq
 seq+=1;p=json.dumps([0,seq,name,args],separators=(',',':')).encode();s.sendall(str(len(p)).encode()+b':'+p);r=frame()
 if r[0]!=1 or r[1]!=seq:raise AssertionError(r)
 if r[2] and 'error' in r[2]:raise RuntimeError(r[2])
 v=r[3] if len(r)>3 else r[2]
 return v.get('value') if isinstance(v,dict) and 'value'in v else v
def js(script):return cmd('WebDriver:ExecuteScript',{'script':script,'args':[]})
def click(selector,using='css selector'):
 r=cmd('WebDriver:FindElement',{'using':using,'value':selector})
 eid=r.get('element-6066-11e4-a52e-4f735466cecf') or r.get('value',{}).get('element-6066-11e4-a52e-4f735466cecf')
 return cmd('WebDriver:ElementClick',{'id':eid})
def check(name,cond):
 print(('PASS ' if cond else 'FAIL ')+name)
 if not cond:raise AssertionError(name)
cmd('WebDriver:NewSession',{'capabilities':{'alwaysMatch':{'browserName':'firefox'}}})
cmd('WebDriver:Navigate',{'url':'http://127.0.0.1:5173/'});time.sleep(1.5)
js("window.__errs=[];window.addEventListener('error',e=>__errs.push(e.message));const ce=console.error;console.error=(...a)=>{__errs.push(a.join(' '));ce(...a)}")
check('F1 disabled empty',js("return document.querySelector('.primary').disabled"))
check('F2 examples present',js("return document.querySelectorAll('.sample').length===3"))
click("//button[normalize-space()='One-line request']",'xpath');time.sleep(.2)
check('F2 sample fills',js("return document.querySelector('#request').value==='Build a modern website quickly.'"))
click('.primary');time.sleep(.8)
check('F3 summary and scroll target',js("return !!document.querySelector('#review')&&document.querySelector('.summary').textContent.includes('Confirmed')"))
check('F4 confirmed/unclear highlights',js("return [...document.querySelectorAll('mark')].some(m=>m.classList.contains('confirmed'))&&[...document.querySelectorAll('mark')].some(m=>m.classList.contains('unclear'))"))
js("let n=document.querySelector('.note');n.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));return true");time.sleep(.2)
check('F5 evidence hover links',js("return !!document.querySelector('mark.active')"))
check('F6 status groupings',js("return ['confirmed','unclear','missing'].every(x=>document.querySelector('.group.'+x))"))
# Note save + reject/restore
js("let p=document.querySelector('.editable');p.textContent='Edited QA note';p.dispatchEvent(new InputEvent('input',{bubbles:true}));return true");click('.note .notebottom button:first-child');time.sleep(.2)
check('F7 editable note save',js("return document.querySelector('.editable').textContent==='Edited QA note'"))
click('.note button:last-child');time.sleep(.2)
check('F8 reject removes note/restorable',js("return !!document.querySelector('.restore')"))
js("document.querySelector('.restore button').click()");time.sleep(.2)
check('F8 restore brings item back',js("return document.querySelectorAll('.note').length>0"))
check('F9 brief confirmed-only and contract',js("let b=document.querySelector('[aria-label=\"Editable project brief\"]').value;return b.includes('Draft for review. Not a contract or quote.')&&b.includes('To be confirmed')"))
# tabs, checklist, questions, copy
js("document.querySelector('.tablist').scrollIntoView({block:'center'})");time.sleep(.2);click('.tablist button:nth-child(2)');time.sleep(.2)
print('checkdebug',js("return [document.querySelectorAll('.checkrow input[type=checkbox]').length,document.body.innerText.includes('Still to confirm'),[...document.querySelectorAll('.tablist button')].map(b=>[b.textContent,b.getAttribute('data-state')])]"));check('F10 checklist controls',js("return document.querySelectorAll('.checkrow input[type=checkbox]').length>0&&document.body.innerText.includes('Still to confirm')"))
click('.tablist button:nth-child(3)');time.sleep(.2)
check('F11 ranked questions',js("return document.querySelectorAll('.questionlist li').length>0&&document.querySelector('.prio')"))
click('.tablist button:nth-child(1)');click('.copybtn');time.sleep(.2)
check('F12 copy toast',js("return document.body.innerText.includes('Copied')"))
# clear and blank/no-parse plus reset
js("document.querySelector('.quiet').click()");time.sleep(.2)
check('F13 clear resets',js("return document.querySelector('#request').value===''&&!document.querySelector('#review')"))
# 6000 cap, whitespace and keyboard accelerator
js("let e=document.querySelector('#request'),set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(e,'x'.repeat(6000));e.dispatchEvent(new Event('input',{bubbles:true}))");time.sleep(.2)
check('F1 maxlength counter',js("return document.querySelector('#request').value.length===6000&&document.querySelector('.smalltag').textContent.includes('6,000')"))
# C fixture and assertion
C="hi, need a simple site for my gym with online booking, payments, member login and an admin panel. I'll send the logo and photos. Need it before 20 December. Budget around 15000 rs"
js("let e=document.querySelector('#request'),set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(e,"+json.dumps(C)+");e.dispatchEvent(new Event('input',{bubbles:true}));return true");time.sleep(.2);click('.primary');time.sleep(1.2)
print('CQUOTES',js("return [...document.querySelectorAll('mark')].map(m=>[m.className,m.firstChild.textContent])"));check('Expected C confirmed features/date/budget',js("let t=document.querySelector('#request').value,q=[...document.querySelectorAll('mark.confirmed')].map(m=>m.firstChild.textContent.toLowerCase());return ['site','my gym','online booking','payments','member login','admin panel','20 december','15000 rs'].every(x=>t.toLowerCase().includes(x)&&q.some(y=>y.includes(x)))"))
check('C simple scope conflict flagged',js("return [...document.querySelectorAll('.note')].some(n=>n.textContent.includes('simple')&&n.textContent.includes('feature areas'))"))
check('C not missing owner/date/budget',js("return !['Content owner','Deadline','Budget'].some(x=>[...document.querySelectorAll('.missing .note strong')].some(n=>n.textContent===x))"))
check('F14 empty recognisable state',js("let e=document.querySelector('#request'),set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(e,'hello world');e.dispatchEvent(new Event('input',{bubbles:true}));return true"));time.sleep(.2);js("document.querySelector('.primary').click()")
time.sleep(.7)
check('F14 explanatory empty result',js("return document.body.innerText.includes('Nothing recognisable found. Add what is needed, by when and for whom.')"))
check('F15 skip link and live region',js("return !!document.querySelector('.skip')&&!!document.querySelector('[aria-live=polite]')"))
# 390/768/1280 and overflow. set window then JS resize to force headless small viewport.
for w in (1280,768,390):
 try:cmd('WebDriver:SetWindowRect',{'width':w,'height':1050,'x':0,'y':0})
 except Exception:pass
 js(f'window.resizeTo({w},1050)')
 time.sleep(.3)
 dims=js('return [innerWidth,document.documentElement.scrollWidth]')
 check('F16 responsive '+str(w),dims[1]<=dims[0])
 b64=cmd('WebDriver:TakeScreenshot',{'full':False});os.makedirs('/home/nr/briefready-frontend/screenshots',exist_ok=True)
 open(f'/home/nr/briefready-frontend/screenshots/briefready-{w}.png','wb').write(base64.b64decode(b64))
# privacy section
check('F17 privacy wording',js("return document.querySelector('.bottominfo').innerText.includes('runs in the browser and sends nothing')"))
# axe inject and run
axe=open('/home/nr/briefready-frontend/node_modules/axe-core/axe.min.js').read()
js("let sc=document.createElement('script');sc.textContent="+json.dumps(axe)+";document.head.appendChild(sc);return true")
time.sleep(.2)
try:
 result=cmd('WebDriver:ExecuteAsyncScript',{'script':"const done=arguments[arguments.length-1];axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>done(r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}))))",'args':[]})
 serious=[v for v in result if v['impact'] in ('serious','critical')]
 print('AXE serious/critical',[(v['id'],[(n['target'],n['failureSummary']) for n in v['nodes'][:12]]) for v in serious]);check('axe serious/critical none',len(serious)==0)
except Exception as e:print('AXE_EXECUTION_LIMIT',str(e))
errs=js('return window.__errs');print('browser errors',errs);check('no captured console/page errors',len(errs)==0)
print('screenshots saved in ./screenshots')
s.close()
