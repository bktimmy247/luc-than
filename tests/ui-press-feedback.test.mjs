import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const src=read('src/ui/folded/ui-press-body.html').replace(/^<script[^>]*>\n|\n<\/script>\n$/g,'');

function harness({ reduced=false }={}) {
  const doc=new Map(), win=new Map(), timers=new Map(), frames=[], layers=new Set();
  let next=0;
  function container(rect) {
    return {
      ...rect,
      append(layer){ layer.parent=this; layers.add(layer); },
      getBoundingClientRect:()=>rect
    };
  }
  const body=container({});
  const dialog=container({left:45,top:50,width:300,height:400,offsetWidth:300,offsetHeight:400,
    clientLeft:2,clientTop:2,scrollLeft:0,scrollTop:25,open:true});
  const native={ left:65,top:90,width:60,height:42,right:125,bottom:132 };
  function button({modal=false,disabled=false}={}) {
    return {
      isConnected:true,
      matches:selector=>disabled && selector.includes(':disabled'),
      closest:selector=>selector==='dialog[open]' && modal ? dialog : null,
      getBoundingClientRect:()=>native,
      getClientRects:()=>[native],
    };
  }
  const document={
    body, hidden:false, addEventListener:(type,callback)=>doc.set(type,callback),
    createElement(){
      const attrs=new Map(), classes=new Set(), events=new Map();
      return {attrs,classes,events,style:{},classList:{add:name=>classes.add(name)},
        addEventListener:(type,fn)=>events.set(type,fn),setAttribute:(n,v)=>attrs.set(n,v),
        remove(){layers.delete(this);}};
    }
  };
  vm.runInNewContext(src,{
    document, window:{
      matchMedia:()=>({matches:reduced}),addEventListener:(type,callback,options)=>win.set(type,{callback,options}),
    }, innerWidth:390, innerHeight:844,
    getComputedStyle:()=>({position:'absolute',visibility:'visible',borderRadius:'12px'}),
    requestAnimationFrame:callback=>frames.push(callback),
    setTimeout(callback,ms){const id=++next;timers.set(id,{callback,ms});return id;},
    clearTimeout:id=>timers.delete(id),
  });
  const target=button();
  function event(type,more={}){
    const e={pointerId:4,button:0,isPrimary:true,isTrusted:true,clientX:95,clientY:111,
      target:{closest:()=>target},...more};
    doc.get(type)(e);
  }
  return {body,dialog,button,layers,timers,frames,win,event,one:()=>Array.from(layers)[0]};
}

test('press paint is shared once across both generated documents and pointer transparent',()=>{
  for(const file of ['index.html','battle.html']){
    assert.ok(existsSync('dist/'+file),'run npm run build before integration tests');
    const doc=read('dist/'+file);
    for(const id of ['hv-ui-press-css','hv-ui-press-js']) {
      assert.equal(doc.split('id="'+id+'"').length,2,file+' '+id+' should occur once');
    }
  }
  const css=read('src/ui/folded/ui-press-head.html');
  assert.match(css,/pointer-events:none!important/);
  assert.match(css,/hvUiPressRelease \.18s/);
  assert.match(css,/prefers-reduced-motion:reduce/);
});

test('trusted presses add a noninteractive overlay, release and leave no timer',()=>{
  const h=harness();
  h.event('pointerdown',{isTrusted:false});
  assert.equal(h.layers.size,0);
  h.event('pointerdown');
  assert.equal(h.one().parent,h.body);
  assert.equal(h.one().attrs.get('aria-hidden'),'true');
  assert.equal(h.one().style.left,'65px');
  assert.equal(h.one().style.borderRadius,'12px');
  assert.equal(h.win.get('blur').options.capture,undefined,'child input blur must not end a fresh pointer press');
  h.event('pointerup');
  assert.ok(h.one().classes.has('is-releasing'));
  assert.equal(h.timers.size,1);
  h.one().events.get('animationend')({animationName:'hvUiPressRelease'});
  assert.equal(h.layers.size,0);
  assert.equal(h.timers.size,0);
});

test('native dialog gets the overlay inside its top layer and keyboard focus is not changed',()=>{
  const h=harness();
  const control=h.button({modal:true});
  const el={closest:()=>control};
  h.event('keydown',{key:'Enter',target:el});
  assert.equal(h.one().parent,h.dialog);
  assert.equal(h.one().style.left,'18px');
  assert.equal(h.one().style.top,'63px');
  h.event('keyup',{key:'Enter'});
  assert.ok(h.one().classes.has('is-releasing'));
  h.dialog.open=false;
  h.event('click',{target:el});
  h.frames[0]();
  assert.equal(h.layers.size,0);
  assert.equal(h.timers.size,0);
});

test('drag, scroll, pointer cancellation and reduced motion do not leak feedback',()=>{
  const h=harness();
  for(const [kind,extra] of [['pointermove',{clientX:115}],['pointercancel',{}],['scroll',{}]]){
    h.event('pointerdown');
    assert.equal(h.layers.size,1);
    h.event(kind,extra);
    assert.equal(h.layers.size,0,kind);
  }
  h.event('pointerdown',{target:{closest:()=>h.button({disabled:true})}});
  assert.equal(h.layers.size,0);
  const low=harness({reduced:true});
  low.event('pointerdown');
  low.event('pointerup');
  assert.equal(low.layers.size,0);
  assert.equal(low.timers.size,0);
});
