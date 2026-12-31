"""Local, single-app Android emulator preview."""
import os, subprocess, threading, io, json, re
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image
from urllib.parse import urlsplit

port = 8765
package = 'app.gymflow.training.dev' if os.environ.get('GYMFLOW_PREVIEW_DEV') == '1' else 'app.gymflow.training'
adb = str(Path(os.environ['TEMP'])/'gymflow-build/sdk/platform-tools/adb.exe')
hosts = {f'localhost:{port}',f'127.0.0.1:{port}'}
lock = threading.Lock()
def device(*args):
    return subprocess.check_output([adb,'-s','emulator-5582',*map(str,args)],timeout=12,creationflags=subprocess.CREATE_NO_WINDOW)

def focused():
    return f'{package}/{package}.MainActivity'.encode() in device('shell','dumpsys window windows | grep mCurrentFocus || dumpsys window | grep mCurrentFocus')

html = """<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>GYMFLOW 3D · Android preview</title>
<link rel="stylesheet" href="/fitness-float.css">
<style>body{margin:0;background:radial-gradient(ellipse at center,#182016,#080a09 72%);color:#eef3eb;font:15px system-ui;display:grid;justify-items:center;align-content:center;gap:10px;height:100dvh}img{display:block;height:min(89dvh,calc(100dvh - 68px),215vw);aspect-ratio:720/1600;border:1px solid #3b493e;border-radius:18px;touch-action:none;cursor:pointer;user-select:none}button{border:0;background:#c5f76a;color:#13210c;font:600 14px system-ui;border-radius:18px;padding:8px 14px}.controls{display:flex;align-items:center;gap:10px}span{color:#bbc9be}</style></head>
<body><main class="phone-preview">
<div class="fitness-float" aria-hidden="true">
  <i class="weight"></i><i class="pulse"></i><i class="bolt"></i><i class="cube"></i>
</div>
<img id="screen" draggable="false" alt="Connecting to GymFlow"></main>
<div class="controls">
  <div class="fitness-float" aria-hidden="true"><i class="weight"></i></div>
  <button id="back">Back</button><button id="home">Home</button>
  <span id="info">Connecting…</span>
  <div class="fitness-float" aria-hidden="true"><i class="pulse"></i></div>
</div>
<script>
const view=document.querySelector('img'),info=document.querySelector('span');
let start,busy=false;
async function frame(){
 if(!document.hidden){
 try{let r=await fetch('/frame',{cache:'no-store'});if(!r.ok)throw Error();
 let old=view.src;view.src=URL.createObjectURL(await r.blob());URL.revokeObjectURL(old);info.textContent='Live Android preview'}
 catch{info.textContent='Tap Home to reconnect'}}
 setTimeout(frame,150)
}
async function send(data){
 if(busy)return;busy=true;
 try{await fetch('/input',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})}finally{busy=false}
}
function point(e){let r=view.getBoundingClientRect();return [Math.round(720*(e.clientX-r.left)/r.width),Math.round(1600*(e.clientY-r.top)/r.height)]}
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);start=point(e)};
view.onpointerup=e=>{if(start)send([...start,...point(e)]);start=null};
view.onwheel=e=>{e.preventDefault();let d=Math.sign(e.deltaY)*430;send([360,840,360,840-d])};
document.querySelector('#back').onclick=()=>send('back');
document.querySelector('#home').onclick=()=>send('home');
frame()
</script></body></html>"""

class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,body,kind='text/plain',code=200):
        self.send_response(code)
        self.send_header('Content-Type',kind)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.headers.get('Host') not in hosts: return self.send_error(403)
        if self.path=='/': return self.reply(html.encode(),'text/html; charset=utf-8')
        if self.path=='/fitness-float.css':
            css=Path(__file__).resolve().parents[1]/'docs'/'fitness-float.css'
            return self.reply(css.read_bytes(),'text/css; charset=utf-8')
        if self.path!='/frame':return self.send_error(404)
        try:
            with lock:
                if not focused():return self.send_error(409)
                png=device('exec-out','screencap','-p')
            buf=io.BytesIO()
            Image.open(io.BytesIO(png)).convert('RGB').save(buf,'JPEG',quality=86)
            self.reply(buf.getvalue(),'image/jpeg')
        except (OSError,subprocess.SubprocessError):self.send_error(503)
    def do_POST(self):
        host=self.headers.get('Host')
        if host not in hosts or self.headers.get('Origin')!='http://'+host or self.path!='/input' or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=100:return self.send_error(400)
            data=json.loads(self.rfile.read(size))
            with lock:
                if data=='home':
                    if not focused():device('shell','am','start','-n',f'{package}/.MainActivity')
                    elif focused():device('shell','input','tap',70,1510)
                elif not focused():return self.send_error(409)
                elif data=='back':device('shell','input','keyevent',4)
                elif isinstance(data,list) and len(data)==4 and all(type(v)==int for v in data):
                    x,y,u,v=data
                    if not (0<=x<720 and 0<=u<720 and 45<=y<1555 and 45<=v<1555):return self.send_error(400)
                    if abs(x-u)+abs(y-v)<14:device('shell','input','tap',x,y)
                    else:device('shell','input','swipe',x,y,u,v,330)
                else:return self.send_error(400)
            self.reply(b'ok')
        except (ValueError,subprocess.SubprocessError):self.send_error(400)
ThreadingHTTPServer(('127.0.0.1',port),Preview).serve_forever()
