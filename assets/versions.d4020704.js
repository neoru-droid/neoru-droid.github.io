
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
       if(dialog.open)dialog.close();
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
