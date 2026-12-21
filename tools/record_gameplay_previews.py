#!/usr/bin/env python3
"""Regenerate web/gameplay-previews/<game>.webm for every GameplayLab prototype.

Requirements: a Chrome/Chromium running with --remote-debugging-port=29229
(already open on the target page is fine), and the site served locally
(e.g. `node tools/serve.mjs` or any static server on public/).

Usage: python3 tools/record_gameplay_previews.py [port] [base_url]
"""
import asyncio, json, sys, requests, websockets, base64, os

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 29229
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:5174'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'gameplay-previews')
SECONDS = 6.5

async def main():
    pages = requests.get(f'http://localhost:{PORT}/json/list', timeout=3).json()
    page = next(x for x in pages if x.get('type') == 'page')
    mid = 0
    async with websockets.connect(page['webSocketDebuggerUrl'], max_size=100_000_000) as ws:
        async def send(method, params=None):
            nonlocal mid
            mid += 1
            await ws.send(json.dumps({'id': mid, 'method': method, 'params': params or {}}))
            return mid
        async def wait_for(i, timeout=60):
            end = asyncio.get_event_loop().time() + timeout
            while asyncio.get_event_loop().time() < end:
                msg = json.loads(await asyncio.wait_for(ws.recv(), timeout=max(.1, end - asyncio.get_event_loop().time())))
                if msg.get('id') == i:
                    return msg
            raise TimeoutError(i)
        await send('Runtime.enable')
        rid = await send('Page.navigate', {'url': BASE + '/?record=1#/gameplay'})
        await wait_for(rid)
        await asyncio.sleep(4)
        rid = await send('Runtime.evaluate', {'expression': 'GameplayLab.games.map(g=>g.id)', 'returnByValue': True})
        res = await wait_for(rid)
        games = res['result']['result']['value']
        os.makedirs(OUT, exist_ok=True)
        for game in games:
            expr = """(async()=>{
              const id=%s;
              const g=GameplayLab.create(id);
              const cv=document.createElement('canvas');
              cv.width=320; cv.height=180;
              const ctx=cv.getContext('2d');
              const wu=GameplayLab.emptyInput(); wu.auto=true;
              for(let i=0;i<100;i++){ g.update(1/60,wu); g.draw(ctx); }
              const stream=cv.captureStream(30);
              let mime='video/webm;codecs=vp9';
              if(!MediaRecorder.isTypeSupported(mime)) mime='video/webm';
              const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:450000});
              const chunks=[];
              rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
              rec.start(250);
              const inp=GameplayLab.emptyInput(); inp.auto=true;
              const t0=performance.now();
              await new Promise(res=>{
                function frame(){
                  g.update(1/60,inp);
                  g.draw(ctx);
                  if(performance.now()-t0 < %d) requestAnimationFrame(frame);
                  else res();
                }
                frame();
              });
              rec.stop();
              await new Promise(r=>rec.onstop=r);
              const blob=new Blob(chunks,{type:'video/webm'});
              const bytes=new Uint8Array(await blob.arrayBuffer());
              let bin='';
              for(let i=0;i<bytes.length;i+=0x8000) bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
              return {b64:btoa(bin),size:bytes.length};
            })()""" % (json.dumps(game), int(SECONDS * 1000))
            rid = await send('Runtime.evaluate', {'expression': expr, 'awaitPromise': True, 'returnByValue': True})
            res = await wait_for(rid)
            val = res.get('result', {}).get('result', {}).get('value')
            if not val:
                print(game, 'FAILED')
                continue
            open(os.path.join(OUT, game + '.webm'), 'wb').write(base64.b64decode(val['b64']))
            print(game, val['size'], 'bytes')

    # transcode mp4 fallbacks for Safari (needs ffmpeg on PATH)
    import subprocess, shutil
    if shutil.which('ffmpeg'):
        for game in games:
            webm = os.path.join(OUT, game + '.webm')
            mp4 = os.path.join(OUT, game + '.mp4')
            if os.path.exists(webm):
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264',
                                '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p',
                                '-movflags', '+faststart', '-an', mp4], check=False)
        print('mp4 fallbacks transcoded')
    else:
        print('ffmpeg not found — webm only, transcode mp4 fallbacks manually for Safari')

asyncio.run(main())
