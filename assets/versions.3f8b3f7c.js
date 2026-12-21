
(()=>{
 const d=document.querySelector('dialog[data-bav="1"]');
 if(!d||typeof d.showModal!=='function')return;
 const root=d.closest('.ea-separate-card'),q=(s,r=d)=>r.querySelector(s),all=(s,r=d)=>[...r.querySelectorAll(s)];
 const paid=q('a.btn-ea-cta',root),start=q('a.pass-link',root);
 if(!paid||!start||!paid.href)return;
 const en=document.documentElement.lang.startsWith('en'),tr=(ru,eng)=>en?eng:ru;
 const items=all('[data-member]'),plans=all('[data-plan]'),current=+d.dataset.current;
 const me=items.find(li=>li.dataset.member===d.dataset.slug),here=me?.dataset.member;
 if(!me||!plans.some(b=>+b.dataset.plan===current))return;
 const plural=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
 const games=(n,gen=false)=>n+' '+tr(plural(n,gen?'игры':'игра',gen?'игр':'игры','игр'),n===1?'game':'games');
 const mods=n=>tr('Моды для '+games(n,true),'Mods for '+games(n));
 const money=n=>n+tr(' ₽/мес',' RUB/mo');
 const count=tier=>items.filter(x=>+x.dataset.min<=tier).length;
 const text=(s,v,r=d)=>{q(s,r).textContent=v};
 const node=(tag,t)=>{const el=document.createElement(tag);if(t)el.textContent=t;return el};
 const link=paid.cloneNode(false),placeholder=q('.ba-checkout');
 link.removeAttribute('id');link.className='ba-go';link.replaceChildren(...placeholder.childNodes);placeholder.replaceWith(link);
 const back=q('[data-ba=back]'),close=q('.bv-close'),cover=q('.ba-hero'),scope=q('.ba-scroll');
 const sigil=document.querySelector('.abc-sign svg'),brand=document.querySelector('.abc-sign .jacket-title');
 const title=(brand?.innerText||q('.ba-emblem span').textContent).trim().replace(/\s+/g,' ');
 text('.ba-copy strong',title);
 if(sigil){q('.ba-emblem').prepend(sigil.cloneNode(true));q('span',me).prepend(sigil.cloneNode(true))}
 me.classList.add('ba-mine');
 const tabs=q('.ba-tabs');
 for(const plan of plans){
   const tab=node('button',money(plan.dataset.plan));tab.type='button';
   tab.dataset.baTier=plan.dataset.plan;tab.setAttribute('aria-label',plan.dataset.title+' · '+tab.textContent);
   tabs.append(tab);
 }
 const features=q('.ba-features');
 for(const tab of all('.ex-tab',root)){
   const label=q('.ex-short',tab),stat=q('.ex-stat',tab),icon=q('.ex-glyph',tab);
   if(!label||!stat||!icon)continue;
   const part=node('div'),copy=node('div');
   copy.append(node('b',tab.dataset.benefit||label.textContent),node('small',tab.dataset.detail||stat.textContent));
   part.append(icon.cloneNode(true),copy);features.append(part);
 }
 const benefit=document.querySelector('.jacket-benefit')?.textContent.trim();
 if(!features.children.length&&benefit)features.append(node('p',benefit));
 features.hidden=!features.children.length;
 const entry=tr('Подписки Boosty','Boosty plans');
 start.textContent=entry+' →';start.setAttribute('aria-haspopup','dialog');
 const shelf=q('.bv-shelf',root),hint=q('.bv-hint span',root);
 let selected=current,usable=current,once=false,view='mod',stack=[],lastSet='';
 function outer(){
   paid.dataset.payment=once?'post':'subscription';
   paid.title=once?tr('Выберите разовую покупку поста на Boosty','Choose a one-time purchase on Boosty'):
     tr('Выберите подписку в посте на Boosty','Choose a subscription on Boosty');
   if(hint){
     const tip=q('.dest-copy small',paid);
     text('[data-boosty-label]',once?tr('Купить пост','Buy this post'):tip?tr('На Boosty','View on Boosty'):tr('На Boosty ↗','Open Boosty ↗'),paid);
     if(tip)tip.textContent=once?tr('Разовая покупка','One-time purchase'):tr('Подписка или пост','Subscribe or buy post');
     for(const b of all('[data-billing]',root)){
       b.disabled=false;b.setAttribute('aria-pressed',String((b.dataset.billing==='once')===once));
     }
     hint.textContent=once?tr('Только этот пост. Без подписки.','This post only. No subscription.'):
        (tr('Моды для ','Mods for ')+games(count(current),true)+tr(' на месяц',' per month'));
   }
   if(shelf){
     const n=count(current);
     shelf.hidden=n<=1||!q('[data-preview]',shelf);
     if(!shelf.hidden){
       text('h3',tr('Моды ещё для '+games(n-1,true),'Mods for '+(n-1)+' more '+(n===2?'game':'games')),shelf);
       text('[data-all-games]',tr(plural(n,'Все игры','Все '+games(n),'Все '+games(n)),'All '+games(n))+' →',shelf);
     }
   }
 }
 function paint(){
   const plan=plans.find(x=>+x.dataset.plan===selected),allowed=selected>=current;
   const n=count(selected),post=once&&view==='mod',cost=post?d.dataset.single+tr(' ₽ разово',' RUB once'):money(selected);
   d.dataset.view=view;
   q('.ba-top').hidden=view==='mod';cover.hidden=view==='games';
   const heading=q('.ba-top h2');heading.textContent=heading.dataset[view]||entry;
   for(const pane of all('[data-pane]'))pane.hidden=pane.dataset.pane!==view;
   for(const p of plans){
     p.setAttribute('aria-pressed',String(p===plan));
     text('[data-size]',mods(count(+p.dataset.plan))+'.',p);
   }
   for(const p of tabs.children)p.setAttribute('aria-pressed',String(+p.dataset.baTier===selected));
   for(const op of ['sub','post'])q('[data-ba='+op+']').setAttribute('aria-pressed',String((op==='post')===once));
   const amount=q('[data-month]');
   amount.firstChild.nodeValue=usable+tr(' ₽',' RUB');
   text('[data-in-plan]',mods(count(usable)));
   text('.ba-index b',n);
   text('[data-total]',games(n));
   text('[data-pane=games] h3',plan.dataset.title);
   text('.ba-lead',plan.dataset.info);
   const status=q('.ba-state');status.classList.toggle('ba-excluded',!allowed);
   status.textContent=allowed?tr('✓ «'+title+'» входит в тариф','✓ '+title+' is included'):
     tr('«'+title+'» доступен от '+money(current),title+' requires '+money(current)+' or higher');
   const previews=[];
   for(const item of items){
     item.hidden=+item.dataset.min>selected;
     if(!item.hidden&&item!==me&&q('img',item)&&previews.length<4)previews.push(item);
   }
   const key=previews.map(x=>x.dataset.member).join(',');
   if(view==='mod'&&lastSet!==key){
     lastSet=key;
     q('.ba-previews').replaceChildren(...previews.map(item=>{
       const img=q('img',item).cloneNode();img.alt=q('span',item).textContent;return img;
     }));
   }
   q('.ba-shelf').hidden=!previews.length;
   text('[data-count]',tr(plural(n,'Все игры','Все '+games(n),'Все '+games(n)),'All '+games(n)));
   text('.ba-summary b',!allowed?tr('Нужен другой тариф','Choose a different plan'):
      post?tr('Разовая покупка','Single post'):view==='games'?cost:plan.dataset.title);
   text('.ba-summary small',!allowed?tr('Этот мод от ','Plans from ')+money(current):
      post?cost:view==='games'?tr('Выберите тариф на Boosty','Select this plan on Boosty'):cost+' · '+games(n));
   const include=q('[data-ba=include]');
   include.hidden=allowed;include.textContent=tr('Выбрать за ','Choose ')+money(current);
   link.hidden=!allowed;
   link.dataset.payment=post?'post':'subscription';
   link.dataset.trackTier=post?paid.dataset.trackTier:'ea_box_'+selected;
   if(allowed)link.href=paid.href;else link.removeAttribute('href');
   text('span',post?tr('Купить пост на Boosty','Buy post on Boosty'):tr('Перейти на Boosty','Open Boosty'),link);
 }
 function refresh(){
   const now=Date.now();
   if(!d.isConnected||!paid.isConnected||root.hidden||root.dataset.eaPending||
      !(+me.dataset.until>now)||!(+root.dataset.eaSeparateUntil>now)){
     if(d.open)d.close();
     link.removeAttribute('href');clearInterval(timer);
     if(d.isConnected&&root.dataset.eaSeparateUntil&&+root.dataset.eaSeparateUntil<=now){
       const note=node('div',root.dataset.eaNotice);note.className='ea-separate-body';
       root.replaceChildren(note);root.dataset.eaPending='1';delete root.dataset.eaSeparateUntil;
       document.getElementById('post-download-bar')?.remove();
     }
     return false;
   }
   for(let i=items.length-1;i>=0;i--){
     const li=items[i];if(+li.dataset.until>now)continue;
     for(const el of all('[data-preview]',root))if(el.dataset.preview===li.dataset.member)el.remove();
     items.splice(i,1);li.remove();
   }
   outer();if(d.open)paint();return true;
 }
 function show(next,preview){
   view=next;
   if(view==='mod')selected=usable;
   if(view!=='games'&&!q('img',cover)){
     const tile=q('img',me)?.getAttribute('src'),local=document.querySelector('.game-cover-img')?.getAttribute('src');
     const art=cover.dataset.artSrc||local||tile;
     if(art){
       const img=new Image(),fallback=local&&local!==art?local:tile;
       img.alt='';
       if(fallback&&fallback!==art)img.dataset.fallback=fallback;
       cover.prepend(img);img.src=art;
     }
   }
   paint();
   if(!d.open)d.showModal();
   (view==='mod'?close:back).focus({preventScroll:true});
   scope.scrollTop=0;q('ul').scrollTop=0;
   for(const item of items)item.classList.toggle('bv-selected',item.dataset.member===preview);
   const chosen=q('li.bv-selected:not([hidden])');if(chosen)chosen.scrollIntoView({block:'nearest'});
 }
 function goBack(){if(stack.length)show(stack.pop());else d.close()}
 const timer=setInterval(refresh,30000);
 if(!refresh())return;
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pageshow',refresh);
 d.addEventListener('cancel',e=>{e.preventDefault();goBack()});
 d.addEventListener('close',()=>{if(!d.open){selected=usable;outer()}});
 function valid(e){
   if(!refresh()){e.preventDefault();e.stopImmediatePropagation();return false}
   return true;
 }
 for(const event of ['click','auxclick'])root.addEventListener(event,e=>{
   if(e.target.closest('a')&&!valid(e))return;
   if(link.contains(e.target)&&selected<current){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 root.addEventListener('click',e=>{
   if(e.target===d){d.close();return}
   const target=e.target.closest('button,a');
   if(!target||target===paid||target===link||!valid(e))return;
   const data=target.dataset,op=data.ba,price=+(data.plan||data.baTier);
   if(data.billing){once=data.billing==='once';usable=selected=current;outer();return}
   if(target===start||target.matches('[data-preview],[data-all-games]')){
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();stack=[];
     const shelfEntry=target!==start;
     if(shelfEntry){selected=usable=current;once=false}
     show(shelfEntry?'games':'mod',data.preview);return;
   }
   if(!d.contains(target))return;
   if(op==='close'){d.close();return}
   if(op==='back'){goBack();return}
   if(op==='plans'||op==='games'){stack.push(view);show(op);return}
   if(op==='post'||op==='sub')once=op==='post';
   if(op==='include'||price){
     selected=price||current;
     if(selected>=current){usable=selected;once=false}
     q('ul').scrollTop=0;
   }
   paint();
   if(op==='include')link.focus({preventScroll:true});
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
