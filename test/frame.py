# node build.js && python3 test/frame.py [path/to/index.html]
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from ib import ARGS, ROOT

html = Path(sys.argv[1] if len(sys.argv)>1 else ROOT / 'dist/index.html').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    page = browser.new_page(viewport={'width': 640, 'height': 360})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.__NOLOOP=true')
    # Serve the built HTML in memory with test-only access to the renderer.
    url = 'http://127.0.0.1/frame.html'
    page.route(url, lambda r: r.fulfill(content_type='text/html', body=html.replace(
        'window.__ib={', 'window.__ib={gl,StaticSet,')))
    page.goto(url)
    page.evaluate('()=>{__ib.setQ(2);__ib.startGame()}')
    page.wait_for_function("__ib.G.state==='play'")
    result = page.evaluate("""()=>{
      for(let i=0;i<150;i++)__ib.tick(1/30);
      const {gl,StaticSet,G,render,cam}=__ib, proto=StaticSet.prototype;
      G.hour=15;
      Object.assign(cam,{x:120,y:5,z:250,tx:150,ty:2,tz:280});
      // Capture the real passes, including shadows, then freeze this view.
      const passes=[], draw=proto.draw;
      proto.draw=function(...args){passes.push([this,args]);return draw.apply(this,args);};
      render(1/30);
      proto.draw=draw;
      const replay=()=>{for(const [set,args] of passes)set.draw(...args);};
      // Time culling and WebGL state setup only. Skip the draw calls.
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      gl.drawElementsInstanced=()=>{};
      for(let i=0;i<200;i++)replay();
      const times=[];
      for(let i=0;i<101;i++){
        const t=performance.now();
        for(let j=0;j<100;j++)replay();
        times.push(Math.round((performance.now()-t)*10));
      }
      times.sort((a,b)=>a-b);
      let calls=0,pointers=0,chunk,set,count;
      const pointer=gl.vertexAttribPointer.bind(gl),cut=proto.cut;
      gl.vertexAttribPointer=(...a)=>{pointers++;pointer(...a);};
      proto.cut=function(c,...a){set=this;chunk=c;return count=cut.call(this,c,...a);};
      gl.drawElementsInstanced=(mode,n,type,offset,instances)=>{
        calls++;
        if(n!==set.cnt||instances!==count)throw Error('wrong draw count');
        for(let k=0;k<4;k++){
          const attr=p=>gl.getVertexAttrib(2+k,p);
          if(attr(gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)!==set.buf ||
             !attr(gl.VERTEX_ATTRIB_ARRAY_ENABLED) || attr(gl.VERTEX_ATTRIB_ARRAY_DIVISOR)!==1 ||
             attr(gl.VERTEX_ATTRIB_ARRAY_STRIDE)!==64 ||
             gl.getVertexAttribOffset(2+k,gl.VERTEX_ATTRIB_ARRAY_POINTER)!==chunk.start*64+k*16)
            throw Error('wrong instance stream');
        }
      };
      replay();
      return {calls,pointers,median_us:times[50],p95_us:times[95],error:gl.getError()};
    }""")
    browser.close()
print('static CPU setup, 200 warmup, 101 x 100 replays', result)
assert not errors, errors
assert result['calls'] > 0 and result['error'] == 0
assert result['pointers'] == 0, 'repeated vertexAttribPointer on warmed chunks'
