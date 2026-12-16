/**
 * Pure Path of Exile 2 (RU + EN) Ctrl+C clipboard item parser.
 */

const RARITY_MAP = {
  normal: 'normal',
  обычный: 'normal',
  magic: 'magic',
  волшебный: 'magic',
  rare: 'rare',
  редкий: 'rare',
  unique: 'unique',
  уникальный: 'unique',
  gem: 'gem',
  камень: 'gem',
  currency: 'currency',
  валюта: 'currency',
};

const WEAPON_CLASS_TOKENS = [
  'bow', 'crossbow', 'wand', 'staff', 'staves', 'mace', 'sword', 'axe', 'spear',
  'dagger', 'claw', 'sceptre', 'quarterstaff', 'flail',
  'лук', 'арбалет', 'жезл', 'посох', 'булав', 'меч', 'топор', 'копь', 'кинжал', 'когт', 'скипетр',
];

const REQ_PREFIX_MAP = [
  ['level:', 'level'], ['уровень:', 'level'],
  ['str:', 'str'], ['сила:', 'str'],
  ['dex:', 'dex'], ['ловкость:', 'dex'],
  ['int:', 'int'], ['интеллект:', 'int'],
];

const META_PREFIXES = [
  'requirements:', 'требования:', 'requires:', 'требуется:',
  'item level:', 'уровень предмета:', 'stack size:', 'размер стопки:',
  'sockets:', 'гнёзда:', 'гнезда:', 'note:', 'примечание:',
  'corrupted', 'осквернено', 'unidentified', 'неопознано',
  'mirrored', 'отражено', 'fractured item', 'расколотый предмет', 'sanctified', 'освящено',
  'physical damage:', 'физический урон:', 'elemental damage:', 'урон от стихий:',
  'critical hit chance:', 'шанс крит.', 'шанс критического удара:', 'reload time:', 'время перезарядки:',
  'armour:', 'броня:', 'evasion', 'уклонение', 'energy shield:', 'энергощит:', 'энергетический щит:',
  'runic ward:', 'рунический барьер:', 'block chance:', 'шанс блока:',
  'quality:', 'качество:', 'spirit:', 'дух:', 'charm slots:', 'ячейки оберегов:',
  'grants skill:', 'дарует умение:', 'you cannot use this item', 'вы не можете использовать',
  'right click', 'нажмите пкм', 'щёлкните правой кнопкой', 'щелкните правой кнопкой',
  'creates a ', 'создаёт камень', 'создает камень',
];

function extractAfterColon(line) {
  const idx = line.indexOf(':');
  return idx >= 0 ? line.slice(idx + 1).trim() : '';
}

function parseDamageRange(line) {
  let totalAvg = 0;
  for (const m of line.matchAll(/(\d+)\s*-\s*(\d+)/g)) {
    totalAvg += (Number(m[1]) + Number(m[2])) / 2;
  }
  return totalAvg;
}

const INLINE_REQ_PATTERNS = [
  ['level', /(?:level|уровень)\s+(\d+)/i],
  ['str', /(\d+)\s+(?:str|strength|сил)/i],
  ['dex', /(\d+)\s+(?:dex|dexterity|ловк)/i],
  ['int', /(\d+)\s+(?:int|intelligence|инт)/i],
];

function parseInlineRequirements(line) {
  const cleaned = line.replace(/\((?:unmet|augmented|не выполнено|улучшено)\)/gi, ' ');
  const req = { level: 0, str: 0, dex: 0, int: 0 };
  for (const [key, re] of INLINE_REQ_PATTERNS) {
    const m = cleaned.match(re);
    if (m) req[key] = Number(m[1]);
  }
  return req;
}

function parseRequirements(lines) {
  const req = { level: 0, str: 0, dex: 0, int: 0 };
  for (const line of lines) {
    const low = line.toLowerCase();
    const hit = REQ_PREFIX_MAP.find(([prefix]) => low.startsWith(prefix));
    if (hit) req[hit[1]] = Number((line.match(/(\d+)/) || [])[1] || 0);
  }
  return req;
}

function parseWeaponStats(sectionLines) {
  let avgHit = 0;
  let aps = 0;
  for (const line of sectionLines) {
    const low = line.toLowerCase();
    if (low.includes('damage:') || low.includes('урон')) {
      avgHit += parseDamageRange(line);
    } else if (low.startsWith('attacks per second:') || low.startsWith('атак в секунду:')) {
      const m = line.match(/([0-9]+(?:[.,][0-9]+)?)/);
      if (m) aps = Number(m[1].replace(',', '.'));
    }
  }
  return aps > 0 && avgHit > 0 ? Math.round(avgHit * aps * 10) / 10 : 0;
}

function isMetadataSection(lines) {
  const head = (lines[0] || '').toLowerCase();
  return META_PREFIXES.some((p) => head.startsWith(p));
}

function applyHeaderLine(line, state) {
  const low = line.toLowerCase();
  if (low.startsWith('item class:') || low.startsWith('класс предмета:')) {
    state.itemClass = extractAfterColon(line);
    state.lang = low.startsWith('класс') ? 'ru' : 'en';
    return;
  }
  if (low.startsWith('rarity:') || low.startsWith('редкость:')) {
    const rVal = extractAfterColon(line).toLowerCase();
    state.rarity = RARITY_MAP[rVal] || rVal;
    if (low.startsWith('редкость:')) state.lang = 'ru';
    return;
  }
  state.titleLines.push(line);
}

function parseHeaderSection(lines) {
  const state = { itemClass: '', rarity: '', lang: 'en', titleLines: [] };
  for (const raw of lines) {
    const line = raw.trim();
    if (line) applyHeaderLine(line, state);
  }
  const name = state.titleLines[0] || '';
  const baseType = state.titleLines[1] || name;
  return { itemClass: state.itemClass, rarity: state.rarity, lang: state.lang, name, baseType };
}

function tryParseWeaponDps(sec, idx, acc) {
  if (idx !== 1 || acc.weaponDps) return false;
  const dps = parseWeaponStats(sec);
  if (dps <= 0) return false;
  acc.weaponDps = dps;
  return true;
}

function detectUncutKind(header) {
  const hay = `${header.itemClass} ${header.name} ${header.baseType}`.toLowerCase();
  if (!hay.includes('uncut') && !hay.includes('неогран')) return null;
  if (hay.includes('support') || hay.includes('поддерж')) return 'support';
  if (hay.includes('spirit') || hay.includes('дух')) return 'spirit';
  return 'skill';
}

const SIMPLE_META_PREFIXES = [
  ['item level:', 'itemLevel'],
  ['уровень предмета:', 'itemLevel'],
  ['level:', 'gemLevel'],
  ['уровень:', 'gemLevel'],
];

function tryParseSimpleMeta(firstLine, acc) {
  const low = firstLine.toLowerCase();
  const hit = SIMPLE_META_PREFIXES.find(([prefix]) => low.startsWith(prefix));
  if (!hit) return false;
  acc[hit[1]] = Number((firstLine.match(/(\d+)/) || [])[1] || 0);
  return true;
}

function detectHeaderGemLevel(header) {
  const text = `${header.name} ${header.baseType}`;
  const m = text.match(/\((?:level|уровень)\s+(\d+)\)/i);
  return m ? Number(m[1]) : 0;
}

function isModHeaderLine(line) {
  return line.startsWith('{') && line.endsWith('}');
}

function applyBodySection(sec, idx, acc) {
  const firstLow = sec[0].toLowerCase();
  if (firstLow.startsWith('requirements:') || firstLow.startsWith('требования:')) {
    acc.requirements = parseRequirements(sec.slice(1));
    return;
  }
  if (firstLow.startsWith('requires:') || firstLow.startsWith('требуется:')) {
    acc.requirements = parseInlineRequirements(sec.join(' '));
    return;
  }
  if (tryParseSimpleMeta(sec[0], acc)) return;
  if (tryParseWeaponDps(sec, idx, acc)) return;
  if (!isMetadataSection(sec)) {
    acc.mods.push(...sec.filter((line) => !isModHeaderLine(line)));
  }
}

export function isWeaponClass(itemClass) {
  const low = (itemClass || '').toLowerCase();
  return WEAPON_CLASS_TOKENS.some((tok) => low.includes(tok));
}

export function parseClipboardItem(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, reason: 'empty' };
  }
  const sections = rawText
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n-{5,}\n/)
    .map((block) => block.split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((arr) => arr.length > 0);

  const header = parseHeaderSection(sections[0] || []);
  if (!header.rarity) return { ok: false, reason: 'not_poe_item' };

  const acc = { itemLevel: 0, gemLevel: 0, requirements: { level: 0, str: 0, dex: 0, int: 0 }, weaponDps: 0, mods: [] };
  for (let i = 1; i < sections.length; i += 1) {
    applyBodySection(sections[i], i, acc);
  }
  const uncutKind = detectUncutKind(header);
  if (uncutKind && acc.gemLevel === 0) {
    acc.gemLevel = detectHeaderGemLevel(header);
  }

  return { ok: true, ...header, uncutKind, isWeapon: isWeaponClass(header.itemClass), ...acc };
}
