/**
 * Pure build-weighted item evaluator and equipped-slot comparator (RU + EN).
 */

const STAT_RULES = [
  { key: 'lightning_damage', labelRu: 'Урон молнией', labelEn: 'Lightning Damage', re: /(lightning damage|урона? от молнии|урон молнией)/i, norm: 40 },
  { key: 'cold_damage', labelRu: 'Урон холодом', labelEn: 'Cold Damage', re: /(cold damage|урона? от холода|урон холодом)/i, norm: 40 },
  { key: 'fire_damage', labelRu: 'Урон огнём', labelEn: 'Fire Damage', re: /(fire damage|урона? от огня|урон огнём)/i, norm: 40 },
  { key: 'chaos_damage', labelRu: 'Урон хаосом', labelEn: 'Chaos Damage', re: /(chaos damage|урона? хаосом|урон хаосом)/i, norm: 35 },
  { key: 'physical_damage', labelRu: 'Физический урон', labelEn: 'Physical Damage', re: /(physical damage|физического урона|физический урон)/i, norm: 45 },
  { key: 'attack_speed', labelRu: 'Скорость атаки', labelEn: 'Attack Speed', re: /(attack speed|скорости атаки)/i, norm: 12 },
  { key: 'cast_speed', labelRu: 'Скорость сотворения', labelEn: 'Cast Speed', re: /(cast speed|скорости сотворения)/i, norm: 12 },
  { key: 'spell_damage', labelRu: 'Урон чар', labelEn: 'Spell Damage', re: /(spell damage|урона? от чар|урон чар)/i, norm: 35 },
  { key: 'spell_skills', labelRu: '+Уровень чар', labelEn: '+Spell Skill Level', re: /(level of.*spell|уровню.*чар|уровню.*молнии)/i, norm: 1.5 },
  { key: 'projectile_skills', labelRu: '+Уровень снарядов', labelEn: '+Projectile Level', re: /(level of.*projectile|уровню.*снаряд)/i, norm: 1.5 },
  { key: 'minion_damage', labelRu: 'Урон приспешников', labelEn: 'Minion Damage', re: /(minion|приспешник)/i, norm: 25 },
  { key: 'spirit', labelRu: 'Дух', labelEn: 'Spirit', re: /(\+\d+.*spirit|\+\d+.*дух)/i, norm: 25 },
  { key: 'crit', labelRu: 'Критический удар', labelEn: 'Critical Strike', re: /(critical|критическ)/i, norm: 20 },
  { key: 'accuracy', labelRu: 'Меткость', labelEn: 'Accuracy', re: /(accuracy|меткост)/i, norm: 100 },
  { key: 'movement_speed', labelRu: 'Скорость бега', labelEn: 'Movement Speed', re: /(movement speed|скорости передвижения|скорость бега)/i, norm: 15 },
  { key: 'life', labelRu: 'Здоровье', labelEn: 'Maximum Life', re: /(maximum life|максимуму здоровья|к здоровью)/i, norm: 45 },
  { key: 'mana', labelRu: 'Мана', labelEn: 'Maximum Mana', re: /(maximum mana|максимуму маны)/i, norm: 40 },
  { key: 'energy_shield', labelRu: 'Энергощит', labelEn: 'Energy Shield', re: /(energy shield|энергощит|энергетическ[а-яё]*\s+щит)/i, norm: 40 },
  { key: 'evasion', labelRu: 'Уклонение', labelEn: 'Evasion', re: /(evasion|уклонен)/i, norm: 60 },
  { key: 'armour', labelRu: 'Броня', labelEn: 'Armour', re: /(armour|брон)/i, norm: 60 },
  { key: 'resist', labelRu: 'Сопротивления', labelEn: 'Resistance', re: /(resistance|сопротивлени)/i, norm: 20 },
  { key: 'str', labelRu: 'Сила', labelEn: 'Strength', re: /(\+\d+.*strength|\+\d+.*силе|\+\d+.*силы)/i, norm: 20 },
  { key: 'dex', labelRu: 'Ловкость', labelEn: 'Dexterity', re: /(\+\d+.*dexterity|\+\d+.*ловкост)/i, norm: 20 },
  { key: 'int', labelRu: 'Интеллект', labelEn: 'Intelligence', re: /(\+\d+.*intelligence|\+\d+.*интеллект)/i, norm: 20 },
];

function extractModMagnitude(line) {
  const cleaned = line.replace(/\(\d+(?:\.\d+)?\s*[-\u2013]\s*\d+(?:\.\d+)?\)/g, '');
  const nums = [...cleaned.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  if (nums.length === 0) return 1;
  if (nums.length >= 2 && /to|до|-/i.test(cleaned)) {
    return (nums[0] + nums[1]) / 2;
  }
  return nums[0];
}

function scoreModLine(modLine, weights) {
  const rule = STAT_RULES.find((r) => r.re.test(modLine));
  if (!rule) return null;
  const weight = weights[rule.key] || 0;
  if (weight <= 0) return null;
  const factor = Math.min(1.6, Math.max(0.45, extractModMagnitude(modLine) / rule.norm));
  return {
    key: rule.key,
    labelRu: rule.labelRu,
    labelEn: rule.labelEn,
    line: modLine,
    points: Math.round(weight * 9.5 * factor),
    priority: weight >= 2.5 ? 'top' : 'good',
  };
}

function checkWeaponCompatibility(item, build) {
  if (!item.isWeapon || !Array.isArray(build.weaponClasses) || build.weaponClasses.length === 0) {
    return true;
  }
  const clsLow = (item.itemClass || '').toLowerCase();
  return build.weaponClasses.some((w) => clsLow.includes(w.toLowerCase()));
}

function classifyTier(score, weaponMismatch) {
  if (weaponMismatch) return 'mismatch';
  if (score >= 68) return 'upgrade';
  if (score >= 40) return 'usable';
  return 'skip';
}

function classifyDelta(deltaPct, weaponMismatch) {
  if (weaponMismatch) return 'mismatch';
  if (deltaPct >= 10) return 'upgrade';
  if (deltaPct <= -10) return 'downgrade';
  return 'sidegrade';
}

function computeDpsBonus(item, weaponOk) {
  if (!weaponOk || !item.weaponDps) return 0;
  const expectedDps = 22 + Math.max(1, item.itemLevel || 12) * 4.8;
  return Math.min(26, Math.round((item.weaponDps / expectedDps) * 18));
}

export function evaluateItemForBuild(item, build) {
  if (!item || !item.ok) {
    return { score: 0, tier: 'invalid', weaponMismatch: false, highlights: [] };
  }
  const weaponOk = checkWeaponCompatibility(item, build);
  const weights = build.weights || {};
  const highlights = (item.mods || [])
    .map((line) => scoreModLine(line, weights))
    .filter(Boolean);

  const scale = item.isWeapon ? 0.82 : 1.0;
  const modScore = Math.round(highlights.reduce((acc, h) => acc + h.points, 0) * scale);
  const rawScore = modScore + computeDpsBonus(item, weaponOk);
  const score = weaponOk ? Math.min(98, rawScore) : Math.min(25, Math.round(rawScore * 0.25));
  highlights.sort((a, b) => b.points - a.points);

  return {
    score,
    tier: classifyTier(score, !weaponOk),
    weaponMismatch: !weaponOk,
    highlights: highlights.slice(0, 6),
    weaponDps: item.weaponDps || 0,
  };
}

function collectUniqueSupports(skills) {
  const seen = new Set();
  const out = [];
  const list = (skills || []).flatMap((grp) => grp.supports || []);
  for (const sup of list) {
    const key = (sup.en || '').toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ en: sup.en, ru: sup.ru, minLevel: 1 });
  }
  return out;
}

function isSpiritSkill(grp) {
  return grp.active?.gemType === 'Buff';
}

function collectUnlockedSkills(skills, level, wantSpirit) {
  return (skills || [])
    .filter((grp) => (grp.minLevel || 1) <= level && isSpiritSkill(grp) === wantSpirit)
    .map((grp) => ({ en: grp.active.en, ru: grp.active.ru, minLevel: grp.minLevel || 1, noteRu: grp.noteRu || '' }));
}

export function recommendUncutGem(item, build) {
  if (!item?.ok || !item.uncutKind || !build) {
    return { ok: false, kind: null, gemLevel: 0, recommended: [] };
  }
  const level = item.gemLevel || 1;
  const recommended = item.uncutKind === 'support'
    ? collectUniqueSupports(build.skills)
    : collectUnlockedSkills(build.skills, level, item.uncutKind === 'spirit');
  return { ok: true, kind: item.uncutKind, gemLevel: level, recommended };
}

export function compareItemsForBuild(candidateItem, equippedItem, build) {
  const candidate = evaluateItemForBuild(candidateItem, build);
  if (!equippedItem || !equippedItem.ok) {
    return { candidate, equipped: null, deltaScore: candidate.score, deltaPct: candidate.score, verdict: candidate.tier };
  }
  const equipped = evaluateItemForBuild(equippedItem, build);
  const deltaScore = candidate.score - equipped.score;
  const deltaPct = Math.round((deltaScore / Math.max(15, equipped.score)) * 100);
  return { candidate, equipped, deltaScore, deltaPct, verdict: classifyDelta(deltaPct, candidate.weaponMismatch) };
}
