
(()=>{
 const box=document.getElementById("game-instructions");
 if(!box)return;
 const input=box.querySelector("input"),list=box.querySelector("nav"),empty=box.querySelector("p");
 const key=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9а-яё]/gi,"");
 const rows=Array.from(list.children,a=>{const s=a.querySelector("span");return [a,key(s.textContent+" "+s.dataset.match)]});
 const filter=()=>{
  let n=0;
  const q=key(input.value);
  for(const [a,name] of rows){a.hidden=!name.includes(q);if(!a.hidden)n++}
  box.querySelector("h2 span").textContent=n;
  list.scrollTop=0;list.hidden=!n;empty.hidden=!!n;
 };
 input.hidden=false;
 input.addEventListener("input",filter);
 addEventListener("pageshow",filter);
 filter();
})();
