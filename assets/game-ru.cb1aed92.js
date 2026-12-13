(function () {
function formatCountdown(msLeft) {
const totalSec = Math.max(0, Math.floor(msLeft / 1000));
const hrs = String(Math.floor(totalSec / 3600)).padStart(2, "0");
const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
const secs = String(totalSec % 60).padStart(2, "0");
return `${hrs}:${mins}:${secs}`;
}
function formatCardCountdown(msLeft) {
const totalSec = Math.max(0, Math.floor(msLeft / 1000));
if (totalSec >= 86400) {
const days = Math.floor(totalSec / 86400);
const hrs = Math.floor((totalSec % 86400) / 3600);
return `${days} дн ${hrs} ч`;
}
return formatCountdown(msLeft);
}
function tickEarlyAccessTimers() {
const timers = document.querySelectorAll("[data-ea-until]");
if (!timers.length) return;
const now = Date.now();
timers.forEach((node) => {
const unlockMs = Number(node.getAttribute("data-ea-until"));
const diff = unlockMs - now;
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
const freeAlt = card.querySelector("[data-ea-free-btn]");
const coverLink = card.querySelector(".card-cover-link");
if (freeAlt && coverLink) {
freeAlt.removeAttribute("data-ea-free-btn");
freeAlt.removeAttribute("target");
freeAlt.removeAttribute("rel");
freeAlt.className = "btn btn-secondary";
freeAlt.href = coverLink.getAttribute("href") || "#";
freeAlt.textContent = "Кадры и детали";
}
const btn = card.querySelector(".btn-ea-accent, .btn-primary");
if (btn) {
btn.className = "btn btn-shelf";
btn.innerHTML = '<span class="btn-free-dot" aria-hidden="true"></span>Скачать на Boosty <span class="btn-shelf-arrow" aria-hidden="true">↗</span>';
}
}
const heroBox = node.closest(".game-cta-box");
if (heroBox) {
const heroBtn = heroBox.querySelector(".btn-primary");
if (heroBtn) heroBtn.textContent = "Скачать на Boosty ↗";
const valNote = heroBox.querySelector(".ea-value-note");
if (valNote) valNote.remove();
heroBox.querySelectorAll("[data-ea-free-btn]").forEach((el) => el.remove());
const eaHint = heroBox.querySelector("[data-ea-cta-hint]");
if (eaHint) eaHint.textContent = "Архивы открыты в каталоге.";
heroBox.querySelectorAll("[data-ea-tg-remind]").forEach((el) => {
el.removeAttribute("data-ea-tg-remind");
el.setAttribute("data-open-tg-cta", "1");
const nextText = el.getAttribute("data-open-label") || "Патчи и новые игры в Telegram ↗";
(el.querySelector(".tg-pill-label") || el).textContent = nextText;
});
const mobBar = document.getElementById("mobile-cta-bar");
if (mobBar) {
const mobBtn = mobBar.querySelector(".btn-primary");
if (mobBtn) mobBtn.textContent = "Скачать на Boosty ↗";
mobBar.querySelectorAll("[data-ea-free-btn]").forEach((el) => el.remove());
}
}
node.remove();
return;
}
const clock = node.querySelector(".ea-clock");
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
const copyBtn = document.getElementById("copy-page-link");
if (copyBtn && navigator.clipboard) {
copyBtn.addEventListener("click", () => {
const url = copyBtn.getAttribute("data-copy-url") || window.location.href;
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
const key = e.key;
if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
e.preventDefault();
const nextIdx = key === "Home" ? 0 : key === "End" ? tabs.length - 1 : (idx + (key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
const next = tabs[nextIdx];
activate(next);
if (typeof next.focus === "function") next.focus();
});
});
}
const tabList = document.querySelector(".tab-list[role='tablist']");
if (tabList) {
const tabs = Array.from(tabList.querySelectorAll("[role='tab']"));
const panels = Array.from(document.querySelectorAll("[role='tabpanel']"));
bindTablist(tabs, (tab) => {
const targetId = tab.getAttribute("aria-controls");
tabs.forEach((t) => {
const active = t === tab;
t.setAttribute("aria-selected", String(active));
t.setAttribute("tabindex", active ? "0" : "-1");
});
panels.forEach((p) => { p.hidden = p.id !== targetId; });
});
}
const shotBtns = Array.from(document.querySelectorAll(".shot-card[data-shot-src]"));
const lightbox = document.getElementById("shot-lightbox");
if (shotBtns.length && lightbox && typeof lightbox.showModal === "function") {
const lbImg = document.getElementById("lightbox-img");
const lbCap = document.getElementById("lightbox-cap");
const lbPrev = document.getElementById("lightbox-prev");
const lbNext = document.getElementById("lightbox-next");
const lbClose = document.getElementById("lightbox-close");
let activeIdx = 0;
function showShot(idx) {
activeIdx = (idx + shotBtns.length) % shotBtns.length;
const item = shotBtns[activeIdx];
const fb = item.getAttribute("data-shot-fallback") || "";
if (fb) lbImg.setAttribute("data-fallback", fb);
lbImg.setAttribute("referrerpolicy", "no-referrer");
lbImg.src = item.getAttribute("data-shot-src") || "";
lbImg.alt = item.getAttribute("data-shot-cap") || "";
lbCap.textContent = item.getAttribute("data-shot-cap") || "";
}
shotBtns.forEach((btn, idx) => {
btn.addEventListener("click", () => {
showShot(idx);
lightbox.showModal();
lightbox.focus({ preventScroll: true });
});
});
if (lbPrev) lbPrev.addEventListener("click", () => showShot(activeIdx - 1));
if (lbNext) lbNext.addEventListener("click", () => showShot(activeIdx + 1));
if (lbClose) lbClose.addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (e) => {
if (e.target === lightbox) lightbox.close();
});
document.addEventListener("keydown", (e) => {
if (!lightbox.open) return;
if (e.key === "ArrowLeft") showShot(activeIdx - 1);
if (e.key === "ArrowRight") showShot(activeIdx + 1);
});
}
const heroCta = (document.getElementById("hero-boosty-cta")||document.getElementById("download-box"));
const mobileBar = document.getElementById("mobile-cta-bar");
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
document.querySelectorAll(".demo-video").forEach((video) => {
video.pause();
video.controls = true;
});
}
document.querySelectorAll(".hero-media").forEach((stage) => {
const mTabs = Array.from(stage.querySelectorAll("[data-media-tab]"));
const mPanels = Array.from(stage.querySelectorAll("[data-media-panel]"));
if (!mTabs.length || !mPanels.length) return;
const badgeEl = stage.querySelector(".demo-badge");
const capEl = stage.querySelector(".demo-caption");
bindTablist(mTabs, (tab) => {
const key = tab.dataset.mediaTab;
mTabs.forEach((t) => {
const active = t === tab;
t.setAttribute("aria-selected", String(active));
t.setAttribute("tabindex", active ? "0" : "-1");
});
mPanels.forEach((p) => {
const isTarget = p.dataset.mediaPanel === key;
p.hidden = !isTarget;
const vid = p.querySelector && p.querySelector("video");
if (!vid) return;
if (!isTarget) {
vid.pause();
} else if (!reducedMotion && typeof vid.play === "function") {
const pr = vid.play();
if (pr && typeof pr.catch === "function") pr.catch(() => {});
}
});
if (badgeEl && tab.dataset.badge) badgeEl.textContent = tab.dataset.badge;
if (capEl && tab.dataset.caption) capEl.textContent = tab.dataset.caption;
});
});
const utmBar = document.getElementById("utm-return-bar");
const utmLoc = typeof location === "object" && location ? location : (typeof window === "object" && window && window.location ? window.location : null);
const utmSearch = utmLoc && utmLoc.search ? utmLoc.search : "";
if (utmBar && utmSearch) {
const utmSource = (new URLSearchParams(utmSearch).get("utm_source") || "").trim().toLowerCase();
const productSources = ["installer", "setup", "overlay", "mod_menu", "launcher", "launcher_modmenu", "launcher_saves"];
const ctSources = ["ct_table", "ct"];
let returnMsg = "";
if (productSources.includes(utmSource)) {
returnMsg = utmBar.getAttribute("data-is-steam") === "0"
? "Уже пользуешься сборкой? Нажми «Отслеживать» на Boosty, чтобы получать свежие обновления"
: "Уже пользуешься сборкой? Нажми «Отслеживать» на Boosty, чтобы получать фиксы под патчи Steam";
} else if (ctSources.includes(utmSource)) {
returnMsg = "Пользуешься таблицей .CT? Нажми «Отслеживать» на Boosty ради фиксов под патчи";
}
if (returnMsg) {
const utmText = utmBar.querySelector("[data-utm-return-text]");
if (utmText && utmBar.getAttribute("data-utm-keep-text") !== "1") utmText.textContent = returnMsg;
utmBar.hidden = false;
}
}
})();

(function(){var box=document.getElementById("download-box");var bar=document.getElementById("post-download-bar");if(!box||!bar||!box.addEventListener)return;function reveal(e){if(e.type==="auxclick"&&e.button!==1)return;var a=e.target&&e.target.closest&&e.target.closest(".download-sources a, .download-mirrors a, .download-extra-pg a");if(!a)return;var utm=document.getElementById("utm-return-bar");if(utm)utm.hidden=true;bar.hidden=false;bar.classList.add("is-visible");}box.addEventListener("click",reveal);box.addEventListener("auxclick",reveal);var cls=bar.querySelector("[data-post-dl-close=\"1\"]");if(cls)cls.addEventListener("click",function(){bar.hidden=true;bar.classList.remove("is-visible");});})();
(function(){if(!document.querySelectorAll)return;var nodes=document.querySelectorAll("a[data-boosty-scheduled-url][data-boosty-publish-at]");var badges=document.querySelectorAll("[data-ea-until-ready][data-boosty-publish-at]");if((!nodes||!nodes.length)&&(!badges||!badges.length))return;var BOOSTY_ICON='<path d="M11 2.5 5 11h4.5L8.8 17.5 15 9h-4.5L11 2.5Z"/>';function activateBadge(b){if(!b)return;var r=b.getAttribute("data-ea-until-ready");if(r){b.setAttribute("data-ea-until",r);b.removeAttribute("data-ea-until-ready");}var rc=b.getAttribute("data-ea-ready-clock");var clk=b.querySelector&&b.querySelector(".ea-clock");if(rc&&clk)clk.textContent=rc;b.removeAttribute("data-ea-ready-clock");b.removeAttribute("data-boosty-publish-at");}function apply(a){var url=a.getAttribute("data-boosty-scheduled-url");if(!url)return;a.setAttribute("href",url);var lbl=a.getAttribute("data-boosty-ready-label");var span=a.querySelector&&a.querySelector("[data-boosty-label]");if(lbl&&span)span.textContent=lbl;var goal=a.getAttribute("data-boosty-ready-track");if(goal)a.setAttribute("data-track-goal",goal);var svg=a.querySelector&&a.querySelector("svg.src-icon");if(svg)svg.innerHTML=BOOSTY_ICON;var card=a.closest&&a.closest(".ea-separate-card,.spotlight-card,.spotlight-info");if(card){var t=card.querySelector("[data-ea-ready-title]");if(t){t.textContent=t.getAttribute("data-ea-ready-title");t.removeAttribute("data-ea-ready-title");}var u=card.querySelector("[data-ea-ready-unlock]");if(u){u.textContent=u.getAttribute("data-ea-ready-unlock");u.removeAttribute("data-ea-ready-unlock");}activateBadge(card.querySelector("[data-ea-until-ready]"));}a.removeAttribute("data-boosty-scheduled-url");a.removeAttribute("data-boosty-publish-at");a.removeAttribute("data-boosty-ready-label");a.removeAttribute("data-boosty-ready-track");}function check(){var now=Date.now()/1000,next=Infinity;for(var i=0;i<nodes.length;i++){var a=nodes[i],ts=Number(a.getAttribute("data-boosty-publish-at"));if(!ts)continue;if(now>=ts)apply(a);else if(ts-now<7200)next=Math.min(next,(ts-now)*1000+500);}for(var j=0;j<badges.length;j++){var b=badges[j],bts=Number(b.getAttribute("data-boosty-publish-at"));if(!bts)continue;if(now>=bts)activateBadge(b);else if(bts-now<7200)next=Math.min(next,(bts-now)*1000+500);}if(typeof setTimeout==="function"&&isFinite(next))setTimeout(check,Math.max(1000,Math.ceil(next)));}check();})();(function(){if(!document.querySelectorAll)return;var ea=document.querySelectorAll("[data-ea-separate-until]");if(!ea||!ea.length)return;function tick(){var now=Date.now(),active=0;for(var i=0;i<ea.length;i++){var el=ea[i],ts=Number(el.getAttribute("data-ea-separate-until"));if(ts&&now>=ts)el.hidden=true;else if(ts)active=1;}if(active&&typeof setTimeout==="function")setTimeout(tick,30000);}tick();})();
(function(){function copyTxt(t,cb){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(cb,function(){fbCopy(t,cb);});}else{fbCopy(t,cb);}}function fbCopy(t,cb){try{var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();cb();}catch(e){}}if(typeof document!=="undefined"&&document.addEventListener){document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("[data-copy]");if(!b)return;var val=b.getAttribute("data-copy")||"";if(!val)return;if(!b.dataset.origLabel)b.dataset.origLabel=b.textContent;copyTxt(val,function(){b.textContent=b.dataset.copiedLabel||"Copied";b.classList.add("is-copied");clearTimeout(b._ct);b._ct=setTimeout(function(){b.textContent=b.dataset.origLabel;b.classList.remove("is-copied");},1800);});});}})();