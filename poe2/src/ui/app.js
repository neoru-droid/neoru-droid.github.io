import { parseClipboardItem } from '../core/clipboard_parser.js';
import { evaluateItemForBuild, compareItemsForBuild, recommendUncutGem } from '../core/item_evaluator.js';
import { decodePob2Code, parsePob2Xml } from '../core/pob2_importer.js';
import { exportNativePoe2Build, buildSafeFilename } from '../core/build_exporter.js';
import { parseClientLogLine, findZoneContext } from '../core/act_tracker.js';
import { searchDictionary } from '../core/dictionary.js';
import { computeSmartPopupPos } from '../core/popup_layout.js';
import {
  formatBuildSelectOption,
  shouldHandleCollapseShortcut,
  shouldWheelZoomTree,
  exportButtonLabel,
  exportToastMessage,
  resolveInitialBuildId,
  formatWebBuildShareUrl,
  buildSampleItemForBuild,
  findNextPendingCampaignBonus,
  formatDictionaryKindLabel,
  selectDefaultDictionaryEntries,
  computeTreeTooltipPos,
  filterSkillsForStage,
  shouldAllowCanvasPointerDrag,
  removeCustomBuildFromList,
  resolveHudZoneDisplay,
  quickVerdictHeading,
  detectInitialLangFromInputs,
  summarizeHighlightLabels,
} from '../core/ui_helpers.js';
import { PassiveTreeCanvas } from './tree_canvas.js';

const SAMPLE_RU_BOW = `Класс предмета: Луки
Редкость: Редкий
Бурелом
Двойной лук
--------
Физический урон: 22-48
Урон от молнии: 14-58
Шанс критического удара: 5.00%
Атак в секунду: 1.48
--------
Требования:
Уровень: 16
Ловкость: 42
--------
Уровень предмета: 18
--------
Добавляет от 14 до 58 урона от молнии к атакам
+14% к скорости атаки
+22% к сопротивлению холоду
+44 к максимуму здоровья`;

const SAMPLE_EN_WAND = `Item Class: Wands
Rarity: Rare
Storm Bite
Attuned Wand
--------
Requirements:
Level: 24
Int: 52
--------
Item Level: 25
--------
+2 to Level of all Lightning Spell Skills
38% increased Spell Damage
+15% increased Cast Speed
+48 to maximum Mana`;

const SAMPLE_EN_BOW = `Item Class: Bows
Rarity: Rare
Stormbreaker
Dualstring Bow
--------
Physical Damage: 22-48
Lightning Damage: 14-58
Critical Hit Chance: 5.00%
Attacks per Second: 1.48
--------
Requirements:
Level: 16
Dex: 42
--------
Item Level: 18
--------
Adds 14 to 58 Lightning Damage to Attacks
+14% increased Attack Speed
+22% to Cold Resistance
+44 to maximum Life`;

const SAMPLE_RU_UNCUT = `Класс предмета: Неогранённые камни умений
Редкость: Валюта
Неогранённый камень умений
--------
Уровень: 5
--------
Нажмите ПКМ, чтобы выгравировать камень умения.`;

const REMOTE_PACK_BASE = 'https://raw.githubusercontent.com/neoru-droid/poe2-copilot/main/data';

const SAMPLE_POB_XML = `<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2>
  <Build className="Ranger" ascendClassName="Deadeye" level="34"/>
  <Tree activeSpec="1">
    <Spec title="Deadeye LA 1.0" nodes="50459,46990,35987,20831,11826"/>
  </Tree>
  <Skills activeSkillSet="1">
    <SkillSet id="1">
      <Skill enabled="true" label="Clear">
        <Gem nameSpec="Lightning Arrow" enabled="true" level="10" quality="0"/>
        <Gem nameSpec="Rapid Attacks I" enabled="true" level="1" quality="0"/>
        <Gem nameSpec="Elemental Armament I" enabled="true" level="1" quality="0"/>
      </Skill>
    </SkillSet>
  </Skills>
  <Notes>Imported PoB2 build ready for BuildPlanner .build export.</Notes>
</PathOfBuilding2>`;

const I18N = {
  ru: {
    tabBuild: 'Билд и дерево',
    tabAppraise: 'Оценка Ctrl+C',
    tabActs: 'Акты 1-6',
    tabDict: 'Словарь EN/RU',
    tabPob2: 'Импорт PoB2',
    railBuild: 'Билд',
    railAppraise: 'Ctrl+C',
    railActs: 'Акты',
    railDict: 'Словарь',
    railPob2: 'PoB2',
    secQuickVerdictDemo: 'Пример Ctrl+C',
    secQuickOpen: 'Проверить свой →',
    hudActTitle: 'Открыть трекер Актов 1-6',
    qvOpenTitle: 'Открыть оценщик предметов Ctrl+C',
    secGems: 'Связки камней (RU + EN)',
    secAsc: 'Порядок Восхождения (1-4)',
    btnSyncPacks: 'Обновить паки',
    btnSampleUncut: 'Неогранённый Ур. 5',
    btnPasteClipboard: 'Вставить из буфера',
    btnSampleBuild: 'Пример под билд',
    btnDeleteBuild: 'Удалить импорт',
    btnResetActs: 'Сбросить прогресс',
    btnResetActsConfirm: 'Точно сбросить?',
    quickStartTitle: 'Первые 3 минуты в PoE 2: режим окна, .build и лут-фильтр NeverSink',
    qsStep1: 'В настройках графики PoE 2 включи «Оконный на весь экран» (Windowed Fullscreen), чтобы оверлей всегда был виден поверх боя.',
    qsStep2: 'Нажми «Встроить .build» в шапке Гримуара, открой дерево пассивок в игре (P) и выбери билд в меню Build Planner для встроенной подсветки нод.',
    qsStep2Web: 'Нажми «Скачать .build» в шапке Гримуара, положи файл в Documents\\My Games\\Path of Exile 2\\BuildPlanner\\ и выбери билд в дереве (P) -> Build Planner.',
    qsStep3: 'Подключи бесплатный лут-фильтр NeverSink через FilterBlade.xyz (привязка к аккаунту PoE за 30 секунд), чтобы скрыть белый хлам с Акта 2.',
    secRegex: 'Фильтр для торговца',
    secRegexHint: 'Ctrl+V у вендора',
    btnCopy: 'Копировать',
    secGear: 'Подсказки по слотам',
    secGearHint: 'В .build',
    footerSafe: 'Read-only: Client.txt и Ctrl+C, 0 доступа к памяти',
    btnCenter: 'Центр',
    apprTitle: 'Оценка предметов по Ctrl+C (RU и EN)',
    apprSub: 'Вставь текст предмета из буфера обмена PoE 2, чтобы проверить совместимость с активным билдом и сравнить с надетым слотом.',
    altCLabel: 'Отдельный хоткей Alt+C (для Exiled Exchange 2)',
    lblItemInput: 'Текст предмета из игры (Ctrl+C)',
    btnEvaluate: 'Оценить предмет',
    btnSaveEquipped: 'Запомнить как надетый',
    btnSampleBow: 'Пример: Лук RU',
    btnSampleWand: 'Пример: Жезл EN',
    btnShowPopup: 'Показать мини-попап',
    lblResult: 'Вердикт под активный билд',
    actsTitle: 'Кампания PoE 2 1.0 - Постоянные награды Актов 1-6',
    btnTestLog: 'Проверить лог',
    dictTitle: 'Перекрёстный словарь PoE 2 1.0 (EN / RU)',
    pobTitle: 'Импорт из Path of Building 2 и экспорт в родной .build',
    pobSub: 'Вставь Base64-код экспорта PoB2 или XML. Гримуар разберёт дерево, переведёт камни на русский и соберёт готовый .build для папки BuildPlanner/.',
    lblPobInput: 'Код экспорта PoB2 (Base64) или XML',
    btnImportPob: 'Загрузить билд в Гримуар',
    btnSamplePob: 'Подставить тестовый XML',
    exportBtn: 'Встроить .build',
    collapseOn: 'Развернуть (Alt+Q)',
    collapseOff: 'Свернуть (Alt+Q)',
    hudActDefault: 'АКТ 1',
    hudZoneDefault: 'Фрейторн (ур. 11)',
    hudBonusDefault: 'Король в тумане (+30 Духа)',
    gemAll: 'Все',
    gemAct1: 'Акт 1',
    gemActs23: 'Акты 2-3',
    gemEndgame: 'Атлас',
    treeS1: 'Ур. 1-18',
    treeS2: 'Ур. 19-35',
    treeAll: 'Все этапы',
    treeHoverHint: 'Наведи или кликни по узлу для поиска в игре',
    treeHoverHintEmbedded: 'Клик по узлу копирует имя · Ctrl+колесо: зум',
    dictAll: 'Все разделы',
    dictGem: 'Активные камни',
    dictSupport: 'Камни поддержки',
    dictPassive: 'Пассивные узлы',
    dictUnique: 'Уникальные',
    dictStat: 'Свойства (моды)',
    phItem: 'Класс предмета: Луки\nРедкость: Редкий...',
    phLog: 'Тест строки Client.txt (напр. Вы вошли в область Фрейторн.)',
    phDict: 'Lightning Arrow, Стрела молнии, Attack Speed, скорость атаки...',
    phPob: 'Вставь длинный код из Path of Building 2 (Import/Export -> Export)...',
    lblBuildSelect: 'Выбор стартового билда',
    ariaHud: 'Боевая панель акта',
    ariaLang: 'Язык интерфейса',
    ariaNav: 'Разделы Гримуара',
    ariaGemStage: 'Этап камней',
    ariaTreeStage: 'Этапы дерева пассивок',
    ariaZoomIn: 'Приблизить дерево',
    ariaZoomOut: 'Отдалить дерево',
    ariaDictKind: 'Фильтр типа записей',
    ariaPopup: 'Всплывающая оценка предмета',
  },
  en: {
    tabBuild: 'Build & Tree',
    tabAppraise: 'Ctrl+C Appraise',
    tabActs: 'Acts 1-6',
    tabDict: 'EN/RU Glossary',
    tabPob2: 'Import PoB2',
    railBuild: 'Build',
    railAppraise: 'Ctrl+C',
    railActs: 'Acts',
    railDict: 'Glossary',
    railPob2: 'PoB2',
    secQuickVerdictDemo: 'Sample Ctrl+C',
    secQuickOpen: 'Appraise yours →',
    hudActTitle: 'Open Acts 1-6 tracker',
    qvOpenTitle: 'Open Ctrl+C item appraiser',
    secGems: 'Skill Gem Links (EN + RU)',
    secAsc: 'Ascendancy Order (1-4)',
    btnSyncPacks: 'Update Packs',
    btnSampleUncut: 'Uncut Gem Lv 5',
    btnPasteClipboard: 'Paste Clipboard',
    btnSampleBuild: 'Sample for Build',
    btnDeleteBuild: 'Delete Import',
    btnResetActs: 'Reset Progress',
    btnResetActsConfirm: 'Confirm reset?',
    quickStartTitle: 'First 3 Minutes in PoE 2: Borderless, .build & NeverSink Filter',
    qsStep1: 'Set PoE 2 Display Mode to Windowed Fullscreen so the external overlay stays visible during combat.',
    qsStep2: 'Click Export .build in the top bar, open the passive tree (P) in-game, and load the build inside Build Planner for native node highlights.',
    qsStep2Web: 'Click Download .build in the top bar, place the JSON in Documents\\My Games\\Path of Exile 2\\BuildPlanner\\, and load it inside Build Planner (P).',
    qsStep3: 'Link a free NeverSink loot filter via FilterBlade.xyz (30-second PoE account sync) to hide clutter from Act 2 onward.',
    secRegex: 'Vendor Regex Filter',
    secRegexHint: 'Ctrl+V in vendor',
    btnCopy: 'Copy',
    secGear: 'Slot Upgrade Hints',
    secGearHint: 'In .build',
    footerSafe: 'Read-only: Client.txt & Ctrl+C, 0 memory access',
    btnCenter: 'Center',
    apprTitle: 'Ctrl+C Item Appraiser (EN & RU)',
    apprSub: 'Paste PoE 2 clipboard item text to score stats against your active build and compare with your equipped slot.',
    altCLabel: 'Use separate Alt+C hotkey (Exiled Exchange 2 safe)',
    lblItemInput: 'In-game clipboard item text (Ctrl+C)',
    btnEvaluate: 'Evaluate Item',
    btnSaveEquipped: 'Save as Equipped',
    btnSampleBow: 'Sample: RU Bow',
    btnSampleWand: 'Sample: EN Wand',
    btnShowPopup: 'Preview Popup',
    lblResult: 'Build Verdict',
    actsTitle: 'PoE 2 1.0 Campaign - Permanent Act 1-6 Rewards',
    btnTestLog: 'Parse Log Line',
    dictTitle: 'PoE 2 1.0 Cross-Language Glossary (EN / RU)',
    pobTitle: 'Path of Building 2 Importer & Native .build Exporter',
    pobSub: 'Paste a PoB2 Base64 share code or XML to inspect the tree and export a native BuildPlanner .build file.',
    lblPobInput: 'PoB2 Base64 Code or XML',
    btnImportPob: 'Load Build into Grimoire',
    btnSamplePob: 'Load Sample XML',
    exportBtn: 'Export .build',
    collapseOn: 'Expand (Alt+Q)',
    collapseOff: 'Collapse (Alt+Q)',
    hudActDefault: 'ACT 1',
    hudZoneDefault: 'Freythorn (Lv 11)',
    hudBonusDefault: 'The King in the Mists (+30 Spirit)',
    gemAll: 'All',
    gemAct1: 'Act 1',
    gemActs23: 'Acts 2-3',
    gemEndgame: 'Atlas',
    treeS1: 'Lv 1-18',
    treeS2: 'Lv 19-35',
    treeAll: 'All stages',
    treeHoverHint: 'Hover or click a node to copy for tree search',
    treeHoverHintEmbedded: 'Click node to copy name · Ctrl+wheel: zoom',
    dictAll: 'All categories',
    dictGem: 'Skill Gems',
    dictSupport: 'Support Gems',
    dictPassive: 'Passive Nodes',
    dictUnique: 'Uniques',
    dictStat: 'Modifiers',
    phItem: 'Item Class: Bows\nRarity: Rare...',
    phLog: 'Test Client.txt line (e.g. You have entered Freythorn.)',
    phDict: 'Lightning Arrow, Attack Speed, Herald of Thunder...',
    phPob: 'Paste a Path of Building 2 export code (Import/Export -> Export)...',
    lblBuildSelect: 'Starter build selector',
    ariaHud: 'Act status bar',
    ariaLang: 'Interface language',
    ariaNav: 'Grimoire sections',
    ariaGemStage: 'Skill gem stage',
    ariaTreeStage: 'Passive tree stage',
    ariaZoomIn: 'Zoom in passive tree',
    ariaZoomOut: 'Zoom out passive tree',
    ariaDictKind: 'Glossary category filter',
    ariaPopup: 'Floating item appraisal',
  },
};

function escHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

const CLASS_RU_MAP = {
  Ranger: 'Охотница',
  Witch: 'Ведьма',
  Sorceress: 'Чародейка',
  Mercenary: 'Наёмник',
  Warrior: 'Воин',
  Monk: 'Монах',
  Huntress: 'Копейщица',
  Druid: 'Друид',
  Duelist: 'Дуэлянт',
  Templar: 'Жрец',
  Shadow: 'Тень',
};

function detectInitialLang() {
  return detectInitialLangFromInputs({
    queryLang: new URLSearchParams(window.location.search).get('lang'),
    docDefaultLang: document.documentElement.dataset.defaultLang,
    storedLang: localStorage.getItem('poe2_lang'),
  });
}

const state = {
  lang: detectInitialLang(),
  tab: 'build',
  gemStage: 'all',
  collapsed: false,
  customHudActive: false,
  hasUserEval: false,
  tree: null,
  treeById: new Map(),
  gemsByEn: new Map(),
  dict: null,
  acts: [],
  builds: [],
  activeBuild: null,
  equippedItem: null,
  lastEval: null,
  doneBonuses: new Set(loadJsonStorage('poe2_done_bonuses', [])),
  treeCanvas: null,
  toastTimer: null,
  popupTimer: null,
  resetActsArmed: false,
  resetActsTimer: null,
};

const $ = (id) => document.getElementById(id);

function isNativeWebView() {
  return Boolean(window.chrome && window.chrome.webview);
}

function isEmbeddedPage() {
  return document.documentElement.classList.contains('poe2-embedded');
}

function syncBuildShareUrl(buildId) {
  if (!isEmbeddedPage() || window.location.protocol === 'file:') return;
  const defaultId = state.builds.find((b) => !b.custom)?.id || state.builds[0]?.id || '';
  const nextUrl = formatWebBuildShareUrl(window.location.href, buildId, defaultId);
  if (nextUrl !== window.location.href && window.history?.replaceState) {
    window.history.replaceState(null, '', nextUrl);
  }
  const copyTopBtn = $('copy-page-link');
  if (copyTopBtn) copyTopBtn.setAttribute('data-copy-url', nextUrl);
}

function syncTreeHintText() {
  const hintEl = $('tree-hover-info');
  if (!hintEl) return;
  const pack = I18N[state.lang];
  const needsCtrlZoom = isEmbeddedPage() && !document.fullscreenElement;
  hintEl.textContent = needsCtrlZoom ? pack.treeHoverHintEmbedded : pack.treeHoverHint;
}

function syncCampaignHudFromChecklist() {
  if (state.customHudActive || !state.acts.length) return;
  const next = findNextPendingCampaignBonus(state.acts, state.doneBonuses, state.lang);
  if (!next) return;
  $('hud-act').textContent = next.actText;
  $('hud-zone').textContent = next.zoneText;
  $('hud-bonus').textContent = next.bonusText;
  $('hud-bonus').title = next.bonusText;
}

function updateTreeNodeTooltip(node, coords) {
  const tip = $('tree-node-tooltip');
  if (!tip) return;
  if (!node || !coords) {
    tip.classList.add('hidden');
    syncTreeHintText();
    return;
  }
  const isEn = state.lang === 'en';
  const label = isEn ? node.name : (node.nameRu || node.name);
  const stats = (isEn ? node.stats : (node.statsRu || node.stats)) || [];
  const statHtml = stats.slice(0, 3).map((s) => `<div class="tree-tip-stat">${escHtml(s)}</div>`).join('');
  const clickHint = isEn ? 'Click to copy name for PoE 2 tree search' : 'Клик: скопировать имя для поиска в игре';
  tip.innerHTML = `<div class="tree-tip-title">${escHtml(label)}</div>${statHtml}<div class="tree-tip-hint">${clickHint}</div>`;
  tip.classList.remove('hidden');
  const pos = computeTreeTooltipPos({
    pointerX: coords.pointerX,
    pointerY: coords.pointerY,
    boxW: coords.boxW,
    boxH: coords.boxH,
    tipW: tip.offsetWidth || 240,
    tipH: tip.offsetHeight || 88,
  });
  tip.style.left = `${pos.left}px`;
  tip.style.top = `${pos.top}px`;
  const statFirst = stats[0] ? ` (${stats[0]})` : '';
  $('tree-hover-info').textContent = `${label}${statFirst}`;
}

function showToast(msg, durationMs = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add('hidden'), durationMs);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg);
  } catch {
    showToast(text);
  }
}

function tierDisplay(tier, lang) {
  const map = {
    upgrade: { ru: 'АПГРЕЙД', en: 'UPGRADE', cls: '' },
    usable: { ru: 'ПОДХОДИТ', en: 'USABLE', cls: 'warn' },
    sidegrade: { ru: 'РАВНЫЙ', en: 'SIDEGRADE', cls: 'warn' },
    skip: { ru: 'ПРОПУСТИТЬ', en: 'SKIP', cls: 'bad' },
    downgrade: { ru: 'СЛАБЕЕ', en: 'DOWNGRADE', cls: 'bad' },
    mismatch: { ru: 'НЕ ТОТ ТИП', en: 'WRONG TYPE', cls: 'bad' },
  };
  const info = map[tier] || { ru: 'ОЦЕНКА', en: 'SCORE', cls: 'warn' };
  return { label: info[lang], cls: info.cls };
}

function applyI18n() {
  const pack = I18N[state.lang];
  document.documentElement.lang = state.lang;
  if (!document.documentElement.classList.contains('poe2-embedded')) {
    document.title = state.lang === 'en' ? "Exile's Grimoire - PoE 2 1.0 Copilot" : 'Гримуар Изгнанника - PoE 2 1.0 Copilot';
  }
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    if (state.customHudActive && key.startsWith('hud')) continue;
    if (pack[key]) el.textContent = pack[key];
  }
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    const key = el.getAttribute('data-i18n-placeholder');
    if (pack[key]) el.setAttribute('placeholder', pack[key]);
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const key = el.getAttribute('data-i18n-aria');
    if (pack[key]) el.setAttribute('aria-label', pack[key]);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    const key = el.getAttribute('data-i18n-title');
    if (pack[key]) el.setAttribute('title', pack[key]);
  }
  const qvHead = $('qv-heading');
  if (qvHead) qvHead.textContent = quickVerdictHeading(state.hasUserEval, state.lang);
  const qs2El = document.querySelector('[data-i18n="qsStep2"]');
  if (qs2El && !isNativeWebView()) qs2El.textContent = pack.qsStep2Web;
  $('btn-export-build').textContent = exportButtonLabel(isNativeWebView(), state.lang);
  $('btn-combat-toggle').textContent = state.collapsed ? pack.collapseOn : pack.collapseOff;
  syncTreeHintText();
  syncCampaignHudFromChecklist();
  for (const b of document.querySelectorAll('.lang-btn')) {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  }
}

function renderBuildSelector() {
  const sel = $('build-select');
  sel.innerHTML = '';
  for (const b of state.builds) {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = formatBuildSelectOption(b, state.lang);
    if (state.activeBuild && b.id === state.activeBuild.id) opt.selected = true;
    sel.appendChild(opt);
  }
}

const SLOT_LABELS = {
  Weapon1: { ru: 'Оружие', en: 'Weapon' },
  Offhand1: { ru: 'Вторая рука', en: 'Offhand' },
  Helm1: { ru: 'Шлем', en: 'Helmet' },
  Amulet1: { ru: 'Амулет', en: 'Amulet' },
  Gloves1: { ru: 'Перчатки', en: 'Gloves' },
  Boots1: { ru: 'Обувь', en: 'Boots' },
  BodyArmour1: { ru: 'Нательный доспех', en: 'Body Armour' },
};

function renderActiveBuild() {
  const b = state.activeBuild;
  if (!b) return;
  const isEn = state.lang === 'en';
  $('build-title').textContent = isEn ? b.titleEn : b.titleRu;
  $('build-summary').textContent = isEn ? b.summaryEn : b.summaryRu;
  $('build-asc').textContent = isEn ? `${b.classEn} / ${b.ascEn}` : `${b.classRu}, ${b.ascRu} (${b.ascEn})`;
  $('regex-code').textContent = isEn ? b.regexEn : b.regexRu;
  $('regex-code').title = $('regex-code').textContent;

  const gemBox = $('gem-list');
  gemBox.innerHTML = '';
  const visibleSkills = filterSkillsForStage(b.skills, state.gemStage);
  const delBtn = $('btn-delete-custom-build');
  if (delBtn) delBtn.classList.toggle('hidden', !b.custom);
  for (const grp of visibleSkills) {
    const row = document.createElement('div');
    row.className = 'gem-row';
    const actName = isEn ? grp.active.en : grp.active.ru;
    const altName = isEn ? grp.active.ru : grp.active.en;
    const supNames = (grp.supports || []).map((s) => (isEn ? s.en : s.ru)).join(' + ');
    const safeAttr = ['str', 'dex', 'int'].includes(grp.active.attr) ? grp.active.attr : 'gen';
    row.innerHTML = `
      <div class="gem-top">
        <span class="gem-name"><span class="sock sock-${safeAttr}"></span>${escHtml(actName)}</span>
        <span class="gem-en">${escHtml(altName)}</span>
      </div>
      <div class="gem-supports">${escHtml(supNames)}</div>
      <div class="gem-note">${escHtml(isEn ? grp.noteEn : grp.noteRu)}</div>`;
    gemBox.appendChild(row);
  }

  const ascBox = $('asc-order');
  if (ascBox) {
    const ascSteps = isEn ? (b.ascOrderEn || []) : (b.ascOrderRu || []);
    ascBox.innerHTML = ascSteps.map((s) => `<span>${escHtml(s)}</span>`).join('');
  }

  const gearBox = $('gear-hints');
  gearBox.innerHTML = '';
  const hintsMap = isEn ? (b.gearHintsEn || b.gearHints || {}) : (b.gearHints || {});
  for (const [slot, hint] of Object.entries(hintsMap)) {
    const row = document.createElement('div');
    row.className = 'gem-row';
    const slotLabel = SLOT_LABELS[slot] ? SLOT_LABELS[slot][state.lang] : slot;
    row.innerHTML = `<div class="gem-top"><span class="gem-name">${escHtml(slotLabel)}</span></div><div class="gem-note">${escHtml(hint)}</div>`;
    gearBox.appendChild(row);
  }

  const p = b.passiveStages || {};
  const totalPts = (p.stage1?.length || 0) + (p.stage2?.length || 0) + (p.stage3?.length || 0);
  $('tree-point-count').textContent = isEn ? `${totalPts} path nodes` : `${totalPts} узлов пути`;

  if (state.treeCanvas) {
    state.treeCanvas.setBuildPath(b.startNodeId, b.passiveStages);
  }
  syncBuildShareUrl(b.id);
  const sampleText = state.hasUserEval
    ? ($('item-input').value || buildSampleItemForBuild(b, state.lang))
    : buildSampleItemForBuild(b, state.lang);
  if (!state.hasUserEval) $('item-input').value = sampleText;
  runEvaluation(sampleText, false, null, false);
}

function renderActs() {
  const grid = $('acts-grid');
  grid.innerHTML = '';
  const isEn = state.lang === 'en';
  let total = 0;
  let doneCount = 0;

  for (const act of state.acts) {
    const sec = document.createElement('div');
    sec.className = 'act-section';
    const h = document.createElement('h2');
    h.className = 'section-heading';
    h.innerHTML = `<span>${escHtml(isEn ? act.titleEn : act.titleRu)}</span><span class="section-meta mono">Lv ${escHtml(act.levelRange)}</span>`;
    sec.appendChild(h);

    for (const bonus of act.bonuses) {
      total += 1;
      const checked = state.doneBonuses.has(bonus.id);
      if (checked) doneCount += 1;
      const label = document.createElement('label');
      label.className = `bonus-row${checked ? ' done' : ''}`;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        if (cb.checked) state.doneBonuses.add(bonus.id);
        else state.doneBonuses.delete(bonus.id);
        localStorage.setItem('poe2_done_bonuses', JSON.stringify([...state.doneBonuses]));
        renderActs();
        syncCampaignHudFromChecklist();
      });
      const text = document.createElement('span');
      text.className = 'bonus-desc';
      const zName = isEn ? bonus.zoneEn : bonus.zoneRu;
      const bName = isEn ? bonus.bossEn : bonus.bossRu;
      const rew = isEn ? bonus.rewardEn : bonus.rewardRu;
      text.innerHTML = `<strong>${escHtml(zName)}</strong> (${isEn ? 'Lv' : 'ур.'} ${Number(bonus.level) || 0}): ${escHtml(bName)} - <span class="bonus-reward">${escHtml(rew)}</span>`;
      label.append(cb, text);
      sec.appendChild(label);
    }
    grid.appendChild(sec);
  }
  $('acts-progress-text').textContent = isEn
    ? `Completed ${doneCount} of ${total} permanent campaign milestones (total pool: +24 passives, +100 Spirit, +10% all elemental resists).`
    : `Выполнено ${doneCount} из ${total} постоянных наград кампании (всего в Актах 1-6: +24 очка пассивок, +100 Духа, +10% к стихийным сопротивлениям).`;
  const resetBtn = $('btn-reset-acts');
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', doneCount === 0);
    if (doneCount === 0) {
      state.resetActsArmed = false;
      clearTimeout(state.resetActsTimer);
    }
    resetBtn.textContent = state.resetActsArmed ? I18N[state.lang].btnResetActsConfirm : I18N[state.lang].btnResetActs;
  }
}

function renderDictionary() {
  const query = $('dict-search').value.trim();
  const kind = $('dict-kind').value;
  const list = $('dict-results');
  list.innerHTML = '';

  const totalEntries = (state.dict?.entries?.length || 0) + (state.dict?.stats?.length || 0);
  $('dict-count-sub').textContent = state.lang === 'en'
    ? `${totalEntries} indexed PoE 2 1.0 gems, uniques, items and modifier patterns.`
    : `В базе ${totalEntries} записей PoE 2 1.0 (камни, уники, предметы и шаблоны свойств).`;

  const hits = query
    ? searchDictionary(state.dict, query, { kind, limit: 35 })
    : selectDefaultDictionaryEntries(state.dict?.entries, kind, state.lang, 20);

  if (hits.length === 0) {
    list.innerHTML = `<div class="page-sub" style="padding:14px 0">${state.lang === 'en' ? 'No matches found.' : 'Ничего не найдено.'}</div>`;
    return;
  }

  for (const h of hits) {
    const row = document.createElement('div');
    row.className = 'dict-row';
    const copyVal = state.lang === 'en' ? h.en : h.ru;
    const kindLbl = formatDictionaryKindLabel(h.kind, state.lang);
    row.innerHTML = `
      <span class="dict-kind mono">${escHtml(kindLbl)}</span>
      <span>${escHtml(h.ru)}</span>
      <span style="color:#C2B49C">${escHtml(h.en)}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost';
    btn.style.minHeight = '28px';
    btn.textContent = state.lang === 'en' ? 'Copy' : 'Копировать';
    btn.addEventListener('click', () => copyText(copyVal, `${copyVal}`));
    row.appendChild(btn);
    list.appendChild(row);
  }
}

const UNCUT_KIND_RU = { skill: 'умений', support: 'поддержки', spirit: 'духа' };

function showSmartPopup(titleText, bodyText, cursorCtx = null) {
  const box = $('floating-popup');
  $('fp-title').textContent = titleText;
  $('fp-body').textContent = bodyText;
  if (cursorCtx && Number.isFinite(cursorCtx.cursorX)) {
    const pos = computeSmartPopupPos({
      cursorX: cursorCtx.cursorX,
      cursorY: cursorCtx.cursorY,
      screenW: cursorCtx.screenW || window.innerWidth,
      screenH: cursorCtx.screenH || window.innerHeight,
      viewportW: window.innerWidth,
      viewportH: window.innerHeight,
      popupW: 400,
      popupH: 170,
    });
    box.classList.add('cursor-placed');
    box.style.left = `${pos.left}px`;
    box.style.top = `${pos.top}px`;
  } else {
    box.classList.remove('cursor-placed');
    box.style.left = '';
    box.style.top = '';
  }
  box.classList.remove('hidden');
  clearTimeout(state.popupTimer);
  state.popupTimer = setTimeout(() => box.classList.add('hidden'), 7000);
}

function renderUncutVerdict(parsed, showPopupOnOk, cursorCtx = null) {
  const rec = recommendUncutGem(parsed, state.activeBuild);
  const isEn = state.lang === 'en';
  const names = rec.recommended.map((g) => (isEn ? g.en : `${g.ru} (${g.en})`));
  const ruKind = UNCUT_KIND_RU[rec.kind] || 'умений';
  const titleStr = isEn ? `Uncut ${rec.kind} Gem (Lv ${rec.gemLevel})` : `Неогранённый камень ${ruKind} (ур. ${rec.gemLevel})`;
  const summary = names.length > 0
    ? (isEn ? `Cut for build: ${names.slice(0, 4).join(', ')}` : `Вырезай для билда: ${names.slice(0, 4).join(', ')}`)
    : (isEn ? 'All build gems for this level are already unlocked or higher level' : 'Нужные камни открываются на более высоком уровне');

  $('fv-title').textContent = titleStr;
  $('fv-sub').textContent = summary;
  $('fv-score').textContent = `Lv ${rec.gemLevel}`;
  $('fv-tier').textContent = isEn ? 'CUT GEM' : 'ВЫРЕЗАТЬ';
  $('fv-seal').className = 'verdict-seal mono';

  $('qv-title').textContent = titleStr;
  $('qv-lines').textContent = summary;
  $('qv-num').textContent = `Lv ${rec.gemLevel}`;
  $('qv-lbl').textContent = isEn ? 'CUT GEM' : 'ВЫРЕЗАТЬ';
  $('qv-seal').className = 'verdict-seal mono';

  const hlBox = $('fv-highlights');
  hlBox.innerHTML = '';
  for (const g of rec.recommended) {
    const row = document.createElement('div');
    row.className = 'gem-row';
    row.innerHTML = `<div class="gem-top"><span class="gem-name">${escHtml(isEn ? g.en : g.ru)}</span><span class="gem-en">${escHtml(isEn ? g.ru : g.en)}</span></div>`;
    hlBox.appendChild(row);
  }
  if (showPopupOnOk) {
    showSmartPopup(titleStr, summary, cursorCtx);
  }
}

function runEvaluation(rawText, showPopupOnOk, cursorCtx = null, isUserAction = true) {
  if (isUserAction) {
    state.hasUserEval = true;
    const qvHead = $('qv-heading');
    if (qvHead) qvHead.textContent = quickVerdictHeading(true, state.lang);
  }
  const parsed = parseClipboardItem(rawText);
  if (!parsed.ok || !state.activeBuild) {
    $('fv-title').textContent = state.lang === 'en' ? 'Not a PoE 2 item' : 'Не удалось распознать предмет PoE 2';
    $('fv-sub').textContent = state.lang === 'en' ? 'Copy an item inside PoE 2 with Ctrl+C and paste it here.' : 'Скопируй предмет в PoE 2 через Ctrl+C и вставь в поле слева.';
    $('fv-score').textContent = '0';
    return;
  }
  if (parsed.uncutKind) {
    renderUncutVerdict(parsed, showPopupOnOk, cursorCtx);
    return;
  }
  const diff = compareItemsForBuild(parsed, state.equippedItem, state.activeBuild);
  const ev = diff.candidate;
  state.lastEval = { parsed, diff };

  const tierInfo = tierDisplay(diff.verdict, state.lang);
  const titleStr = `${parsed.name}${parsed.baseType && parsed.baseType !== parsed.name ? ` (${parsed.baseType})` : ''}`;
  const scoreStr = state.equippedItem ? `${diff.deltaPct >= 0 ? '+' : ''}${diff.deltaPct}%` : `${ev.score}/100`;

  // Update both full tab & right-page quick verdict
  $('fv-title').textContent = titleStr;
  $('fv-sub').textContent = parsed.weaponDps > 0
    ? `DPS ${parsed.weaponDps}, iLvl ${parsed.itemLevel}`
    : `${parsed.itemClass}, iLvl ${parsed.itemLevel}`;
  $('fv-score').textContent = scoreStr;
  $('fv-tier').textContent = tierInfo.label;
  $('fv-seal').className = `verdict-seal mono ${tierInfo.cls}`;

  $('qv-title').textContent = titleStr;
  $('qv-lines').textContent = summarizeHighlightLabels(ev.highlights, state.lang, 3)
    || (state.lang === 'en' ? 'No key stats for active build' : 'Нет ключевых статов для выбранного билда');
  $('qv-num').textContent = scoreStr;
  $('qv-lbl').textContent = tierInfo.label;
  $('qv-seal').className = `verdict-seal mono ${tierInfo.cls}`;

  const hlBox = $('fv-highlights');
  hlBox.innerHTML = '';
  for (const h of ev.highlights) {
    const row = document.createElement('div');
    row.className = 'gem-row';
    row.innerHTML = `<div class="gem-top"><span class="gem-name">${escHtml(h.line)}</span><span class="mono" style="color:#7EE3A4">+${Number(h.points) || 0}</span></div>`;
    hlBox.appendChild(row);
  }

  if (showPopupOnOk) {
    showSmartPopup(`${titleStr} (${scoreStr} ${tierInfo.label})`, $('qv-lines').textContent, cursorCtx);
  }
}

function handleExportBuild() {
  if (!state.activeBuild) return;
  const payload = exportNativePoe2Build(state.activeBuild, state.treeById, { lang: state.lang });
  const filename = buildSafeFilename(payload.name, '1.0');
  const jsonText = JSON.stringify(payload, null, 2);

  // Native WebView2 bridge (Windows overlay writes directly to BuildPlanner/ and replies via build_written)
  if (isNativeWebView()) {
    window.chrome.webview.postMessage({ type: 'write_native_build', filename, content: jsonText });
    return;
  }

  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  showToast(exportToastMessage(filename, state.lang), 6500);
}

async function handleImportPob2() {
  const raw = $('pob-input').value.trim();
  const status = $('pob-status');
  try {
    const xml = await decodePob2Code(raw);
    const parsed = parsePob2Xml(xml);
    const ascMap = state.tree.classes?.[parsed.classEn]?.ascendancies || {};
    const skills = parsed.skillGroups.map((grp) => {
      const [first, ...rest] = grp.gems;
      const resolve = (name) => {
        const hit = state.gemsByEn.get(name.toLowerCase());
        return hit
          ? { en: hit.en, ru: hit.ru, gameId: hit.gameId, attr: hit.attr, gemType: hit.gemType || '' }
          : { en: name, ru: name, gameId: '', attr: 'gen', gemType: '' };
      };
      return {
        active: resolve(first),
        supports: rest.map(resolve),
        noteRu: grp.label || 'Импорт из PoB2',
        noteEn: grp.label || 'PoB2 Import',
      };
    });

    const classRu = CLASS_RU_MAP[parsed.classEn] || parsed.classEn;
    const ascLabel = parsed.ascEn || parsed.classEn;
    const imported = {
      id: `pob2-${Date.now()}`,
      custom: true,
      classEn: parsed.classEn,
      classRu,
      ascEn: ascLabel,
      ascRu: ascLabel,
      ascInternalId: ascMap[parsed.ascEn] || '',
      ascOrderRu: [`Восхождение из PoB2: ${ascLabel}`],
      ascOrderEn: [`PoB2 Ascendancy: ${ascLabel}`],
      startNodeId: state.tree.classStarts?.[parsed.classEn] || 50459,
      titleRu: `${parsed.specTitle} (${classRu} PoB2)`,
      titleEn: `${parsed.specTitle} (${parsed.classEn} PoB2)`,
      summaryRu: parsed.notes || 'Билд импортирован из Path of Building 2 и готов к экспорту в .build.',
      summaryEn: parsed.notes || 'Imported from Path of Building 2 and ready for native .build export.',
      regexRu: state.activeBuild?.regexRu || '"скорость бега|здоровье"',
      regexEn: state.activeBuild?.regexEn || '"movement speed|maximum life"',
      weights: state.activeBuild?.weights || { life: 2.2, resist: 2.0, movement_speed: 2.4 },
      weaponClasses: [],
      passiveStages: { stage1: parsed.nodeIds, stage2: [], stage3: [] },
      skills,
      gearHints: { Weapon1: 'Импортированный билд PoB2' },
      gearHintsEn: { Weapon1: 'Imported PoB2 build' },
    };

    state.builds.unshift(imported);
    const savedCustom = loadJsonStorage('poe2_custom_builds', []);
    localStorage.setItem('poe2_custom_builds', JSON.stringify([imported, ...savedCustom].slice(0, 10)));
    localStorage.setItem('poe2_active_build_id', imported.id);
    state.activeBuild = imported;
    renderBuildSelector();
    renderActiveBuild();
    switchTab('build');
    status.textContent = '';
    showToast(state.lang === 'en' ? `Imported ${parsed.nodeIds.length} nodes from PoB2` : `Загружен билд PoB2 (${parsed.nodeIds.length} узлов)`);
  } catch (err) {
    status.textContent = `${state.lang === 'en' ? 'Error' : 'Ошибка'}: ${err.message}`;
  }
}

function switchTab(tabName) {
  state.tab = tabName;
  for (const b of document.querySelectorAll('.bm-tab')) {
    b.classList.toggle('active', b.dataset.tab === tabName);
  }
  for (const id of ['build', 'appraise', 'acts', 'dict', 'pob2']) {
    $(`view-${id}`).classList.toggle('hidden', id !== tabName);
  }
  if (tabName === 'build' && state.treeCanvas) {
    requestAnimationFrame(() => state.treeCanvas.render());
  }
}

async function handleSyncPacks() {
  try {
    const res = await fetch(`${REMOTE_PACK_BASE}/starter_builds_1_0.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const freshBuilds = await res.json();
    if (!Array.isArray(freshBuilds) || freshBuilds.length === 0) throw new Error('empty pack');
    localStorage.setItem('poe2_cached_builds', JSON.stringify(freshBuilds));
    const customBuilds = state.builds.filter((b) => b.custom);
    state.builds = [...customBuilds, ...freshBuilds];
    state.activeBuild = state.builds.find((b) => b.id === state.activeBuild?.id) || state.builds[0];
    renderBuildSelector();
    renderActiveBuild();
    showToast(state.lang === 'en' ? `Updated ${freshBuilds.length} builds from GitHub` : `Обновлено ${freshBuilds.length} билдов с GitHub`);
  } catch {
    showToast(state.lang === 'en' ? 'Offline mode: using bundled 1.0 pack' : 'Офлайн-режим: используется локальный пак 1.0');
  }
}

function applyHudZone(zoneLabel, ctx) {
  state.customHudActive = true;
  const hud = resolveHudZoneDisplay(zoneLabel, ctx, state.lang);
  if (hud.actText) $('hud-act').textContent = hud.actText;
  $('hud-zone').textContent = hud.zoneText;
  $('hud-bonus').textContent = hud.bonusText;
  $('hud-bonus').title = hud.bonusText;
}

function handleClientLogLine(line) {
  const ev = parseClientLogLine(line);
  if (!ev) return false;
  if (ev.type === 'zone') {
    applyHudZone(ev.zone, findZoneContext(ev.zone, state.acts));
    return true;
  }
  if (ev.type === 'area_code') {
    const ctx = findZoneContext(ev.code, state.acts);
    if (!ctx) return false;
    applyHudZone(state.lang === 'en' ? ctx.bonus.zoneEn : ctx.bonus.zoneRu, ctx);
    return true;
  }
  return ev.type === 'level';
}

function setCollapsedState(nextCollapsed, notifyHost = true) {
  state.collapsed = Boolean(nextCollapsed);
  $('codex-main').classList.toggle('hidden', state.collapsed);
  document.documentElement.classList.toggle('overlay-collapsed', state.collapsed);
  if (notifyHost && window.chrome && window.chrome.webview) {
    window.chrome.webview.postMessage({ type: 'set_collapsed', collapsed: state.collapsed });
  }
  applyI18n();
}

function bindNativeWebViewBridge() {
  const params = new URLSearchParams(window.location.search);
  const isNative = Boolean(window.chrome && window.chrome.webview);
  if (isNative || params.get('overlay') === '1') {
    document.documentElement.classList.add('overlay-mode');
  }
  if (!isNative) return;
  window.chrome.webview.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'clipboard_item' && msg.text) {
      $('item-input').value = msg.text;
      runEvaluation(msg.text, true, msg);
    } else if (msg.type === 'client_log_line' && msg.line) {
      handleClientLogLine(msg.line);
    } else if (msg.type === 'set_collapsed') {
      setCollapsedState(Boolean(msg.collapsed), false);
    } else if (msg.type === 'toggle_codex') {
      setCollapsedState(!state.collapsed, false);
    } else if (msg.type === 'build_written') {
      const okMsg = msg.ok
        ? (state.lang === 'en' ? `Saved to BuildPlanner: ${msg.filename}` : `Записано в BuildPlanner: ${msg.filename}`)
        : (state.lang === 'en' ? `Failed to write ${msg.filename}` : `Не удалось записать ${msg.filename}`);
      showToast(okMsg);
    } else if (msg.type === 'fullscreen_warning') {
      showToast(state.lang === 'en' ? 'Switch PoE 2 to Windowed Fullscreen for overlay' : 'Включи «Оконный на весь экран» в PoE 2 для оверлея');
    }
  });
}

function bindEvents() {
  for (const tabBtn of document.querySelectorAll('.bm-tab')) {
    tabBtn.addEventListener('click', () => switchTab(tabBtn.dataset.tab));
  }
  for (const langBtn of document.querySelectorAll('.lang-btn')) {
    langBtn.addEventListener('click', () => {
      const prevSample = $('item-input').value;
      state.lang = langBtn.dataset.lang;
      localStorage.setItem('poe2_lang', state.lang);
      if (prevSample === SAMPLE_RU_BOW && state.lang === 'en') $('item-input').value = SAMPLE_EN_BOW;
      if (prevSample === SAMPLE_EN_BOW && state.lang === 'ru') $('item-input').value = SAMPLE_RU_BOW;
      applyI18n();
      renderBuildSelector();
      renderActiveBuild();
      renderActs();
      renderDictionary();
    });
  }

  $('build-select').addEventListener('change', (e) => {
    state.activeBuild = state.builds.find((b) => b.id === e.target.value) || state.builds[0];
    localStorage.setItem('poe2_active_build_id', state.activeBuild.id);
    state.equippedItem = null;
    renderActiveBuild();
  });

  const delBuildBtn = $('btn-delete-custom-build');
  if (delBuildBtn) {
    delBuildBtn.addEventListener('click', () => {
      if (!state.activeBuild?.custom) return;
      const res = removeCustomBuildFromList(state.builds, state.activeBuild.id);
      if (!res.removed) return;
      state.builds = res.builds;
      const remainingCustom = state.builds.filter((b) => b.custom);
      localStorage.setItem('poe2_custom_builds', JSON.stringify(remainingCustom));
      state.activeBuild = state.builds.find((b) => b.id === res.nextActiveId) || state.builds[0];
      localStorage.setItem('poe2_active_build_id', state.activeBuild?.id || '');
      state.equippedItem = null;
      renderBuildSelector();
      renderActiveBuild();
      showToast(state.lang === 'en' ? 'Imported PoB2 build removed' : 'Импортированный билд PoB2 удалён');
    });
  }

  $('btn-copy-regex').addEventListener('click', () => {
    copyText($('regex-code').textContent, state.lang === 'en' ? 'Regex copied' : 'Regex скопирован в буфер');
  });

  $('btn-export-build').addEventListener('click', handleExportBuild);
  $('btn-sync-packs').addEventListener('click', handleSyncPacks);
  const hudActBtn = $('hud-act-btn');
  if (hudActBtn) {
    hudActBtn.addEventListener('click', () => {
      if (state.collapsed) setCollapsedState(false, true);
      switchTab('acts');
    });
  }
  const quickVerdictEl = $('quick-verdict');
  if (quickVerdictEl) {
    const openAppraiser = () => switchTab('appraise');
    quickVerdictEl.addEventListener('click', openAppraiser);
    quickVerdictEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAppraiser();
      }
    });
  }
  document.addEventListener('fullscreenchange', syncTreeHintText);

  for (const gBtn of document.querySelectorAll('[data-gem-stage]')) {
    gBtn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('[data-gem-stage]')) b.classList.remove('active');
      gBtn.classList.add('active');
      state.gemStage = gBtn.dataset.gemStage;
      renderActiveBuild();
    });
  }

  $('btn-combat-toggle').addEventListener('click', () => {
    setCollapsedState(!state.collapsed, true);
  });

  for (const stBtn of document.querySelectorAll('[data-stage]')) {
    stBtn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('[data-stage]')) b.classList.remove('active');
      stBtn.classList.add('active');
      state.treeCanvas?.setStageMode(stBtn.dataset.stage);
    });
  }
  $('btn-zoom-in').addEventListener('click', () => state.treeCanvas?.zoomBy(1.22));
  $('btn-zoom-out').addEventListener('click', () => state.treeCanvas?.zoomBy(0.82));
  $('btn-fit-tree').addEventListener('click', () => state.treeCanvas?.fitToActive());

  $('btn-eval-item').addEventListener('click', () => runEvaluation($('item-input').value, false));
  const pasteBtn = $('btn-paste-clipboard');
  if (pasteBtn) {
    pasteBtn.addEventListener('click', async () => {
      try {
        const clipText = (await navigator.clipboard.readText()).trim();
        if (!clipText) {
          showToast(state.lang === 'en' ? 'Clipboard is empty - press Ctrl+C on an item in PoE 2' : 'Буфер пуст - скопируй предмет в PoE 2 через Ctrl+C');
          return;
        }
        $('item-input').value = clipText;
        runEvaluation(clipText, false);
      } catch {
        $('item-input').focus();
        showToast(state.lang === 'en' ? 'Press Ctrl+V inside the box to paste your item' : 'Нажми Ctrl+V в поле выше, чтобы вставить предмет');
      }
    });
  }
  $('btn-save-equipped').addEventListener('click', () => {
    const parsed = parseClipboardItem($('item-input').value);
    if (!parsed.ok) return showToast(state.lang === 'en' ? 'Paste a valid PoE 2 item first' : 'Сначала вставь корректный предмет');
    state.equippedItem = parsed;
    showToast(state.lang === 'en' ? `Saved equipped slot: ${parsed.name}` : `Запомнен текущий слот: ${parsed.name}`);
  });
  $('btn-sample-bow').addEventListener('click', () => {
    const sample = buildSampleItemForBuild(state.activeBuild, state.lang);
    $('item-input').value = sample;
    runEvaluation(sample, false);
  });
  $('btn-sample-uncut').addEventListener('click', () => {
    $('item-input').value = SAMPLE_RU_UNCUT;
    runEvaluation(SAMPLE_RU_UNCUT, false);
  });
  $('btn-sample-wand').addEventListener('click', () => {
    $('item-input').value = SAMPLE_EN_WAND;
    runEvaluation(SAMPLE_EN_WAND, false);
  });
  const altCBox = $('toggle-alt-c');
  altCBox.checked = localStorage.getItem('poe2_alt_c_only') === '1';
  altCBox.addEventListener('change', () => {
    localStorage.setItem('poe2_alt_c_only', altCBox.checked ? '1' : '0');
    if (window.chrome && window.chrome.webview) {
      window.chrome.webview.postMessage({ type: 'set_alt_c_only', enabled: altCBox.checked });
    }
  });

  $('btn-show-popup').addEventListener('click', () => runEvaluation($('item-input').value || SAMPLE_RU_BOW, true));
  $('btn-close-popup').addEventListener('click', () => {
    clearTimeout(state.popupTimer);
    $('floating-popup').classList.add('hidden');
  });

  $('dict-search').addEventListener('input', renderDictionary);
  $('dict-kind').addEventListener('change', renderDictionary);

  $('btn-log-sim').addEventListener('click', () => {
    const ok = handleClientLogLine($('log-sim-input').value);
    showToast(ok
      ? (state.lang === 'en' ? 'HUD updated from Client.txt line' : 'HUD обновлён по строке Client.txt')
      : (state.lang === 'en' ? 'Client.txt line not recognized' : 'Строка Client.txt не распознана'));
  });

  const resetActsBtn = $('btn-reset-acts');
  if (resetActsBtn) {
    resetActsBtn.addEventListener('click', () => {
      if (!state.resetActsArmed) {
        state.resetActsArmed = true;
        resetActsBtn.textContent = I18N[state.lang].btnResetActsConfirm;
        clearTimeout(state.resetActsTimer);
        state.resetActsTimer = setTimeout(() => {
          state.resetActsArmed = false;
          resetActsBtn.textContent = I18N[state.lang].btnResetActs;
        }, 4000);
        return;
      }
      state.resetActsArmed = false;
      clearTimeout(state.resetActsTimer);
      state.doneBonuses.clear();
      localStorage.setItem('poe2_done_bonuses', '[]');
      renderActs();
      syncCampaignHudFromChecklist();
      showToast(state.lang === 'en' ? 'Acts 1-6 progress reset' : 'Прогресс Актов 1-6 сброшен');
    });
  }

  $('btn-sample-pob').addEventListener('click', () => { $('pob-input').value = SAMPLE_POB_XML; });
  const pastePobBtn = $('btn-paste-pob');
  if (pastePobBtn) {
    pastePobBtn.addEventListener('click', async () => {
      try {
        const clipText = (await navigator.clipboard.readText()).trim();
        if (!clipText) {
          showToast(state.lang === 'en' ? 'Clipboard is empty - copy a PoB2 code first' : 'Буфер пуст - скопируй код из Path of Building 2');
          return;
        }
        $('pob-input').value = clipText;
        handleImportPob2();
      } catch {
        $('pob-input').focus();
        showToast(state.lang === 'en' ? 'Press Ctrl+V inside the box to paste PoB2 code' : 'Нажми Ctrl+V в поле выше, чтобы вставить код PoB2');
      }
    });
  }
  $('btn-parse-pob').addEventListener('click', handleImportPob2);

  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyQ') {
      if (!shouldHandleCollapseShortcut(document.documentElement.classList.contains('poe2-embedded'))) return;
      e.preventDefault();
      $('btn-combat-toggle').click();
    } else if (e.key === 'Escape') {
      $('floating-popup').classList.add('hidden');
    }
  });
}

async function fetchJsonWithRetry(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    const retry = await fetch(url, { cache: 'no-store' });
    if (!retry.ok) throw new Error(`HTTP ${retry.status}`);
    return await retry.json();
  }
}

async function init() {
  applyI18n();
  const dataBase = (document.documentElement.dataset.dataBase || '../../data').replace(/\/+$/, '');
  let tree;
  let gems;
  let dict;
  let acts;
  let builds;
  try {
    [tree, gems, dict, acts, builds] = await Promise.all([
      fetchJsonWithRetry(`${dataBase}/tree_1_0.json`),
      fetchJsonWithRetry(`${dataBase}/gems_1_0.json`),
      fetchJsonWithRetry(`${dataBase}/dict_ru_en.json`),
      fetchJsonWithRetry(`${dataBase}/acts_1_6.json`),
      fetchJsonWithRetry(`${dataBase}/starter_builds_1_0.json`),
    ]);
  } catch {
    showToast(state.lang === 'en' ? 'Failed to load PoE 2 data pack' : 'Не удалось загрузить данные PoE 2');
    return;
  }

  state.tree = tree;
  state.treeById = new Map(tree.nodes.map((n) => [n.id, n]));
  state.gemsByEn = new Map(gems.map((g) => [g.en.toLowerCase(), g]));
  state.dict = dict;
  state.acts = acts;
  const cachedStarters = loadJsonStorage('poe2_cached_builds', null);
  const baseBuilds = Array.isArray(cachedStarters) && cachedStarters.length > 0 ? cachedStarters : builds;
  const customBuilds = loadJsonStorage('poe2_custom_builds', []);
  state.builds = [...(Array.isArray(customBuilds) ? customBuilds : []), ...baseBuilds];
  const params = new URLSearchParams(window.location.search);
  const initialId = resolveInitialBuildId(state.builds, {
    queryBuildId: params.get('build'),
    storedBuildId: localStorage.getItem('poe2_active_build_id'),
  });
  state.activeBuild = state.builds.find((b) => b.id === initialId) || state.builds[0];

  $('footer-stats').textContent = `PoE 2 1.0 (${tree.nodes.length} nodes, ${gems.length} gems)`;
  $('item-input').value = buildSampleItemForBuild(state.activeBuild, state.lang);

  state.treeCanvas = new PassiveTreeCanvas($('passive-tree-canvas'), tree, {
    shouldWheelZoom(e) {
      return shouldWheelZoomTree({
        embedded: isEmbeddedPage(),
        fullscreen: Boolean(document.fullscreenElement),
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
      });
    },
    shouldAllowPointerDrag(e) {
      return shouldAllowCanvasPointerDrag({
        pointerType: e.pointerType,
        embedded: isEmbeddedPage(),
        fullscreen: Boolean(document.fullscreenElement),
      });
    },
    onHover(node, coords) {
      updateTreeNodeTooltip(node, coords);
    },
    onSelect(node) {
      const isEn = state.lang === 'en';
      const copyName = isEn ? node.name : (node.nameRu || node.name);
      copyText(copyName, isEn ? `Copied for tree search: ${copyName}` : `Скопировано для поиска в дереве: ${copyName}`);
    },
  });

  bindEvents();
  bindNativeWebViewBridge();
  applyI18n();
  renderBuildSelector();
  renderActiveBuild();
  renderActs();
  renderDictionary();
  const stageEl = $('tree-stage-box');
  if (stageEl && typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => state.treeCanvas?.render());
    ro.observe(stageEl);
  }
}

init();
