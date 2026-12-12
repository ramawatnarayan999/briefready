import socket,json,time,base64,os
s=socket.create_connection(('127.0.0.1',2828),5);s.settimeout(15)
def frame():
 b=b''
 while b':' not in b:b+=s.recv(1)
 n=int(b[:-1]);data=b''
 while len(data)<n:data+=s.recv(n-len(data))
 return json.loads(data)
print('hello',frame())
seq=0
def cmd(name,args={}):
 global seq
 seq+=1;payload=json.dumps([0,seq,name,args],separators=(',',':')).encode();s.sendall(str(len(payload)).encode()+b':'+payload);r=frame()
 if r[0]!=1 or r[1]!=seq:raise Exception(r)
 if r[2] is not None and 'error' in r[2]:raise Exception(r[2])
 v=r[3] if len(r)>3 else r[2]
 return v.get('value') if isinstance(v,dict) and 'value' in v else v
print('session',cmd('WebDriver:NewSession',{'capabilities':{'alwaysMatch':{'browserName':'firefox'}}}))
cmd('WebDriver:Navigate',{'url':'http://127.0.0.1:5173/'});time.sleep(2)
print('title',cmd('WebDriver:ExecuteScript',{'script':'return document.title','args':[]}))
print('viewport',cmd('WebDriver:ExecuteScript',{'script':'return [innerWidth,innerHeight,document.documentElement.scrollWidth]','args':[]}))
print('emptyDisabled',cmd('WebDriver:ExecuteScript',{'script':'return document.querySelector(".primary").disabled','args':[]}))
cmd('WebDriver:ExecuteScript',{'script':'document.querySelectorAll(".sample")[1].click();return true','args':[]});time.sleep(.25);cmd('WebDriver:ExecuteScript',{'script':'document.querySelector(".primary").click();return true','args':[]});time.sleep(1.2)
print('resultVisible',cmd('WebDriver:ExecuteScript',{'script':'return !!document.querySelector("#review")','args':[]}))
print('highlightCount',cmd('WebDriver:ExecuteScript',{'script':'return document.querySelectorAll("mark").length','args':[]}))
print('summary',cmd('WebDriver:ExecuteScript',{'script':'return document.querySelector(".summary").innerText','args':[]}))
for w in (1280,768,390):
 cmd('WebDriver:SetWindowRect',{'width':w,'height':1100,'x':0,'y':0});time.sleep(.35)
 dims=cmd('WebDriver:ExecuteScript',{'script':'return [innerWidth,document.documentElement.scrollWidth]','args':[]})
 b64=cmd('WebDriver:TakeScreenshot',{'full':False});os.makedirs('/home/nr/briefready-frontend/screenshots',exist_ok=True)
 open(f'/home/nr/briefready-frontend/screenshots/marionette-{w}.png','wb').write(base64.b64decode(b64));print('layout',w,dims,'noOverflow',dims[1]<=dims[0])
print('privacy',cmd('WebDriver:ExecuteScript',{'script':'return [...document.querySelectorAll(".bottominfo p")].map(x=>x.textContent)','args':[]}))
print('axe available',os.path.exists('/home/nr/briefready-frontend/node_modules/axe-core/axe.min.js'))
s.close()
