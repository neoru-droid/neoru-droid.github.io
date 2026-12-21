
(()=>{
 const dialog=document.querySelector("dialog.game-finder");
 const root=dialog||document.querySelector(".report-search");
 if(!root)return;
 const en=document.documentElement.lang.startsWith("en"),field=root.querySelector("input");
 const message=root.querySelector('[role="status"]'),list=root.querySelector(".find-list");
 const normalize=s=>s.toLowerCase().replace(/ё/g,"е").replace(/[^a-z0-9а-я]/gi,"");
 const gamePath=/^(games\/[a-z0-9_-]+\/|poe2\/)(#file-reports)?$/;
 const say=(ru,eng)=>{message.textContent=en?eng:ru};
 let request,version=0;
 function add(parent,tag,text){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node
 }
 async function show(){
  const stamp=++version,raw=field.value.trim().toLowerCase(),needle=normalize(raw);
  list.replaceChildren();message.textContent="";
  if(!dialog&&!raw)return;
  const digest=!dialog&&/^[a-f0-9]{64}$/.test(raw);
  if(!dialog&&!digest&&(/^[a-f0-9]{12,}$/.test(raw)||raw.length===64&&!raw.includes(".")&&!raw.includes(" "))){
   say("Для сверки нужен полный SHA-256 из 64 символов от 0 до 9 и от a до f.","Enter the complete SHA-256 with 64 characters from 0 to 9 and a to f.");return
  }
  say("Загрузка…","Loading…");
  try{
   if(!request)request=(async url=>{
 for(let i=0;i<2;i++){
  try{
   const signal=globalThis.AbortSignal?.timeout?.(i?8000:5000);
   const r=await fetch(url,{mode:"same-origin",credentials:"omit",signal});
   if(r.ok)return await r.json();
   if(i||![408,502,503,504].includes(r.status))throw Error("HTTP "+r.status)
  }catch(e){
   if(i||!["AbortError","TimeoutError","TypeError"].includes(e.name))throw e
  }
  await new Promise(done=>setTimeout(done,250))
 }
})(root.dataset.index);
   const rows=await request;
   if(stamp!==version)return;
   const matches=rows.filter(r=>{
    if(!gamePath.test(r.path)||dialog&&location.pathname.endsWith("/"+r.path))return false;
    if(digest)return r.sha===raw;
    if(raw&&!needle)return false;
    return normalize(r.title).includes(needle)||(dialog?normalize(r.aliases||""):normalize(r.file)).includes(needle)
   });
   if(!matches.length){
    if(digest)say("Такого SHA-256 в опубликованных отчётах нет. Проверьте версию архива.","No matching SHA-256 in the listed reports. Check your archive version.");
    else say("Ничего не найдено. Проверьте название.","No matches. Check the spelling.");
    return
   }
   if(digest)say("SHA-256 совпадает. Проверьте результат сканирования.","SHA-256 matches. Review the scan result.");
   else say("Найдено "+matches.length,"Results "+matches.length);
   for(const r of matches){
    const a=add(list,"a","");a.href=(dialog?"../../":"../")+r.path;
    add(a,"b",r.title);
    if(!dialog){
     add(a,"span",r.file);
     const flags=r.flags?(en?"Flagged":"Срабатывания"):"VirusTotal";
     const when=r.date?(en?r.date:r.date.split("-").reverse().join(".")):"";
     add(a,"small",flags+" "+r.flags+"/"+r.total+(when?" · "+when:"")).classList.toggle("flag",!!r.flags);
     if(r.other)add(a,"small",en?"A separate file has a warning.":"Есть предупреждение по другому файлу.").className="flag";
    }
   }
   list.scrollTop=0
  }catch{
   request=null;
   if(stamp===version)say("Список недоступен. Откройте страницу игры через каталог.","List unavailable. Open the game from the catalogue.")
  }
 }
 field.addEventListener("input",show);
 field.addEventListener("keydown",event=>{
  if(event.isComposing||event.key==="Enter"&&!field.value.trim())return;
  if(event.key==="ArrowDown"||event.key==="Enter"&&list.children.length){
   event.preventDefault();const link=list.firstElementChild;
   if(link)event.key==="Enter"&&list.children.length===1?link.click():link.focus()
  }
 });
 if(!dialog){root.hidden=false;return}
 if(!dialog.showModal)return;
 document.querySelectorAll(".switch-game,.phone-search").forEach(button=>{
  button.hidden=false;
  button.addEventListener("click",()=>{
   const menu=button.closest("details");
   if(menu){menu.open=false;menu.querySelector("summary").focus()}
   const quick=document.querySelector(".quick-sections[open]");
   if(quick)quick.open=false;
   field.value="";dialog.showModal();field.focus();show()
  })
 });
 dialog.addEventListener("close",()=>{version++;list.replaceChildren()})
})();

(()=>{
 const button=document.querySelector("button.phone-sections"),sheet=document.getElementById("phone-sections");
 if(!button||!sheet?.showModal)return;
 button.hidden=false;
 button.addEventListener("click",()=>sheet.showModal());
 sheet.addEventListener("click",event=>{
  if(event.target.closest("a"))sheet.close();
  if(event.target.closest(".phone-switch")){
   sheet.close();
   document.querySelector(".breadcrumb-bar .switch-game")?.click()
  }
  if(event.target===sheet){
   const b=sheet.getBoundingClientRect();
   if(event.clientY<b.top||event.clientX<b.left||event.clientX>b.right)sheet.close()
  }
 });
 const wide=matchMedia("(min-width:861px)");
 wide.addEventListener?.("change",()=>{if(wide.matches&&sheet.open)sheet.close()});
})();

;(()=>{
 const limited=document.querySelector('.nc-poster[data-nc-until]');
 if(limited){
   const retire=()=>{
     const ms=Number(limited.dataset.ncUntil)-Date.now();
     if(ms>0){setTimeout(retire,Math.min(ms,2147483647));return}
     for(const item of document.querySelectorAll('.nc-poster[data-nc-until]'))item.setAttribute('data-retired','1');
   };
   retire();
 }
 const box=document.querySelector('.abc-visual');
 if(!box)return;
 const film=box.querySelector('.abc-film'),link=box.querySelector('.abc-open'),screen=link.querySelector('img');
 const buttons=[...film.querySelectorAll('button')];
 const poster=film.querySelector('.nc-poster');
 let active=buttons[0];
 function select(button){
   active=button;
   box.querySelector('.jacket-scene>.nc-poster')?.remove();
   if(button.dataset.frame==='cover'&&poster)link.after(poster.cloneNode(true));
   for(const el of buttons)el.setAttribute('aria-pressed',String(el===button));
   const text=button.getAttribute('aria-label');
   screen.alt=text;link.setAttribute('aria-label',box.dataset.enlarge+' · '+text);
   screen.dataset.fallback=button.dataset.frame==='cover'?button.dataset.small:buttons.at(-1).dataset.small;
   screen.src=button.dataset.frame==='cover'?button.dataset.large:button.dataset.small;
 }
 film.addEventListener('click',e=>{const target=e.target.closest('button');if(target)select(target)});
 film.hidden=false;
 if(typeof HTMLDialogElement==='undefined')return;
 link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();
   const dialog=document.createElement('dialog'),row=document.createElement('div'),image=new Image(),close=document.createElement('button');
   dialog.className='abc-preview';dialog.setAttribute('aria-label',screen.alt);
   close.type='button';close.setAttribute('aria-label',document.documentElement.lang.startsWith('en')?'Close':'Закрыть');
   close.textContent='×';row.append(screen.alt,close);
   image.alt=screen.alt;image.onerror=()=>{image.onerror=null;image.src=screen.currentSrc||screen.src};image.src=active.dataset.large;
   dialog.append(row);
   if(active.dataset.frame==='cover'&&poster){
     const holder=document.createElement('section');
     holder.className='nc-large';
     holder.append(image,poster.cloneNode(true));dialog.append(holder);
   }else dialog.append(image);
   document.body.append(dialog);
   dialog.addEventListener('close',()=>{dialog.remove();link.focus({preventScroll:true})},{once:true});
   dialog.addEventListener('click',ev=>{if(ev.target===dialog||ev.target===close)dialog.close()});
   dialog.showModal();
 });
})();
