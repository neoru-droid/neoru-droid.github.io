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
            btn.innerHTML = '<span class="btn-free-dot" aria-hidden="true"></span>Открыть и скачать <span class="btn-shelf-arrow" aria-hidden="true">↗</span>';
          }
        }
        const heroBox = node.closest(".game-cta-box");
        if (heroBox) {
          const heroBtn = heroBox.querySelector(".btn-primary");
          if (heroBtn) heroBtn.textContent = "Открыть на Boosty ↗";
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
            if (mobBtn) mobBtn.textContent = "Открыть и скачать ↗";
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

  // Copy page link button for Telegram / Discord sharing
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

  // Per-game page interactions: platform tabs, screenshot lightbox, mobile sticky CTA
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

  const heroCta = document.getElementById("hero-boosty-cta");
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

  // Hero media switcher (1 или несколько видео-демо <-> Обложка)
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

  // Contextual single-row Telegram return pill for visitors from installer / overlay / launcher / .CT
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
        ? "Уже пользуешься сборкой? Фиксы под свежие патчи выходят в @neoru_droid"
        : "Уже пользуешься сборкой? Фиксы под патчи Steam выходят в @neoru_droid";
    } else if (ctSources.includes(utmSource)) {
      returnMsg = "Пользуешься таблицей .CT? Фиксы под патчи выходят в @neoru_droid";
    }
    if (returnMsg) {
      const utmText = utmBar.querySelector("[data-utm-return-text]");
      if (utmText && utmBar.getAttribute("data-utm-keep-text") !== "1") utmText.textContent = returnMsg;
      utmBar.hidden = false;
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function cleanUrl(rawUrl) {
    return String(rawUrl || "").split("?")[0].trim();
  }

  // Home shelf search, filters, URL sync & keyboard shortcut
  const grid = document.getElementById("games-grid");
  const searchInput = document.getElementById("search-input");
  if (!grid || !searchInput) return;

  const clearBtn = document.getElementById("search-clear");
  const kbdHint = document.getElementById("search-kbd");
  const countNode = document.getElementById("results-count");
  const sortSelect = document.getElementById("sort-select");
  const emptyState = document.getElementById("empty-state");
  const resetBtn = document.getElementById("reset-filters");
  const typeBtns = Array.from(document.querySelectorAll("[data-type]"));
  const platformBtns = Array.from(document.querySelectorAll("[data-platform]"));

  const state = { query: "", type: "all", platform: "", sort: "newest", games: [] };

  function readUrlState() {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const t = params.get("type") || "all";
    const p = params.get("platform") || "";
    const s = params.get("sort") || "newest";
    state.query = q;
    state.type = ["all", "translation", "mod", "flagship", "ea"].includes(t) ? t : "all";
    state.platform = p === "macos" ? "macos" : "";
    state.sort = s === "alpha" ? "alpha" : "newest";
    searchInput.value = state.query;
    sortSelect.value = state.sort;
    syncFilterButtons();
    return Boolean(q.trim() || state.type !== "all" || state.platform || state.sort !== "newest");
  }

  function writeUrlState() {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set("q", state.query.trim());
    if (state.type !== "all") params.set("type", state.type);
    if (state.platform) params.set("platform", state.platform);
    if (state.sort !== "newest") params.set("sort", state.sort);
    const qs = params.toString();
    const nextUrl = window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash;
    window.history.replaceState(null, "", nextUrl);
  }

  function syncFilterButtons() {
    typeBtns.forEach((b) => b.classList.toggle("is-active", (b.dataset.type || "all") === state.type));
    platformBtns.forEach((b) => b.classList.toggle("is-active", (b.dataset.platform || "") === state.platform));
    const hasQuery = state.query.length > 0;
    if (clearBtn) clearBtn.hidden = !hasQuery;
    if (kbdHint) kbdHint.hidden = hasQuery;
  }

  function formatPlatforms(game) {
    const plat = ["Win"];
    if (game.platforms && game.platforms.steamdeck) plat.push("Deck");
    if (game.platforms && game.platforms.macos) plat.push("macOS");
    return plat.join(", ");
  }

  function formatKit(game) {
    const parts = [];
    if (game.has_translation) parts.push("Русификатор");
    if (game.has_mod_menu) parts.push("Мод-меню");
    if (game.has_ct) parts.push(".CT");
    const hasSave = game.has_save === true || (game.has_save !== false && (
      (game.pg_cards || []).some((c) => c && c.kind === "save") ||
      /сохранение/i.test(`${(game.tags || []).join(" ")} ${game.summary || ""}`)
    ));
    if (hasSave) parts.push("Сейв");
    if (parts.length === 1 && parts[0] === "Русификатор") return "Русификатор текста и шрифтов";
    return parts.length ? parts.join(" · ") : "Игровая сборка";
  }

  function resolveActiveEa(game) {
    const now = Date.now();
    const sepPostUrl = cleanUrl(game.ea_post_url || "");
    const sepUntilMs = sepPostUrl && game.ea_until ? Date.parse(game.ea_until) : NaN;
    if (Number.isFinite(sepUntilMs) && sepUntilMs > now) {
      return { active: true, unlockMs: sepUntilMs, postUrl: sepPostUrl };
    }
    const legacyMs = game.early_access_until ? Date.parse(game.early_access_until) : NaN;
    if (Number.isFinite(legacyMs) && legacyMs > now) {
      return { active: true, unlockMs: legacyMs, postUrl: cleanUrl(game.boosty_url) };
    }
    return { active: false, unlockMs: NaN, postUrl: "" };
  }

  function renderCard(game, idx) {
    const eaInfo = resolveActiveEa(game);
    const isEarly = eaInfo.active;
    const unlockMs = eaInfo.unlockMs;
    const eaPill = isEarly
      ? `<span class="ea-pill" data-ea-until="${escapeHtml(String(unlockMs))}"><span class="ea-dot" aria-hidden="true"></span><span class="ea-clock">Ранний доступ · ${formatCardCountdown(unlockMs - Date.now())}</span></span>`
      : "";
    const boostyHref = cleanUrl(game.boosty_url);
    const eaHref = eaInfo.postUrl || boostyHref;
    const pageHref = `games/${encodeURIComponent(game.slug)}/`;
    const cleanGh = escapeHtml(String(game.github_url || "").trim().replace(/\/$/, ""));
    const freeBoosty = escapeHtml(cleanUrl(game.boosty_free_url || ""));
    const pgCard = (game.pg_cards || []).find((c) => c && c.kind === "ct" && c.url) || (game.pg_cards || []).find((c) => c && c.url);
    const pgUrl = pgCard ? escapeHtml(String(pgCard.url).trim()) : "";
    const freeHref = freeBoosty || (cleanGh ? `${cleanGh}/releases/latest` : pgUrl);
    const freeLabel = game.has_translation
      ? "Русификатор ↗"
      : (game.boosty_free_label && freeBoosty ? escapeHtml(String(game.boosty_free_label).trim()) : (game.has_ct ? ".CT и сейв ↗" : "Сохранение ↗"));
    const slugAttr = escapeHtml(game.slug);
    const boostyEaTrack = `data-track-goal="click_boosty" data-track-slug="${slugAttr}" data-track-tier="ea"`;
    const boostyFreeTrack = `data-track-goal="click_boosty" data-track-slug="${slugAttr}" data-track-tier="free"`;
    const ghTrack = `data-track-goal="click_github" data-track-slug="${slugAttr}"`;
    const freeTrack = freeBoosty ? ` ${boostyFreeTrack}` : (cleanGh ? ` ${ghTrack}` : "");
    const extAnchor = cleanGh
      ? `<a class="card-ext-link" ${ghTrack} href="${cleanGh}" target="_blank" rel="noopener">GitHub</a>`
      : (pgUrl ? `<a class="card-ext-link" href="${pgUrl}" target="_blank" rel="noopener">PlayGround</a>` : "");
    const isFlagship = String(game.ea_tier || "").trim().toLowerCase() === "flagship";
    const isFlagshipPrice = isFlagship || Number(game.ea_tier_price) === 290;
    const flagshipPill = isFlagship ? '<span class="flagship-pill">Флагман</span>' : "";
    const eaBtnLabel = isFlagshipPrice
      ? "Мод-меню · 290 ₽/мес ↗"
      : "Мод-меню · 150 ₽/мес ↗";
    const eaBoostyBtn = `<a class="btn btn-ea-accent" ${boostyEaTrack} href="${escapeHtml(eaHref)}" target="_blank" rel="noopener">${eaBtnLabel}</a>`;
    const eaFreeBtn = freeHref
      ? (game.has_translation
        ? `<a class="btn btn-free-accent" data-ea-free-btn="1"${freeTrack} href="${freeHref}" target="_blank" rel="noopener"><span class="btn-free-dot" aria-hidden="true"></span>${freeLabel}</a>`
        : `<a class="btn btn-shelf" data-ea-free-btn="1"${freeTrack} href="${freeHref}" target="_blank" rel="noopener">${freeLabel}</a>`)
      : `<a class="btn btn-secondary" href="${pageHref}">Кадры и детали</a>`;
    const openHref = boostyHref ? escapeHtml(boostyHref) : (cleanGh ? `${cleanGh}/releases/latest` : pgUrl);
    const openTrack = boostyHref ? boostyFreeTrack : (cleanGh ? ghTrack : "");
    const openLabel = boostyHref ? "Открыть и скачать" : "GitHub Releases";
    const ctaBtns = isEarly
      ? eaBoostyBtn + eaFreeBtn
      : `<a class="btn btn-shelf" ${openTrack} href="${openHref}" target="_blank" rel="noopener"><span class="btn-free-dot" aria-hidden="true"></span>${openLabel} <span class="btn-shelf-arrow" aria-hidden="true">↗</span></a>` +
        `<a class="btn btn-secondary" href="${pageHref}">Кадры и детали</a>`;
    const linksItems = isEarly
      ? `<a class="card-detail-link" href="${pageHref}">Кадры и детали</a>${extAnchor}`
      : extAnchor +
        (game.steam_guide_url ? `<a class="card-ext-link" href="${escapeHtml(game.steam_guide_url)}" target="_blank" rel="noopener">Steam</a>` : "");
    const localWebp = `media/${escapeHtml(game.slug)}.webp`;
    const imgSrc = game.cover_cdn_url ? escapeHtml(game.cover_cdn_url) : localWebp;
    const fbAttr = game.cover_cdn_url ? ` data-fallback="${localWebp}"` : "";
    const loadAttr = idx < 3 ? ' fetchpriority="high"' : (idx >= 6 ? ' loading="lazy" decoding="async"' : "");
    const bgStyle = game.cover_color ? ` style="background:${escapeHtml(game.cover_color)}"` : "";
    const escTitle = escapeHtml(game.title);

    return '<' + `article class="card${isFlagship ? " is-flagship" : ""}">` +
      `<a class="card-cover-link" href="${pageHref}" aria-label="${escTitle}"${bgStyle}>` +
      `<img class="card-cover" src="${imgSrc}"${fbAttr} referrerpolicy="no-referrer" alt="" width="680" height="382"${loadAttr}>` +
      `</a>` +
      `<div class="card-head"><h3 class="card-title"><a class="card-title-link" href="${pageHref}" title="${escTitle}">${escTitle}</a></h3>` +
      `<span class="card-ver">v${escapeHtml(game.version)} · ${escapeHtml(formatPlatforms(game))}</span></div>` +
      `<div class="card-meta-row">${flagshipPill}${eaPill}<span class="card-kit">${escapeHtml(formatKit(game))}</span></div>` +
      `<p class="card-summary">${escapeHtml(game.summary)}</p>` +
      `<div class="card-cta-bar">${ctaBtns}</div>` +
      `<div class="card-links">${linksItems}</div>` +
      `</article>`;
  }

  function applyFilters() {
    syncFilterButtons();
    writeUrlState();
    const q = state.query.trim().toLowerCase();
    const filtered = state.games.filter((g) => {
      if (state.type === "translation" && !g.has_translation) return false;
      if (state.type === "mod" && !(g.has_mod_menu || g.has_ct)) return false;
      if (state.type === "flagship" && String(g.ea_tier || "").trim().toLowerCase() !== "flagship") return false;
      if (state.type === "ea" && !resolveActiveEa(g).active) return false;
      if (state.platform === "macos" && !(g.platforms && g.platforms.macos)) return false;
      if (!q) return true;
      const implicit = [];
      if (g.has_translation) implicit.push("русификатор перевод шрифт локализация");
      if (g.has_mod_menu || g.has_ct) implicit.push("мод меню трейнер чит таблица сохранение");
      if (String(g.ea_tier || "").trim().toLowerCase() === "flagship") implicit.push("флагман flagship");
      if (resolveActiveEa(g).active) implicit.push("ранний доступ early access");
      const hay = [g.title, g.summary, ...(g.features || []), ...(g.keywords || []), ...implicit].join(" ").toLowerCase();
      return hay.includes(q);
    });

    if (state.sort === "alpha") {
      filtered.sort((a, b) => a.title.localeCompare(b.title, "ru"));
    } else {
      filtered.reverse();
    }

    grid.innerHTML = filtered.map((g, i) => renderCard(g, i)).join("");
    countNode.textContent = "Показано: " + filtered.length;
    emptyState.hidden = filtered.length > 0;
  }

  typeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.type = btn.dataset.type || "all";
      applyFilters();
    });
  });

  platformBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.platform || "";
      state.platform = state.platform === target ? "" : target;
      applyFilters();
    });
  });

  searchInput.addEventListener("input", () => {
    state.query = searchInput.value;
    applyFilters();
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      state.query = "";
      searchInput.value = "";
      searchInput.focus();
      applyFilters();
    });
  }

  document.addEventListener("keydown", (e) => {
    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    if (e.key === "/" && activeTag !== "INPUT" && activeTag !== "TEXTAREA" && activeTag !== "SELECT") {
      e.preventDefault();
      searchInput.focus();
    }
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    applyFilters();
  });

  resetBtn.addEventListener("click", () => {
    state.query = "";
    state.type = "all";
    state.platform = "";
    state.sort = "newest";
    searchInput.value = "";
    sortSelect.value = "newest";
    applyFilters();
  });

  const hasInitialFilters = readUrlState();
  const embedded = document.getElementById("catalog-data");
  if (embedded && embedded.textContent) {
    try {
      state.games = JSON.parse(embedded.textContent);
      if (hasInitialFilters) applyFilters();
      return;
    } catch (_) {}
  }

  fetch("data/catalog.json")
    .then((r) => r.json())
    .then((items) => {
      state.games = Array.isArray(items) ? items : [];
      if (hasInitialFilters) applyFilters();
    })
    .catch(() => {
      countNode.textContent = "Ошибка загрузки каталога";
    });
})();
