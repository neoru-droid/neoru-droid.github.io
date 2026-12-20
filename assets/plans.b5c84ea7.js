
;(()=>{
const box=document.querySelector(".plan-picker");
if(!box)return;
const hub=box.closest(".boosty-hub"),q=(e,s)=>e.querySelector(s),text=(e,s)=>q(e,s).textContent;
const list=q(box,"select"),answer=q(box,".plan-answer"),art=q(box,".plan-art");
const [jump,link]=answer.querySelectorAll("a"),grid=q(hub,".boosty-tiers-grid");
const cards=[...grid.querySelectorAll(".boosty-tier-item")],rows=new Map;
const plans=new Map(cards.map(c=>[c.dataset.trackTier,c]));
for(let [key,c] of plans)c.id="plan-"+key;
const narrow=matchMedia("(max-width:1040px)"),basic=a=>a.closest(".pass-group").dataset.group==="standard";
let near=!window.IntersectionObserver;
if(!near)new IntersectionObserver(([e],o)=>{
if(e.isIntersecting){near=true;o.disconnect();show()}
},{rootMargin:"400px"}).observe(hub);
function cover(a){
let i=q(a,"img").cloneNode();
i.alt=i.title=text(a,"strong");return i
}
function show(){
const slug=list.value,a=rows.get(slug),v=a?.dataset,key=v?.trackTier;
const chosen=v?.pass>Date.now()?plans.get(key):null;
const games=[...rows.values()].filter(r=>r.dataset.pass>Date.now()).sort((x,y)=>y.dataset.pass-x.dataset.pass);
for(let c of cards){
let d=c.dataset,fit=q(c,".plan-fit"),total=q(c,".plan-total"),covers=q(c,".plan-covers");
let subset=total.dataset.scope==="standard",items=subset?games.filter(basic):games;
q(total,"b").textContent=items.length;
c.classList.toggle("plan-match",chosen===c);
if(fit){
let missing=!!chosen&&!items.includes(a),f=fit.dataset;
fit.hidden=!chosen;
fit.textContent=!chosen?"":missing?f.missing:c===chosen?f.lowest:f.included;
fit.classList.toggle("plan-missing",missing)
}
if(covers&&(near||chosen||covers.firstChild)){
if(items.includes(a))items=[a,...items.filter(r=>r!==a)];
covers.hidden=!items.length;
covers.replaceChildren(...items.slice(0,3).map(cover))
}
if(chosen)Object.assign(d,{planGame:slug,planMinimum:key,planUntil:v.pass});
else{delete d.planGame;delete d.planMinimum;delete d.planUntil}
}
const first=narrow.matches&&chosen||cards[0];
if(grid.firstElementChild!==first){grid.append(...cards);grid.prepend(first)}
art?.replaceChildren(...(chosen?[cover(a)]:[]));
answer.hidden=!chosen;
q(answer,"strong").textContent=chosen?text(chosen,"h3"):"";
q(answer,"span").textContent=chosen?v.offer:"";
for(let l of [jump,link]){
let d=l.dataset;
if(chosen){
d.trackSlug=slug;d.trackTier=key;
l.href=l===jump?"#"+chosen.id:a.getAttribute("href")
}else{l.removeAttribute("href");delete d.trackSlug;delete d.trackTier}
}
}
function sync(){
const old=list.value;
rows.clear();list.length=1;
for(let a of hub.querySelectorAll("a[data-pass][data-offer]")){
let d=a.dataset,s=d.trackSlug;
if(s&&d.pass>Date.now()&&plans.has(d.trackTier)&&!rows.has(s)){
rows.set(s,a);list.add(new Option(text(a,"strong"),s))
}
}
box.hidden=!rows.size;list.value=old;show()
}
function restore(){
const h=location.hash;
if(!h.startsWith("#pass-"))return;
list.value=h.slice(6);show();
requestAnimationFrame(()=>{
if(h!==location.hash)return;
q(hub,".pass-list").open=false;
if(!box.hidden)list.focus({preventScroll:true});
(box.hidden?hub:box).scrollIntoView({behavior:"instant"})
})
}
list.onchange=()=>{
show();
if(location.hash.startsWith("#pass-"))history.replaceState(history.state,"",list.value?"#pass-"+list.value:"#order-game")
};
narrow.onchange=show;
document.addEventListener("ea-expired",sync);
window.addEventListener("pageshow",e=>{sync();if(!e.persisted)restore()});
window.addEventListener("hashchange",restore);
sync();restore()
})();