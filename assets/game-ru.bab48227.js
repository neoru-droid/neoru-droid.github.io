(function () {
const doc = document;
const byId = (id) => doc.getElementById(id);
const gA = (el, k) => el.getAttribute(k);
const sA = (el, k, v) => el.setAttribute(k, v);
const qS = (root, sel) => root.querySelector(sel);
function pad2(val) {
return String(Math.floor(val)).padStart(2, "0");
}
function formatCountdown(msLeft) {
const s = Math.max(0, Math.floor(msLeft / 1000));
return `${pad2(s / 3600)}:${pad2((s % 3600) / 60)}:${pad2(s % 60)}`;
}
function formatCardCountdown(msLeft) {
const s = Math.max(0, Math.floor(msLeft / 1000));
if (s >= 86400) {
const days = Math.floor(s / 86400);
const hrs = Math.floor((s % 86400) / 3600);
return `${days} дн ${hrs} ч`;
}
return formatCountdown(msLeft);
}
function tickEarlyAccessTimers() {
const timers = doc.querySelectorAll("[data-ea-until]");
if (!timers.length) return;
const now = Date.now();
timers.forEach((node) => {
const diff = Number(gA(node, "data-ea-until")) - now;
if (diff <= 0) {
const sepCard = node.closest(".ea-separate-card");
if (sepCard) {
sepCard.hidden = true;
node.remove();
return;
}
const card = node.closest(".card");
if (card) {
if (card.dataset) card.dataset.ea = "0";
const freeAlt = qS(card, "[data-ea-free-btn]");
const coverLink = qS(card, ".card-cover-link");
if (freeAlt && coverLink) {
["data-ea-free-btn", "target", "rel"].forEach((a) => freeAlt.removeAttribute(a));
freeAlt.className = "btn btn-secondary";
freeAlt.href = gA(coverLink, "href") || "#";
freeAlt.textContent = "Кадры и детали";
}
const btn = qS(card, ".btn-ea-accent, .btn-primary");
if (btn) {
btn.className = "btn btn-shelf";
btn.innerHTML = '<span class="btn-free-dot" aria-hidden="true"></span>Открыть и скачать <span class="btn-shelf-arrow" aria-hidden="true">↗</span>';
}
}
const heroBox = node.closest(".game-cta-box");
if (heroBox) {
const heroBtn = qS(heroBox, ".btn-primary");
if (heroBtn) heroBtn.textContent = "Скачать на Boosty ↗";
const valNote = qS(heroBox, ".ea-value-note");
if (valNote) valNote.remove();
heroBox.querySelectorAll("[data-ea-free-btn]").forEach((el) => el.remove());
const eaHint = qS(heroBox, "[data-ea-cta-hint]");
if (eaHint) eaHint.textContent = "Архивы открыты в каталоге.";
heroBox.querySelectorAll("[data-ea-tg-remind]").forEach((el) => {
el.removeAttribute("data-ea-tg-remind");
sA(el, "data-open-tg-cta", "1");
const nextText = gA(el, "data-open-label") || "Патчи и новые игры в Telegram ↗";
(qS(el, ".tg-pill-label") || el).textContent = nextText;
});
const mobBar = byId("mobile-cta-bar");
if (mobBar) {
const mobBtn = qS(mobBar, ".btn-primary");
if (mobBtn) mobBtn.textContent = "Скачать на Boosty ↗";
mobBar.querySelectorAll("[data-ea-free-btn]").forEach((el) => el.remove());
}
}
node.remove();
return;
}
const clock = qS(node, ".ea-clock");
if (clock) {
if (Math.floor(diff / 1000) <= 0) {
clock.textContent = "Открывается...";
} else {
clock.textContent = node.classList.contains("ea-inline")
? `Ранний доступ · до открытия ${formatCardCountdown(diff)}`
: `Ранний доступ · ${formatCardCountdown(diff)}`;
}
}
});
}
tickEarlyAccessTimers();
setInterval(tickEarlyAccessTimers, 1000);
const copyBtn = byId("copy-page-link");
if (copyBtn && navigator.clipboard) {
copyBtn.addEventListener("click", () => {
const url = gA(copyBtn, "data-copy-url") || window.location.href;
navigator.clipboard.writeText(url).then(() => {
const orig = copyBtn.textContent;
copyBtn.textContent = "Ссылка скопирована ✓";
setTimeout(() => { copyBtn.textContent = orig; }, 1800);
}).catch(() => {});
});
}
function bindTablist(tabs, activate) {
tabs.forEach((tab, idx) => {
tab.addEventListener("click", () => activate(tab));
tab.addEventListener("keydown", (e) => {
const k = e.key;
if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(k)) return;
e.preventDefault();
const nxt = tabs[k === "Home" ? 0 : k === "End" ? tabs.length - 1 : (idx + (k === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
activate(nxt);
if (typeof nxt.focus === "function") nxt.focus();
});
});
}
const tabList = qS(doc, ".tab-list[role='tablist']");
if (tabList) {
const tabs = Array.from(tabList.querySelectorAll("[role='tab']"));
const panels = Array.from(doc.querySelectorAll("[role='tabpanel']"));
bindTablist(tabs, (tab) => {
const targetId = gA(tab, "aria-controls");
tabs.forEach((t) => { sA(t, "aria-selected", String(t === tab)); sA(t, "tabindex", t === tab ? "0" : "-1"); });
panels.forEach((p) => { p.hidden = p.id !== targetId; });
});
}
const sBtns = Array.from(doc.querySelectorAll(".shot-card[data-shot-src]"));
const lb = byId("shot-lightbox");
const sImg = byId("gallery-stage-img");
const sCap = byId("gallery-stage-cap");
const sCnt = byId("shots-counter");
let sIdx = 0;
function syncShot(idx, openLb) {
if (!sBtns.length) return;
sIdx = (idx + sBtns.length) % sBtns.length;
const it = sBtns[sIdx];
const src = gA(it, "data-shot-src") || "";
const fb = gA(it, "data-shot-fallback") || "";
const cap = gA(it, "data-shot-cap") || "";
sBtns.forEach((b, i) => sA(b, "aria-pressed", String(i === sIdx)));
if (sImg) {
if (src && fb && src !== fb) sA(sImg, "data-fallback", src);
sA(sImg, "referrerpolicy", "no-referrer");
sImg.src = fb || src;
sImg.alt = cap;
}
if (sCap) sCap.textContent = cap;
if (sCnt) sCnt.textContent = (gA(sCnt, "data-template") || "{n}/{total}").replace("{n}", String(sIdx + 1)).replace("{total}", String(sBtns.length));
if (openLb && lb && typeof lb.showModal === "function") {
const li = byId("lightbox-img");
const lc = byId("lightbox-cap");
if (fb) sA(li, "data-fallback", fb);
sA(li, "referrerpolicy", "no-referrer");
li.src = src;
li.alt = cap;
lc.textContent = cap;
if (!lb.open) {
lb.showModal();
lb.focus({ preventScroll: true });
}
}
}
if (sBtns.length) {
sBtns.forEach((b, i) => b.addEventListener("click", () => syncShot(i, !(sImg && i !== sIdx))));
[["gallery-stage-btn", 0, true], ["gallery-zoom-btn", 0, true], ["gallery-prev", -1, false], ["gallery-next", 1, false], ["lightbox-prev", -1, true], ["lightbox-next", 1, true]].forEach(([id, d, o]) => {
const el = byId(id);
if (el) el.addEventListener("click", () => syncShot(sIdx + d, o));
});
if (lb) {
const lClose = byId("lightbox-close");
if (lClose) lClose.addEventListener("click", () => lb.close());
lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
doc.addEventListener("keydown", (e) => {
if (lb.open && (e.key === "ArrowLeft" || e.key === "ArrowRight")) syncShot(sIdx + (e.key === "ArrowRight" ? 1 : -1), true);
});
}
}
const heroCta = byId("hero-boosty-cta") || byId("download-box");
const mobileBar = byId("mobile-cta-bar");
if (heroCta && mobileBar && "IntersectionObserver" in window) {
const io = new IntersectionObserver((entries) => {
entries.forEach((entry) => {
mobileBar.classList.toggle("is-docked-hidden", entry.isIntersecting);
});
}, { threshold: 0.15 });
io.observe(heroCta);
}
const reducedMotion = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
if (reducedMotion) {
doc.querySelectorAll(".demo-video").forEach((video) => {
video.pause();
video.controls = true;
});
}
doc.querySelectorAll(".hero-media").forEach((stage) => {
const mTabs = Array.from(stage.querySelectorAll("[data-media-tab]"));
const mPanels = Array.from(stage.querySelectorAll("[data-media-panel]"));
if (!mTabs.length || !mPanels.length) return;
const badgeEl = qS(stage, ".demo-badge");
const capEl = qS(stage, ".demo-caption");
bindTablist(mTabs, (tab) => {
const key = tab.dataset.mediaTab;
mTabs.forEach((t) => { sA(t, "aria-selected", String(t === tab)); sA(t, "tabindex", t === tab ? "0" : "-1"); });
mPanels.forEach((p) => {
const hit = p.dataset.mediaPanel === key;
p.hidden = !hit;
const vid = p.querySelector && qS(p, "video");
if (!vid) return;
if (!hit) vid.pause();
else if (!reducedMotion && typeof vid.play === "function") {
const pr = vid.play();
if (pr && typeof pr.catch === "function") pr.catch(() => {});
}
});
if (badgeEl && tab.dataset.badge) badgeEl.textContent = tab.dataset.badge;
if (capEl && tab.dataset.caption) capEl.textContent = tab.dataset.caption;
});
});
const utmBar = byId("utm-return-bar");
const utmLoc = typeof location === "object" && location ? location : (typeof window === "object" && window && window.location ? window.location : null);
const utmSearch = utmLoc && utmLoc.search ? utmLoc.search : "";
if (utmBar && utmSearch) {
const utmSource = (new URLSearchParams(utmSearch).get("utm_source") || "").trim().toLowerCase();
let returnMsg = "";
if (["installer", "setup", "overlay", "mod_menu", "launcher", "launcher_modmenu", "launcher_saves"].includes(utmSource)) {
returnMsg = gA(utmBar, "data-is-steam") === "0"
? "Уже пользуешься сборкой? Нажми «Отслеживать» на Boosty, чтобы получать свежие обновления"
: "Уже пользуешься сборкой? Нажми «Отслеживать» на Boosty, чтобы получать фиксы под патчи Steam";
} else if (["ct_table", "ct"].includes(utmSource)) {
returnMsg = "Пользуешься таблицей .CT? Нажми «Отслеживать» на Boosty ради фиксов под патчи";
}
if (returnMsg) {
const utmText = qS(utmBar, "[data-utm-return-text]");
if (utmText && gA(utmBar, "data-utm-keep-text") !== "1") utmText.textContent = returnMsg;
utmBar.hidden = false;
}
}
})();

(function(){var box=document.getElementById("download-box");var bar=document.getElementById("post-download-bar");if(!box||!bar||!box.addEventListener)return;function reveal(e){if(e.type==="auxclick"&&e.button!==1)return;var a=e.target&&e.target.closest&&e.target.closest(".download-sources a, .download-mirrors a, .download-extra-pg a");if(!a)return;var utm=document.getElementById("utm-return-bar");if(utm)utm.hidden=true;bar.hidden=false;bar.classList.add("is-visible");}box.addEventListener("click",reveal);box.addEventListener("auxclick",reveal);var cls=bar.querySelector("[data-post-dl-close=\"1\"]");if(cls)cls.addEventListener("click",function(){bar.hidden=true;bar.classList.remove("is-visible");});})();
(function(){if(!document.querySelectorAll)return;var nodes=document.querySelectorAll("a[data-boosty-scheduled-url][data-boosty-publish-at]");var badges=document.querySelectorAll("[data-ea-until-ready][data-boosty-publish-at]");if((!nodes||!nodes.length)&&(!badges||!badges.length))return;var BOOSTY_ICON='<path d="M11 2.5 5 11h4.5L8.8 17.5 15 9h-4.5L11 2.5Z"/>';function activateBadge(b){if(!b)return;var r=b.getAttribute("data-ea-until-ready");if(r){b.setAttribute("data-ea-until",r);b.removeAttribute("data-ea-until-ready");}var rc=b.getAttribute("data-ea-ready-clock");var clk=b.querySelector&&b.querySelector(".ea-clock");if(rc&&clk)clk.textContent=rc;b.removeAttribute("data-ea-ready-clock");b.removeAttribute("data-boosty-publish-at");}function apply(a){var url=a.getAttribute("data-boosty-scheduled-url");if(!url)return;a.setAttribute("href",url);var lbl=a.getAttribute("data-boosty-ready-label");var span=a.querySelector&&a.querySelector("[data-boosty-label]");if(lbl&&span)span.textContent=lbl;var goal=a.getAttribute("data-boosty-ready-track");if(goal)a.setAttribute("data-track-goal",goal);var svg=a.querySelector&&a.querySelector("svg.src-icon");if(svg)svg.innerHTML=BOOSTY_ICON;var card=a.closest&&a.closest(".ea-separate-card,.spotlight-card,.spotlight-info");if(card){var t=card.querySelector("[data-ea-ready-title]");if(t){t.textContent=t.getAttribute("data-ea-ready-title");t.removeAttribute("data-ea-ready-title");}var u=card.querySelector("[data-ea-ready-unlock]");if(u){u.textContent=u.getAttribute("data-ea-ready-unlock");u.removeAttribute("data-ea-ready-unlock");}activateBadge(card.querySelector("[data-ea-until-ready]"));}a.removeAttribute("data-boosty-scheduled-url");a.removeAttribute("data-boosty-publish-at");a.removeAttribute("data-boosty-ready-label");a.removeAttribute("data-boosty-ready-track");}function check(){var now=Date.now()/1000,next=Infinity;for(var i=0;i<nodes.length;i++){var a=nodes[i],ts=Number(a.getAttribute("data-boosty-publish-at"));if(!ts)continue;if(now>=ts)apply(a);else if(ts-now<7200)next=Math.min(next,(ts-now)*1000+500);}for(var j=0;j<badges.length;j++){var b=badges[j],bts=Number(b.getAttribute("data-boosty-publish-at"));if(!bts)continue;if(now>=bts)activateBadge(b);else if(bts-now<7200)next=Math.min(next,(bts-now)*1000+500);}if(typeof setTimeout==="function"&&isFinite(next))setTimeout(check,Math.max(1000,Math.ceil(next)));}check();})();(function(){if(!document.querySelectorAll)return;var ea=document.querySelectorAll("[data-ea-separate-until]");if(!ea||!ea.length)return;function tick(){var now=Date.now(),active=0;for(var i=0;i<ea.length;i++){var el=ea[i],ts=Number(el.getAttribute("data-ea-separate-until"));if(ts&&now>=ts)el.hidden=true;else if(ts)active=1;}if(active&&typeof setTimeout==="function")setTimeout(tick,30000);}tick();})();
(function(){function copyTxt(t,cb){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(cb,function(){fbCopy(t,cb);});}else{fbCopy(t,cb);}}function fbCopy(t,cb){try{var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();cb();}catch(e){}}if(typeof document!=="undefined"&&document.addEventListener){document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("[data-copy]");if(!b)return;var val=b.getAttribute("data-copy")||"";if(!val)return;if(!b.dataset.origLabel)b.dataset.origLabel=b.textContent;copyTxt(val,function(){b.textContent=b.dataset.copiedLabel||"Copied";b.classList.add("is-copied");clearTimeout(b._ct);b._ct=setTimeout(function(){b.textContent=b.dataset.origLabel;b.classList.remove("is-copied");},1800);});});}})();
(function(){if(typeof document==="undefined")return;function sync(el){if(!el||!el.classList)return;var ov=el.scrollWidth>el.clientWidth+2;el.classList.toggle("is-fade-left",ov&&el.scrollLeft>4);el.classList.toggle("is-fade-right",ov&&el.scrollLeft+el.clientWidth<el.scrollWidth-4);}var strips=document.querySelectorAll?Array.prototype.slice.call(document.querySelectorAll(".cat-nav,.updates-chips")):[];if(!strips.length){var one=document.querySelector&&document.querySelector(".cat-nav");if(one)strips=[one];}strips.forEach(function(el){var a=el.querySelector&&(el.querySelector('[aria-current="page"]')||el.querySelector('[aria-pressed="true"]'));if(a&&el.scrollWidth>el.clientWidth+1){el.scrollLeft=Math.max(0,Math.round(a.offsetLeft-(el.clientWidth-a.offsetWidth)/2));}sync(el);if(el.addEventListener)el.addEventListener("scroll",function(){sync(el);},{passive:true});if(typeof window!=="undefined"&&window.addEventListener)window.addEventListener("resize",function(){sync(el);},{passive:true});});})();