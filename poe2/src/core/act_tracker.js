/**
 * Pure Path of Exile 2 Client.txt log parser and Acts 1-6 permanent bonus resolver.
 */

const ZONE_PATTERNS = [
  /:\s*You have entered\s+(.+?)\.?\s*$/i,
  /:\s*Вы вошли в область\s+(.+?)\.?\s*$/i,
  /\[SCENE\]\s+Set Source\s+\[(.+?)\]\s*$/i,
];

const IGNORED_SCENES = new Set([
  '(null)',
  '(unknown)',
  'act 1', 'act 2', 'act 3', 'act 4', 'act 5', 'act 6',
  'акт 1', 'акт 2', 'акт 3', 'акт 4', 'акт 5', 'акт 6',
  'interlude', 'интерлюдия',
  'character select', 'выбор персонажа',
  'login scene', 'экран входа',
]);

const LEVEL_PATTERNS = [
  /:\s*.+?\s+is now level\s+(\d+)\b/i,
  /:\s*.+?\s+достиг(?:ла|ает)?\s+(\d+)\s+уровн/i,
];

function matchFirst(line, patterns) {
  for (const re of patterns) {
    const m = line.match(re);
    if (m) return m[1];
  }
  return null;
}

const CHAT_LINE_RE = /\]\s*[#@$&%]/;
const AREA_CODE_RE = /Generating level \d+ area "([^"]+)"/i;

export function parseClientLogLine(line) {
  if (typeof line !== 'string' || !line.trim() || CHAT_LINE_RE.test(line)) return null;
  const zone = matchFirst(line, ZONE_PATTERNS);
  if (zone) {
    const clean = zone.trim();
    if (IGNORED_SCENES.has(clean.toLowerCase())) return null;
    return clean ? { type: 'zone', zone: clean } : null;
  }
  const areaMatch = line.match(AREA_CODE_RE);
  if (areaMatch) return { type: 'area_code', code: areaMatch[1] };
  const level = matchFirst(line, LEVEL_PATTERNS);
  if (level) return { type: 'level', level: Number(level) };
  return null;
}

function normalizeZone(name) {
  return (name || '').trim().toLowerCase().replace(/\.+$/, '');
}

function zoneMatches(target, bonus) {
  if (target === normalizeZone(bonus.zoneEn) || target === normalizeZone(bonus.zoneRu)) {
    return true;
  }
  if (bonus.areaCode && target === normalizeZone(bonus.areaCode)) return true;
  return Array.isArray(bonus.aliases) && bonus.aliases.some((a) => target === normalizeZone(a));
}

export function findZoneContext(zoneName, actsData) {
  const target = normalizeZone(zoneName);
  if (!target) return null;
  for (const actObj of actsData || []) {
    const bonus = (actObj.bonuses || []).find((b) => zoneMatches(target, b));
    if (bonus) {
      return { act: actObj.act, titleRu: actObj.titleRu, titleEn: actObj.titleEn, bonus };
    }
  }
  return null;
}
