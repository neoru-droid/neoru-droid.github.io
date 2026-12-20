
;(()=>{
 const panel=document.querySelector("details#member-updates");
 if(!panel)return;
 const find=s=>panel.querySelector(s),hub=panel.closest(".boosty-hub");
 const plan=find("select"),grid=find(".member-grid"),more=find(".member-more");
 const en=panel.lang==="en",week=604800000;
 const text=(ru,eng)=>en?eng:ru;
 const el=(tag,copy="")=>{const n=document.createElement(tag);n.textContent=copy;return n};
 let mode="all",expanded=false,timeout;
 function card(a,saved){
  const d=a.dataset,slug=d.trackSlug,title=a.querySelector("strong").textContent;
  const row=el("div"),link=el("a"),copy=el("div"),star=el("button");
  link.href=a.getAttribute("href");
  Object.assign(link.dataset,{trackGoal:"view_member_game",trackSlug:slug,trackLang:panel.lang,trackTier:d.trackTier});
  const image=a.querySelector("img").cloneNode(false);
  copy.append(el("strong",title),el("small",a.querySelector("small").textContent.split(" · ")[0]+text(" · План открытия "," · Planned release ")+d.opening));
  if(d.update)copy.append(el("span",d.update));
  link.append(image,copy);
  star.type="button";star.dataset.favSlug=slug;
  star.setAttribute("aria-label",text("Мои игры. ","My games. ")+title);
  star.setAttribute("aria-pressed",String(saved));star.textContent="★";
  row.className="member-row";row.append(link,star);
  return row;
 }
 function draw(){
  clearTimeout(timeout);
  const now=Date.now(),end=a=>+a.dataset.pass,start=a=>+a.dataset.started||0;
  const items=[...hub.querySelectorAll(".pass-grid a[data-pass]")].filter(a=>end(a)>now);
  panel.hidden=false;
  if(!panel.open){grid.replaceChildren();return}
  const fav=new Set([...document.querySelectorAll('article[data-saved="1"]')].map(a=>a.dataset.slug));
  const available=items.filter(a=>plan.value!=="standard"||a.closest(".pass-group").dataset.group==="standard");
  const rows=available.filter(a=>mode==="recent"?start(a)>now-week&&start(a)<=now:mode==="soon"?end(a)<=now+week:
    mode==="saved"?fav.has(a.dataset.trackSlug):true)
   .sort((a,b)=>mode==="soon"?end(a)-end(b):start(b)-start(a)||end(a)-end(b));
  const focus=grid.contains(document.activeElement)&&document.activeElement.dataset.favSlug;
  const msg=mode==="soon"?text("План открытия на 7 дней","Planned openings in 7 days"):
   mode==="recent"?text("За последние 7 дней","In the last 7 days"):text("В раннем доступе","In early access");
  find(".member-count").textContent=rows.length?msg+" · "+rows.length:mode==="saved"?
   text("В этом списке пока нет отмеченных игр. Добавьте игру звёздочкой.","No starred games in this list yet. Use a star to add one."):
   text("Подходящих игр пока нет. Проверьте другой период или уровень.","No matches yet. Try another period or plan.");
  if(!available.length){
   find(".member-count").textContent=text("На этом уровне сейчас нет игр в раннем доступе. За обновлениями можно следить бесплатно.",
     "This plan has no games in early access right now. You can follow updates for free.");
  }
  grid.replaceChildren(...rows.slice(0,expanded?rows.length:4).map(a=>card(a,fav.has(a.dataset.trackSlug))));
  if(!rows.length){
   const browse=el("a",text("Открыть каталог →","Browse games →"));
   browse.href="#catalog-grid";grid.append(browse);
  }
  more.hidden=expanded||rows.length<=4;
  if(focus){
   const target=[...grid.querySelectorAll("button")].find(b=>b.dataset.favSlug===focus);
   (target||find('[aria-pressed="true"][data-window]')).focus({preventScroll:true});
  }
  const boundaries=items.flatMap(a=>[end(a),end(a)-week,start(a)+week]).filter(t=>t>now);
  timeout=setTimeout(draw,Math.min(3600000,...boundaries.map(t=>t-now+50)));
 }
 function openLink(){
  if(location.hash!=="#member-updates")return;
  panel.open=true;draw();
  if(!panel.hidden)panel.scrollIntoView({block:"start"});
 }
 plan.onchange=()=>{expanded=false;draw()};
 for(const b of panel.querySelectorAll("[data-window]"))b.onclick=()=>{
  mode=b.dataset.window;expanded=false;
  panel.querySelectorAll("[data-window]").forEach(n=>n.setAttribute("aria-pressed",String(n===b)));
  draw();
 };
 more.onclick=()=>{expanded=true;draw();grid.querySelectorAll("a")[4]?.focus()};
 panel.ontoggle=draw;
 document.addEventListener("click",e=>{
  if(e.target.closest?.("[data-fav-slug]")&&panel.open)setTimeout(draw,0);
 });
 document.addEventListener("ea-expired",draw);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)draw()});
 window.addEventListener("hashchange",openLink);
 window.addEventListener("pageshow",draw);
 draw();openLink();
})();
