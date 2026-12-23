
(()=>{
"use strict";
const bar=document.querySelector('[data-browse="1"]');
if(!bar)return;
const get=s=>bar.querySelector(s), en=document.documentElement.lang.startsWith("en");
const kind=get("#browse-kind"),platform=get("#browse-platform"),sort=get("#sort-select");
const reset=get(".browse-reset"),count=get("#results-count"),query=get("#search-input");
if(!kind||!platform||!sort||!count||!reset||!query||!document.getElementById("reset-filters"))return;
const params=new URLSearchParams(location.search);
const keys={mod:"hasMod",ru:"hasRu",ct:"hasCt",save:"hasSave",enui:"hasEnUi"};
const choose=(node,value)=>{
  node.value=Array.from(node.options).some(o=>o.value===value)?value:"";
};
const active=()=>Boolean(kind.value||platform.value);
const cards=[...document.querySelectorAll("article[data-slug]")];

const normalize=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/ё/g,"е")
 .replace(/\b(ii|iii|iv|vi)\b/g,m=>({ii:2,iii:3,iv:4,vi:6})[m])
 .replace(/[^a-z0-9а-я]+/g," ").trim();
const compact=s=>s.replaceAll(" ","");
const names=new Map(),titles=[];
for(const {dataset:d} of cards){
  const title=normalize(d.title),slug=normalize(d.slug),other=normalize(d.names);
  const labels=[title,slug,other].filter(Boolean);
  const words=new Set(labels.flatMap(t=>t.split(" ")));
  for(const t of [title,slug]){
    const parts=t.split(" ");
    if(parts.length>=3&&parts.every(x=>x.length>0)){
      const abbr=parts.map(x=>/^\d+$/.test(x)?x:x[0]).join("");
      if(abbr.length>=3)labels.push(abbr);
    }
  }
  for(const key of labels.map(compact)){
    if(!names.has(key))names.set(key,new Set());
    names.get(key).add(d.slug);
  }
  titles.push({slug:d.slug,labels,words:[...words]});
}
// One insertion, deletion, substitution or adjacent transposition. Never guess a sequel number.
function typo(a,b){
  if(Math.abs(a.length-b.length)>1||b.length<4||/\d/.test(b))return false;
  if(a.length>b.length)return typo(b,a);
  let i=0;
  while(i<a.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1)||
   (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
let lastTerm,found;
function titleMatches(term){
  const q=normalize(term),key=compact(q);
  if(!key)return;
  const exact=names.get(key);
  if(exact)return exact;
  const match=titles.filter(t=>t.labels.some(l=>(" "+l+" ").includes(" "+q+" ")||
    (key.length>=3&&compact(l).includes(key))));
  if(match.length)return new Set(match.map(t=>t.slug));
  if(/^[a-zа-я]{5,40}$/.test(q)){
    const near=titles.filter(t=>t.words.some(w=>typo(q,w)));
    if(near.length===1)return new Set([near[0].slug]);
  }
}
function match(d,term){
  if(lastTerm!==term){lastTerm=term;found=titleMatches(term)}
  return found?found.has(d.slug):globalThis.__ns(d.search||d.title||"",term);
}
const allows=(list,k)=>!k||list.split(" ").includes(k==="enui"?"mod":k);
function accessFor(d,access,k){
  if(access==="free")return !d.sched&&(d.freeKinds?allows(d.freeKinds,k):d.ea==="0"&&!d.pending);
  if(access==="ea")return d.ea==="1"&&(!d.earlyKind||allows(d.earlyKind,k));
  return access==="all"||d[access]==="1";
}
function eligible(d,access,k){
  if(platform.value&&!(d.systems||"").split(" ").includes(platform.value))return false;
  if(k&&d[keys[k]]!=="1")return false;
  return accessFor(d,access,k);
}
function skip(d){
  return !eligible(d,"all",kind.value);
}
function accept(d,access){
  return accessFor(d,access,kind.value);
}

let toggle;
const shortcuts=[];
function enableCompactFilters(){
  toggle=document.createElement("button");
  toggle.className="browse-options";
  toggle.type="button";
  toggle.setAttribute("aria-controls","browse-kind browse-platform sort-select");
  const expand=open=>toggle.setAttribute("aria-expanded",String(open));
  expand(active()||sort.value!==sort.dataset.defaultSort);
  toggle.onclick=()=>{
    expand(toggle.getAttribute("aria-expanded")!=="true");
    updateRow?.(get('.chip[aria-pressed=true]')?.dataset.filter||"all",kind.value);
  };
  kind.before(toggle);
  bar.addEventListener("keydown",event=>{
    if(event.key!=="Escape"||!toggle.offsetWidth||toggle.getAttribute("aria-expanded")!=="true"||
       ![toggle,kind,platform,sort].includes(event.target))return;
    event.preventDefault();
    expand(false);
    toggle.focus({preventScroll:true});
  });
}

const hero=document.querySelector('[data-design="feature"]');
const chooseSlide=(selected)=>{
  if(!hero)return;
  for(const tab of hero.querySelectorAll('button[data-feature]')){
    const on=tab===selected;
    tab.setAttribute('aria-pressed',String(on));
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!on;
  }
  if(hero.id==='pinned-spotlight'){
    for(const card of cards){
      if(card.dataset.slug===selected.dataset.feature)card.dataset.pinned='1';
      else delete card.dataset.pinned;
    }
  }
};
// The controller re-renders the original order on every sort/filter.
function diversifyShelf(){
  const grid=document.getElementById("ea-grid");
  if(!grid||!hero)return;
  const represented=new Set([...document.querySelectorAll("[data-banner-game],.fresh-row[data-release]")]
    .map(el=>el.dataset.bannerGame||el.dataset.release));
  const pool=[...grid.children].filter(c=>c.dataset.slug&&!c.dataset.pinned);
  const limit=pool.filter(c=>!c.hidden).length;
  if(!limit||limit===pool.length)return;
  const repeats=pool.filter(c=>!c.dataset.sched&&represented.has(c.dataset.slug));
  if(!repeats.some(c=>!c.hidden))return;
  const ordered=pool.filter(c=>!repeats.includes(c)).concat(repeats);
  for(const [i,card] of ordered.entries())card.hidden=i>=limit;
  grid.append(...repeats);
}
function connectSlides(refresh){
  const syncAccess=()=>{
    const live=slug=>cards.some(node=>node.dataset.slug===slug&&node.dataset.ea==="1");
    for(const text of document.querySelectorAll('[data-banner-early]')){
      text.hidden=!live(text.dataset.bannerEarly);
    }
    for(const row of document.querySelectorAll('.fresh-row[data-access="early"]')){
      if(!live(row.dataset.release)){
        row.querySelector('.fresh-meta').textContent=en?'Update pending':'Обновление на проверке';
        const detail=row.querySelector('small');
        if(detail)detail.hidden=true;
      }
    }
  };
  syncAccess();
  document.addEventListener("ea-expired",syncAccess);
  if(!hero)return;
  const tabs=hero.querySelector('.b-switch');
  if(!tabs)return;
  tabs.hidden=false;
  tabs.onclick=event=>{
    const button=event.target.closest('button[data-feature]');
    if(!button)return;
    chooseSlide(button);
    refresh(0);
  };
}

// Filtering removes the banner and moves articles between shelves. After
// reflow keep the active input in the visual viewport, including on rotation.
let alignFrame=0;
function alignSearch(){
  if(alignFrame||document.activeElement!==query)return;
  alignFrame=requestAnimationFrame(()=>{
    alignFrame=0;
    if(document.activeElement!==query||!matchMedia("(max-width:600px),(max-height:480px) and (max-width:960px) and (pointer:coarse)").matches)return;
    const view=window.visualViewport;
    if(view&&view.scale>1.05)return;
    const box=query.getBoundingClientRect(),top=box.top-(view?.offsetTop||0);
    const inset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    if(top<inset-1||top>inset+24)bar.scrollIntoView({block:"start",behavior:"instant"});
  });
}
function scrollingRow(){
  const row=get(".filter-row"),wrap=get(".filter-row-wrap");
  if(!row||!wrap)return;
  const arrow=(step,label)=>{
    const b=document.createElement("button");
    b.type="button";b.hidden=true;b.className="browse-arrow";
    b.setAttribute("aria-label",label);b.textContent=step<0?"‹":"›";
    b.onclick=()=>row.scrollBy({left:step*Math.max(96,row.clientWidth*.72),behavior:"instant"});
    return b;
  };
  const left=arrow(-1,en?"Previous filters":"Предыдущие фильтры");
  const right=arrow(1,en?"More filters":"Ещё фильтры");
  wrap.prepend(left);wrap.append(right);
  const draw=()=>{
    const overflow=row.scrollWidth>row.clientWidth+2;
    left.hidden=right.hidden=!overflow;
    left.disabled=row.scrollLeft<2;
    right.disabled=row.scrollLeft+row.clientWidth>=row.scrollWidth-2;
  };
  const reveal=button=>{
    if(!button)return;
    const viewport=row.getBoundingClientRect(),item=button.getBoundingClientRect();
    if(item.left<viewport.left+32)row.scrollLeft+=item.left-viewport.left-32;
    else if(item.right>viewport.right-32)row.scrollLeft+=item.right-viewport.right+32;
  };
  row.addEventListener("scroll",draw,{passive:true});
  row.addEventListener("focusin",e=>reveal(e.target.closest("button")));
  window.addEventListener("resize",draw);
  document.fonts?.ready.then(draw);
  let last;
  return (access,kind)=>{
    draw();
    const key=kind||access;
    if(key!==last){
      last=key;
      if(key==="all")row.scrollLeft=0;
      else reveal([...row.querySelectorAll("button[data-filter]")].find(b=>b.dataset.filter===key));
      draw();
    }
  };
}
let updateRow;
function init(access,refresh){
  connectSlides(refresh);
  window.visualViewport?.addEventListener("resize",alignSearch);
  window.addEventListener("resize",alignSearch);
  const shortcut=document.querySelector(".phone-search");
  if(shortcut){
    shortcut.hidden=false;
    shortcut.onclick=()=>{
      const quick=document.querySelector(".quick-sections[open]");
      if(quick)quick.open=false;
      query.focus({preventScroll:true});
      bar.scrollIntoView({block:"start",behavior:"instant"});
      query.select();
    };
  }
  if(Object.hasOwn(keys,access)){
    choose(kind,access);
    if(kind.value)access="all";
  }else choose(kind,params.get("kind")||(params.get("type")==="save"?"save":""));
  choose(platform,params.get("platform"));
  for(const node of [kind,platform]){
    node.hidden=node.options.length<2;
    node.onchange=refresh;
  }
  for(const b of bar.querySelectorAll(".filter-row [data-filter]")){
    // Use the same select for shortcuts and combined filters. The old
    // exclusive filter handler must not also run for a file type.
    const value=b.dataset.filter;
    if(value==="all")b.addEventListener("click",()=>{kind.value=platform.value=""});
    if(!Object.hasOwn(keys,value))continue;
    b.hidden=![...kind.options].some(o=>o.value===value);
    if(b.hidden)continue;
    shortcuts.push(b);
    b.addEventListener("click",event=>{
      event.stopImmediatePropagation();
      kind.value=kind.value===value?"":value;
      refresh(1);
    },true);
  }
  const saved=get('[data-filter="saved"]');
  if(access==="saved"&&(!saved||saved.hidden))access="all";
  reset.onclick=()=>{document.getElementById("reset-filters")?.click();query.focus({preventScroll:true})};
  query.placeholder=en?"Search games":"Найти игру";
  const actions=document.querySelector("#empty-state .empty-actions");
  if(actions){
    recover=document.createElement("button");
    recover.type="button";recover.hidden=true;recover.className="browse-recover";
    recover.onclick=()=>{
      kind.value=platform.value="";
      get('[data-filter="all"]').click();
      query.focus({preventScroll:true});
    };
    actions.prepend(recover);
  }
  query.addEventListener("keydown",event=>{
    if(event.isComposing||!query.value.trim()||!["Enter","ArrowDown"].includes(event.key))return;
    const link=document.querySelector("#games-grid article[data-slug]:not([hidden]) .card-title-link");
    if(!link)return;
    event.preventDefault();
    link.focus({preventScroll:true});
    link.closest("article").scrollIntoView({block:"center"});
  });
  for(const c of cards){
    if(c.dataset.freeLabel){
      const note=document.createElement("div");
      note.className="browse-public";note.hidden=true;
      const desc=c.querySelector(".card-summary");
      if(desc)desc.dataset.originalCopy=desc.textContent;
      const label=document.createElement("b");
      label.textContent=en?"Free":"Бесплатно";
      const title=document.createElement("span");title.textContent=c.dataset.freeLabel;
      note.append(title,label);
      c.append(note);
    }
    const foot=c.querySelector(".card-open-foot>span");
    if(!foot||c.dataset.sched||c.dataset.pending)continue;
    if(c.dataset.ea==="0"&&c.querySelector(".open-label")){
      foot.textContent=en?"Files & installation":"Файлы и установка";
    }else if(c.dataset.ea==="1"){
      const price=foot.textContent.split(" · ").find(t=>/[₽$€]/.test(t));
      const phase=en?"Early access":"Ранний доступ";
      const dated=c.querySelector(".ea-clock")?.textContent.toLowerCase().includes(phase.toLowerCase());
      foot.textContent=price&&dated?price:phase+(price?" · "+price:"");
    }
  }
  document.addEventListener("ea-expired",()=>queueMicrotask(()=>refresh(0)));
  bar.classList.add("browse-ready");
  updateRow=scrollingRow();
  return access;
}
let recover;
function sync(n,home,access){
  // The home controller restores sort.value after init(), just before its first sync().
  if(!toggle)enableCompactFilters();
  for(const node of shortcuts)node.setAttribute("aria-pressed",String(node.dataset.filter===kind.value));
  if(active())get('[data-filter="all"]')?.setAttribute("aria-pressed","false");
  const choices=[kind,platform,sort].filter(s=>s===sort?s.value!==s.dataset.defaultSort:!!s.value);
  const label=en?"Filters":"Фильтры";
  const shortKind=({save:en?"Saves":"Сейвы",ct:".CT",mod:en?"Mods":"Моды",enui:"EN / RU",ru:"Переводы"})[kind.value];
  const display=shortKind||label;
  toggle.textContent=display+(choices.length>(shortKind?1:0)?" · "+choices.length:"");
  toggle.setAttribute("aria-label",[label,...choices.map(s=>s.selectedOptions[0].textContent)].join(", "));
  toggle.classList.toggle("selected",!!choices.length);
  sort.classList.toggle("selected",sort.value!==sort.dataset.defaultSort);
  sort.title=sort.selectedOptions[0]?.textContent||"";
  if(sort.value!==sort.dataset.defaultSort)count.dataset.order=sort.title;
  else delete count.dataset.order;
  bar.classList.toggle("has-results",!home);
  for(const node of [kind,platform])node.classList.toggle("selected",!!node.value);
  const focus=document.querySelector(".classic-focus");
  if(focus)focus.hidden=!home;
  if(home&&focus)diversifyShelf();
  reset.hidden=home;
  count.hidden=home;
  const results=document.getElementById("main-content");
  if(results)results.classList.toggle("filtered",!home);
  const term=query.value.trim();
  alignSearch();
  const freeTitle=document.querySelector("#free-shelf-title");
  if(home&&freeTitle&&document.querySelector("#games-grid [data-pending],#games-grid [data-sched]")){
    const title=freeTitle.firstChild;
    if(title?.nodeType===3)title.nodeValue=en?"More games ":"Другие игры ";
  }
  const matches=term?cards.filter(({dataset:d})=>match(d,term)):cards;
  if(recover){
    recover.hidden=!!n||!term||!matches.length;
    const hint=document.querySelector("#empty-state .empty-sub");
    if(hint){
      if(!hint.dataset.original)hint.dataset.original=hint.textContent;
      hint.textContent=recover.hidden?hint.dataset.original:(en?
        "There are matches in the catalogue. Your filters hide them.":"В каталоге есть совпадения. Их скрывают выбранные фильтры.");
    }
    if(!recover.hidden)recover.textContent=(en?"Show matches without filters":"Показать без фильтров")+" · "+matches.length;
  }
  for(const b of bar.querySelectorAll("button[data-filter]")){
    if(b.hidden)continue;
    const value=b.dataset.filter,elem=b.querySelector(".chip-count");
    if(!elem)continue;
    const type=Object.hasOwn(keys,value);
    if(!type&&!["free","ea","all","saved"].includes(value))continue;
    const scope=type?access:value,k=type?value:value==="all"?"":kind.value;
    elem.textContent=String(value==="all"?matches.length:matches.filter(c=>eligible(c.dataset,scope,k)).length);
  }
  const publicCount=get('.chip-free .chip-count'),allCount=get('[data-filter="all"] .chip-count');
  if(publicCount&&allCount)publicCount.hidden=publicCount.textContent===allCount.textContent;
  for(const el of document.querySelectorAll(".browse-public")){
    const d=el.parentElement.dataset;
    const desc=el.parentElement.querySelector(".card-summary");
    if(desc){
      const onlyFree=access==="free"&&d.ea==="1";
      // A general menu example need not describe the selected table or save.
      const selectedFile=kind.value==="enui"?"mod":kind.value;
      desc.hidden=onlyFree&&(!d.freeSummary||(selectedFile&&selectedFile!==d.freeKinds.split(" ")[0]));
      const next=onlyFree&&d.freeSummary?d.freeSummary:desc.dataset.originalCopy;
      if(desc.textContent!==next)desc.textContent=next;
    }
    const label=el.querySelector("span");
    const type=kind.value==="enui"?"mod":kind.value;
    if(label&&d.freeKinds&&d.freeLabel){
      const selected=d.freeKinds.split(" ").indexOf(type);
      const value=(selected>=0&&access==="free"&&d.freeLabel.split(" · ")[selected])||d.freeLabel;
      if(label.textContent!==value)label.textContent=value;
    }
    el.hidden=access!=="free"&&!d.pending&&(d.ea!=="1"||!!el.parentElement.querySelector(".abc-public"));
  }
  const names=en?{ct:".CT table",mod:"Mod menu",enui:"Mod menu",save:"Save",ru:"Translation"}:
      {ct:"Таблица .CT",mod:"Мод-меню",enui:"Мод-меню",save:"Сейв",ru:"Русификатор"};
  for(const card of cards){
    const kit=card.querySelector?.(".card-kit");
    if(kit&&card.dataset.openFiles){
      if(!kit.dataset.original)kit.dataset.original=kit.textContent;
      const focus=kind.value==="enui"?"mod":kind.value;
      const pair=card.dataset.openFiles.split(" ").find(p=>p.startsWith(focus+":"));
      const value=pair&&names[focus]?names[focus]+" v"+pair.split(":")[1]:kit.dataset.original;
      if(kit.textContent!==value)kit.textContent=value;
    }
    const plate=card.querySelector?.(".nc-cast b>i");
    if(!plate)continue;
    const d=plate.dataset, file=kind.value;
    let label=d.default;
    if(access==="ea")label=d.early||label;
    else if(access==="free"||card.dataset.pending)label=d.public||label;
    if(access!=="ea"&&Object.hasOwn(names,file)&&!card.hidden)label=names[file];
    if(d.caption!==label)d.caption=label;
  }
  updateRow?.(access,kind.value);
}
// Keep rendering synchronous. Only coalesce history writes during bursts.
let writes=10,lastWrite=0,queued;
function url(p){
  if(kind.value)p.set(p.has("type")?"kind":"type",kind.value);
  if(platform.value)p.set("platform",platform.value);
  clearTimeout(queued);
  const params=p.toString(),path=location.pathname+(params?"?"+params:"");
  if(path===location.pathname+location.search)return true;
  const now=performance.now();
  writes=Math.min(10,writes+(now-lastWrite)/360);
  lastWrite=now;
  const write=()=>{
    const time=performance.now();
    writes=Math.max(0,Math.min(10,writes+(time-lastWrite)/360)-1);
    lastWrite=time;
    history.replaceState(0,"",path+location.hash);
  };
  if(writes>=1)write();
  else queued=setTimeout(write,Math.ceil(360*(1-writes)));
  return true;
}
globalThis.neoruBrowse={active,accept,skip,match,init,sync,url,reset(){kind.value=platform.value=""}};
})();
