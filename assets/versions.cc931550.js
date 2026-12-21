
(()=>{
 const root=document.querySelector('[data-comparison=versions]');
 if(!root)return;
 const q=(s,r=root)=>r.querySelector(s),all=(s,r=root)=>[...r.querySelectorAll(s)];
 const dialog=q('.bv-dialog'),paid=q('.btn-ea-cta'),en=document.documentElement.lang.startsWith('en');
 if(!dialog||!paid)return;
 const name=q('[data-boosty-label]',paid),hint=q('.bv-hint span'),shelf=q('.bv-shelf');
 const items=all('[data-member]'),current=+dialog.dataset.current;
 const ending=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
 const games=n=>n+' '+(en?n===1?'game':'games':ending(n,'игры','игр','игр'));
 let month=true,selected=current;
 function payment(){
   paid.title=month?(en?'Choose the subscription in the Boosty post':'Выберите подписку в посте на Boosty'):
       (en?'Choose a one-time purchase in the Boosty post':'Выберите разовую покупку поста на Boosty');
   paid.dataset.payment=month?'subscription':'post';
   name.textContent=month?(en?'Open Boosty ↗':'На Boosty ↗'):(en?'Buy this post':'Купить пост');
   all('[data-billing]').forEach(x=>{x.disabled=false;x.setAttribute('aria-pressed',String((x.dataset.billing==='month')===month))});
   const n=items.filter(x=>+x.dataset.min<=current).length;
   hint.textContent=month?(en?'Mods for '+games(n)+' per month':'Моды для '+games(n)+' на месяц'):
       (en?'This post only. No subscription.':'Только этот пост. Без подписки.');
 }
 function plans(){
   const b=q('[data-plan="'+selected+'"]',dialog);
   if(!b)return;
   all('[data-plan]',dialog).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   q('h3',dialog).textContent=b.dataset.title;
   q('p',dialog).textContent=b.dataset.info;
   items.forEach(el=>{el.hidden=+el.dataset.min>selected});
   const n=items.filter(el=>!el.hidden).length;
   const includes=selected>=current;
   const status=q('[role=status]',dialog);
   status.classList.toggle('bv-excluded',!includes);
   status.textContent=includes?(en?'Includes this mod and covers '+games(n)+'.':'Этот мод входит в подписку для '+games(n)+'.'):
      (en?'This mod requires a plan from '+current+' RUB/month':'Этот мод доступен от '+current+' ₽/мес');
 }
 function refresh(){
   const now=Date.now();
   if(!dialog.isConnected){clearInterval(timer);return false}
   for(let i=items.length-1;i>=0;i--){
     const li=items[i];
     if(+li.dataset.until>now)continue;
     if(li.dataset.member===dialog.dataset.slug){
       for(const el of all("dialog[open]"))el.close();
       const card=paid.closest('.ea-separate-card'),note=document.createElement('div');
       note.className='ea-separate-body';note.textContent=card.dataset.eaNotice;
       card.replaceChildren(note);card.dataset.eaPending='1';delete card.dataset.eaSeparateUntil;
       document.getElementById('post-download-bar')?.remove();clearInterval(timer);return false;
     }
     all('[data-preview]').filter(x=>x.dataset.preview===li.dataset.member).forEach(x=>x.remove());
     li.remove();items.splice(i,1);
   }
   payment();
   if(shelf){
     const n=items.filter(li=>+li.dataset.min<=current).length;
     shelf.hidden=n<=1||!q('[data-preview]');
     if(!shelf.hidden){
       q('h3',shelf).textContent=en?'Mods for '+(n-1)+' more '+(n===2?'game':'games'):'Моды ещё для '+games(n-1);
       q('[data-all-games]').textContent=(en?'All '+games(n):n%10===1&&n%100!==11?'Все игры':'Все '+n+' '+ending(n,'игра','игры','игр'))+' →';
     }
   }
   if(dialog.open)plans();
   return true;
 }
 const timer=setInterval(refresh,30000);
 if(!refresh())return;
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 paid.addEventListener('click',e=>{if(!refresh())e.preventDefault()});
 root.addEventListener('click',e=>{
   const target=e.target.closest('button,a');
   if(!target){if(e.target===dialog)dialog.close();return}
   if(!refresh()){if(paid.contains(target))e.preventDefault();return}
   const d=target.dataset;
   if(d.billing){month=d.billing==='month';payment()}
   if(d.plan){selected=+d.plan;plans();dialog.scrollTop=0}
   if(target.matches('.bv-close'))dialog.close();
   if(target.matches('.pass-link,[data-all-games],[data-preview]')&&dialog.showModal&&!e.ctrlKey&&!e.metaKey){
     e.preventDefault();selected=current;
     const list=q('ul',dialog);
     for(const el of items){el.classList.toggle('bv-selected',el.dataset.member===d.preview);list.append(el)}
     const first=q('.bv-selected',dialog);if(first)list.prepend(first);
     plans();dialog.showModal();dialog.scrollTop=0;
   }
 });
})();

(()=>{
 const root=document.querySelector('[data-comparison] .examples');
 if(!root)return;
 const q=(s,p=root)=>p.querySelector(s),tabs=[...root.querySelectorAll('[data-example]')];
 const modal=q('.ex-dialog'),frame=q('.ex-frame'),scene=q('.ex-scene'),en=document.documentElement.lang.startsWith('en');
 if(!tabs.length||!modal.showModal)return;
 let index=0,detail=true;
 const name=()=>q('.ex-name',tabs[index]).textContent;
 function locate(box,zoom){
   const data=tabs[index].dataset,[x,y,r,b]=data.region.split(',').map(Number);
   const z=zoom?Math.min(innerWidth<680?6.1:2.55,1000/(r-x),480/(b-y)):1;
   const left=Math.max(0,Math.min(1280-1280/z,(x+r)/2-640/z));
   const top=Math.max(0,Math.min(720-720/z,(y+b)/2-360/z));
   const img=q('img',box),focus=q('.ex-focus',box);
   box.style.cssText=`--magnify:${100*z}%;--left:${-left*z/12.8}%;--top:${-top*z/7.2}%`;
   focus.style.cssText=`left:${(x-left)*z/12.8}%;top:${(y-top)*z/7.2}%;width:${(r-x)*z/12.8}%;height:${(b-y)*z/7.2}%`;
   if(img.getAttribute('src')!==data.picture||box.hidden){
     box.hidden=false;
     focus.hidden=true;
     img.style.visibility='hidden';
     img.onload=()=>{
       if(!img.naturalWidth||Math.abs(img.naturalWidth/img.naturalHeight-16/9)>.005){img.onerror();return}
       img.style.visibility='visible';
       focus.hidden=false;
     };
     img.onerror=()=>{box.hidden=true;if(modal.open)modal.close();q('details').open=true};
     img.src=data.picture;
     if(img.complete&&img.naturalWidth)img.onload();
   }
   img.alt=data.caption;
 }
 function preview(){
   scene.classList.toggle('detail',detail);
   locate(scene,detail);
   q('#ex-title').textContent=name();
   q('[data-magnify]').textContent=detail?(en?'Full image':'Весь кадр'):(en?'Close-up':'Крупный план');
 }
 function select(n){
   index=(n+tabs.length)%tabs.length;
   const data=tabs[index].dataset;
   tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===index)));
   q('.ex-how').textContent=name();
   q('h3').textContent=data.heading;
   q('.ex-free').textContent=data.free;
   q('.ex-pro').textContent=data.pro;
   frame.setAttribute('aria-label',frame.dataset.expand+' · '+name());
   locate(frame,false);
   if(modal.open)preview();
 }
 for(const [i,tab] of tabs.entries())tab.addEventListener('click',()=>select(i));
 for(const btn of modal.querySelectorAll('[data-step]')){
   btn.hidden=tabs.length<2;
   btn.addEventListener('click',()=>select(index+Number(btn.dataset.step)));
 }
 frame.addEventListener('click',()=>{detail=true;preview();modal.showModal()});
 q('[data-dismiss]').addEventListener('click',()=>modal.close());
 q('[data-magnify]').addEventListener('click',()=>{detail=!detail;preview()});
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
 root.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key)||(!modal.open&&!e.target.closest('.ex-tabs')))return;
   e.preventDefault();e.stopPropagation();
   select(index+(e.key==='ArrowRight'?1:-1));
   if(!modal.open)tabs[index].focus({preventScroll:true});
 });
 window.addEventListener('resize',()=>{if(modal.open&&modal.isConnected)preview()});
 q('img',frame).loading='lazy';
 select(0);
 q('.ex-interactive').hidden=false;
 q('.ex-details').open=false;
})();
