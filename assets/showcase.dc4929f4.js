
(function(){
'use strict';
const doc=document,one=s=>doc.querySelector(s),all=s=>Array.from(doc.querySelectorAll(s));
const root=one('[data-showcase]');if(!root)return;
const en=doc.documentElement.lang.startsWith('en');
const rail=one('.gallery-viewer .shots-grid'),stage=one('#gallery-stage-btn');
if(rail&&stage){
  const cards=Array.from(rail.querySelectorAll('.shot-card'));
  const current=()=>cards.findIndex(b=>b.getAttribute('aria-pressed')==='true');
  function reveal(){
    const b=cards[current()];if(!b)return;
    const a=rail.getBoundingClientRect(),r=b.getBoundingClientRect();
    if(r.left<a.left||r.right>a.right)rail.scrollLeft+=(r.left+r.right-a.left-a.right)/2;
    if(r.top<a.top||r.bottom>a.bottom)rail.scrollTop+=(r.top+r.bottom-a.top-a.bottom)/2;
  }

  const picker=one('#album-toggle'),viewer=one('.gallery-viewer');
  if(picker&&rail.id==='album-list'&&cards.length>1){
    const overview=()=>picker.getAttribute('aria-pressed')==='true';
    const flip=(on,focus=false)=>{
      picker.setAttribute('aria-pressed',String(on));
      picker.querySelector('span').textContent=on?(en?'Back to shot':'К кадру'):(en?'All shots':'Все кадры');
      viewer.classList.toggle('album-open',on);
      if(!on)reveal();
      if(focus){
        const target=on?(cards[current()]||cards[0]):stage;
        target.focus({preventScroll:true});
        one('#shots-section').scrollIntoView({block:'start'});
        if(on&&target.getBoundingClientRect().bottom>innerHeight)target.scrollIntoView({block:'center'});
      }
    };
    picker.hidden=false;
    picker.addEventListener('click',()=>flip(!overview(),true));
    rail.addEventListener('click',e=>{
      const item=e.target.closest('.shot-card');
      if(!item||!overview())return;
      // The base gallery zooms a second click on the active shot.
      if(item===cards[current()]){e.preventDefault();e.stopImmediatePropagation();flip(false,true);}
      else queueMicrotask(()=>flip(false,true));
    },true);
    one('#shots-section').addEventListener('keydown',e=>{
      if(overview()&&e.key==='Escape'){e.preventDefault();flip(false,true);}
    });
    all('.feature-shot,.focus-scene').forEach(a=>a.addEventListener('click',e=>{
      if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&overview())flip(false);
    },true));
  }

  const obs=new MutationObserver(reveal);
  obs.observe(rail,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
  function step(next){
    const button=one(next?'#gallery-next':'#gallery-prev');
    if(button)button.click();
  }
  one('.gallery-viewer').addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();step(e.key==='ArrowRight');
    if(rail.contains(e.target)&&cards[current()])cards[current()].focus({preventScroll:true});
  });
  let start=null;
  stage.addEventListener('touchstart',e=>{
    start=e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  stage.addEventListener('touchcancel',()=>{start=null;});
  stage.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;
    start=null;
    if(Math.abs(x)>46&&Math.abs(x)>2*Math.abs(y)){if(e.cancelable)e.preventDefault();step(x<0);}
  },{passive:false});
  all('.feature-shot,.focus-scene').forEach(a=>a.addEventListener('click',e=>{
    const i=Number(a.dataset.scene),card=cards[i];
    if(!card||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(i!==current())card.click();
    if(location.hash!==a.hash)location.hash=a.hash;
    else one('#shots-section').scrollIntoView();
    stage.focus({preventScroll:true});
  }));
}
const panel=one('.hash-check');
if(!panel)return;
const field=one('#archive-sha'),result=panel.querySelector('output');
const rows=all('#file-reports .vt-row');
function compare(){
  rows.forEach(row=>row.classList.remove('hash-match'));
  const hash=field.value.trim().toLowerCase();
  result.textContent='';result.removeAttribute('data-state');
  if(!hash)return;
  if(!/^[a-f0-9]{64}$/.test(hash)){
    result.textContent=en?'Enter exactly 64 hexadecimal characters.':'Проверьте длину и символы SHA-256. Нужно 64 знака от 0 до 9 или от a до f.';
    return;
  }
  const matches=rows.filter(row=>{
    const copy=row.querySelector('button.sha-copy-btn[data-copy]');
    return copy&&copy.dataset.copy.toLowerCase()===hash;
  });
  const names=matches.map(row=>{
    row.classList.add('hash-match');
    return row.querySelector('.vt-file-name').title;
  });
  result.dataset.state=names.length?'match':'miss';
  if(names.length){
    result.textContent=(en?'Matching ZIP · ':'Хеш совпал · ')+names.join(', ');
  }else{
    result.textContent=en?'No matching ZIP on this page. Check the version and filename.':'Такого хеша в списке нет. Сверьте имя архива и версию.';
  }
}
function clear(){field.value='';compare();}
panel.hidden=false;
field.addEventListener('input',compare);
panel.querySelector('button').addEventListener('click',()=>{clear();field.focus();});
panel.addEventListener('toggle',()=>{if(!panel.open)clear();});
window.addEventListener('pagehide',clear);
})();
