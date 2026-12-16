/**
 * Pure UI formatting and state helpers for Exile's Grimoire.
 */

function stripBuildVersionSuffix(rawTitle) {
  const cleaned = rawTitle.replace(/\s*\([^)]*(?:1\.0|Starter|PoB2)[^)]*\)\s*$/i, '').trim();
  return cleaned || rawTitle;
}

export function formatBuildSelectOption(build, lang) {
  if (!build) return '';
  const cls = (lang === 'en' ? build.classEn : build.classRu) || '';
  const rawTitle = (lang === 'en' ? build.titleEn : build.titleRu) || '';
  const compactTitle = stripBuildVersionSuffix(rawTitle);
  return cls ? `${cls}: ${compactTitle}` : compactTitle;
}

export function shouldHandleCollapseShortcut(isEmbedded) {
  return !isEmbedded;
}

export function shouldWheelZoomTree({ embedded, fullscreen, ctrlKey, metaKey } = {}) {
  return !embedded || Boolean(fullscreen || ctrlKey || metaKey);
}

export function exportButtonLabel(isNativeWebView, lang) {
  if (lang === 'en') {
    return isNativeWebView ? 'Export .build' : 'Download .build';
  }
  return isNativeWebView ? 'Встроить .build' : 'Скачать .build';
}

export function exportToastMessage(filename, lang) {
  const dir = 'Documents\\My Games\\Path of Exile 2\\BuildPlanner\\';
  if (lang === 'en') {
    return `Downloaded ${filename} - place in ${dir}`;
  }
  return `Скачан ${filename} - положи в ${dir}`;
}

export function resolveInitialBuildId(builds, { queryBuildId, storedBuildId } = {}) {
  if (!Array.isArray(builds) || builds.length === 0) return '';
  const has = (id) => Boolean(id) && builds.some((b) => b.id === id);
  if (has(queryBuildId)) return queryBuildId;
  if (has(storedBuildId)) return storedBuildId;
  return builds[0].id || '';
}

export function formatWebBuildShareUrl(currentHref, buildId, defaultBuildId) {
  try {
    const url = new URL(currentHref);
    if (buildId && buildId !== defaultBuildId) {
      url.searchParams.set('build', buildId);
    } else {
      url.searchParams.delete('build');
    }
    return url.toString();
  } catch {
    return currentHref;
  }
}

const WEAPON_SAMPLES = [
  { match: 'crossbow', clsRu: 'Арбалеты', clsEn: 'Crossbows', nameRu: 'Громобой', baseRu: 'Тяжёлый арбалет', nameEn: 'Stormbolt', baseEn: 'Heavy Crossbow', dps: true },
  { match: 'wand', clsRu: 'Жезлы', clsEn: 'Wands', nameRu: 'Искра бури', baseRu: 'Настроенный жезл', nameEn: 'Storm Bite', baseEn: 'Attuned Wand', dps: false },
  { match: 'sceptre', clsRu: 'Скипетры', clsEn: 'Sceptres', nameRu: 'Клич пепла', baseRu: 'Ритуальный скипетр', nameEn: 'Ash Caller', baseEn: 'Omen Sceptre', dps: false },
  { match: 'quartersta', clsRu: 'Боевые посохи', clsEn: 'Quarterstaves', nameRu: 'Ледяной вихрь', baseRu: 'Боевой посох', nameEn: 'Frostweaver', baseEn: 'Crescent Quarterstaff', dps: true },
  { match: 'two hand mace', clsRu: 'Двуручные булавы', clsEn: 'Two Hand Maces', nameRu: 'Камнелом', baseRu: 'Тяжёлая кувалда', nameEn: 'Earthshatter', baseEn: 'Temple Maul', dps: true },
  { match: 'mace', clsRu: 'Одноручные булавы', clsEn: 'One Hand Maces', nameRu: 'Молот титана', baseRu: 'Шипованная булава', nameEn: 'Titan Breaker', baseEn: 'Spiked Club', dps: true },
  { match: 'spear', clsRu: 'Копья', clsEn: 'Spears', nameRu: 'Копьё грома', baseRu: 'Охотничье копьё', nameEn: 'Tempest Pike', baseEn: 'Hunting Spear', dps: true },
  { match: 'stave', clsRu: 'Посохи', clsEn: 'Staves', nameRu: 'Посох рощи', baseRu: 'Древний посох', nameEn: 'Grove Spire', baseEn: 'Gelid Staff', dps: false },
  { match: 'dagger', clsRu: 'Кинжалы', clsEn: 'Daggers', nameRu: 'Тень клинка', baseRu: 'Ритуальный кинжал', nameEn: 'Nightfang', baseEn: 'Glass Shank', dps: true },
  { match: 'sword', clsRu: 'Одноручные мечи', clsEn: 'One Hand Swords', nameRu: 'Алый клинок', baseRu: 'Широкий меч', nameEn: 'Crimson Edge', baseEn: 'Broadsword', dps: true },
];

const DEFAULT_WEAPON_SAMPLE = {
  clsRu: 'Луки', clsEn: 'Bows', nameRu: 'Бурелом', baseRu: 'Двойной лук', nameEn: 'Stormbreaker', baseEn: 'Dualstring Bow', dps: true,
};

const STAT_SAMPLE_LINES = {
  lightning_damage: { ru: 'Добавляет от 18 до 66 урона от молнии к атакам', en: 'Adds 18 to 66 Lightning Damage to Attacks' },
  cold_damage: { ru: 'Добавляет от 18 до 62 урона от холода к атакам', en: 'Adds 18 to 62 Cold Damage to Attacks' },
  fire_damage: { ru: 'Добавляет от 18 до 62 урона от огня к атакам', en: 'Adds 18 to 62 Fire Damage to Attacks' },
  chaos_damage: { ru: 'Добавляет от 16 до 54 урона от хаоса к атакам', en: 'Adds 16 to 54 Chaos Damage to Attacks' },
  physical_damage: { ru: '88% повышение физического урона', en: '88% increased Physical Damage' },
  attack_speed: { ru: '+18% к скорости атаки', en: '+18% increased Attack Speed' },
  cast_speed: { ru: '+18% к скорости сотворения чар', en: '+18% increased Cast Speed' },
  spell_damage: { ru: '56% повышение урона от чар', en: '56% increased Spell Damage' },
  spell_skills: { ru: '+2 к уровню всех камней умений чар молнии', en: '+2 to Level of all Lightning Spell Skills' },
  projectile_skills: { ru: '+2 к уровню всех умений снарядов', en: '+2 to Level of all Projectile Skills' },
  minion_damage: { ru: '45% повышение урона приспешников', en: '45% increased Minion Damage' },
  spirit: { ru: '+42 к Духу', en: '+42 to Spirit' },
  crit: { ru: '+32% к шансу критического удара', en: '+32% increased Critical Hit Chance' },
  accuracy: { ru: '+180 к меткости', en: '+180 to Accuracy Rating' },
  life: { ru: '+64 к максимуму здоровья', en: '+64 to maximum Life' },
  mana: { ru: '+58 к максимуму маны', en: '+58 to maximum Mana' },
  energy_shield: { ru: '+58 к максимуму энергощита', en: '+58 to maximum Energy Shield' },
  resist: { ru: '+28% к сопротивлению холоду', en: '+28% to Cold Resistance' },
  armour: { ru: '+85 к броне', en: '+85 to Armour' },
  evasion: { ru: '+85 к уклонению', en: '+85 to Evasion Rating' },
  str: { ru: '+26 к силе', en: '+26 to Strength' },
  dex: { ru: '+26 к ловкости', en: '+26 to Dexterity' },
  int: { ru: '+26 к интеллекту', en: '+26 to Intelligence' },
};

const SAMPLE_LABELS = {
  en: {
    itemClass: 'Item Class', rarity: 'Rarity', rare: 'Rare', ilvl: 'Item Level',
    dps: ['--------', 'Physical Damage: 32-64', 'Attacks per Second: 1.48'],
    clsKey: 'clsEn', nameKey: 'nameEn', baseKey: 'baseEn',
  },
  ru: {
    itemClass: 'Класс предмета', rarity: 'Редкость', rare: 'Редкий', ilvl: 'Уровень предмета',
    dps: ['--------', 'Физический урон: 32-64', 'Атак в секунду: 1.48'],
    clsKey: 'clsRu', nameKey: 'nameRu', baseKey: 'baseRu',
  },
};

function pickWeaponSample(weaponClasses) {
  const joined = (weaponClasses || []).join(' ').toLowerCase();
  return WEAPON_SAMPLES.find((w) => joined.includes(w.match)) || DEFAULT_WEAPON_SAMPLE;
}

function selectTopSampleStatKeys(weights) {
  const ranked = Object.entries(weights || {})
    .filter(([k, v]) => v > 0 && STAT_SAMPLE_LINES[k])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => k);
  return ranked.length >= 2 ? ranked : ['lightning_damage', 'attack_speed', 'resist', 'life'];
}

export function buildSampleItemForBuild(build, lang) {
  const loc = lang === 'en' ? 'en' : 'ru';
  const lbl = SAMPLE_LABELS[loc];
  const w = pickWeaponSample(build?.weaponClasses);
  const mods = selectTopSampleStatKeys(build?.weights).map((k) => STAT_SAMPLE_LINES[k][loc]);
  const dmgBlock = w.dps ? lbl.dps : [];
  return [
    `${lbl.itemClass}: ${w[lbl.clsKey]}`,
    `${lbl.rarity}: ${lbl.rare}`,
    w[lbl.nameKey],
    w[lbl.baseKey],
    ...dmgBlock,
    '--------',
    `${lbl.ilvl}: 20`,
    '--------',
    ...mods,
  ].join('\n');
}

export function resolveHudZoneDisplay(zone, ctx, lang) {
  const isEn = lang === 'en';
  if (ctx && ctx.bonus) {
    return {
      actText: isEn ? `ACT ${ctx.act}` : `АКТ ${ctx.act}`,
      zoneText: `${zone} (${isEn ? 'Lv' : 'ур.'} ${ctx.bonus.level})`,
      bonusText: `${isEn ? ctx.bonus.bossEn : ctx.bonus.bossRu} (${isEn ? ctx.bonus.rewardEn : ctx.bonus.rewardRu})`,
    };
  }
  return {
    actText: null,
    zoneText: zone,
    bonusText: isEn ? 'No permanent reward' : 'Без постоянной награды',
  };
}

export function quickVerdictHeading(hasUserItem, lang) {
  if (lang === 'en') {
    return hasUserItem ? 'Latest Ctrl+C' : 'Sample Ctrl+C';
  }
  return hasUserItem ? 'Последняя оценка Ctrl+C' : 'Пример Ctrl+C';
}

export function detectInitialLangFromInputs({ queryLang, docDefaultLang, storedLang }) {
  if (queryLang === 'en' || queryLang === 'ru') return queryLang;
  if (docDefaultLang === 'en' || docDefaultLang === 'ru') return docDefaultLang;
  return storedLang === 'en' ? 'en' : 'ru';
}

export function summarizeHighlightLabels(highlights, lang, limit = 3) {
  const counts = new Map();
  for (const h of highlights || []) {
    const label = lang === 'en' ? h.labelEn : h.labelRu;
    if (label) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts.entries()]
    .slice(0, limit)
    .map(([label, n]) => (n > 1 ? `${label} x${n}` : label))
    .join(', ');
}

function formatBonusEntry(actNum, bonus, lang) {
  const isEn = lang === 'en';
  const zone = isEn ? bonus.zoneEn : bonus.zoneRu;
  const boss = isEn ? bonus.bossEn : bonus.bossRu;
  const reward = isEn ? bonus.rewardEn : bonus.rewardRu;
  return {
    actText: isEn ? `ACT ${actNum}` : `АКТ ${actNum}`,
    zoneText: `${zone} (${isEn ? 'Lv' : 'ур.'} ${bonus.level})`,
    bonusText: `${boss} (${reward})`,
  };
}

export function findNextPendingCampaignBonus(acts, doneBonuses, lang) {
  if (!Array.isArray(acts) || acts.length === 0) return null;
  let total = 0;
  for (const act of acts) {
    for (const bonus of act.bonuses || []) {
      total += 1;
      if (!doneBonuses?.has(bonus.id)) {
        return formatBonusEntry(act.act, bonus, lang);
      }
    }
  }
  const isEn = lang === 'en';
  return {
    actText: isEn ? 'ACT 1-6' : 'АКТ 1-6',
    zoneText: isEn ? `Campaign ${total}/${total}` : `Кампания ${total}/${total}`,
    bonusText: isEn ? 'All permanent rewards completed' : 'Все постоянные награды получены',
  };
}

const DICT_KIND_LABELS = {
  gem: { ru: 'Камень', en: 'Skill' },
  support: { ru: 'Поддержка', en: 'Support' },
  passive: { ru: 'Пассивка', en: 'Passive' },
  unique: { ru: 'Уник', en: 'Unique' },
  stat: { ru: 'Свойство', en: 'Mod' },
  item: { ru: 'База', en: 'Base' },
};

export function formatDictionaryKindLabel(kind, lang) {
  const entry = DICT_KIND_LABELS[kind];
  if (!entry) return String(kind || '');
  return lang === 'en' ? entry.en : entry.ru;
}

export function selectDefaultDictionaryEntries(entries, kind, lang, limit = 20) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const filtered = entries.filter((e) => kind === 'all' || e.kind === kind);
  if (lang === 'en') return filtered.slice(0, limit);
  const translated = filtered.filter((e) => e.ru && e.ru !== e.en);
  return (translated.length >= limit ? translated : filtered).slice(0, limit);
}

export function computeTreeTooltipPos({ pointerX, pointerY, boxW, boxH, tipW, tipH }) {
  const gap = 16;
  const pad = 8;
  const preferLeft = pointerX + gap + tipW > boxW - pad;
  const preferTop = pointerY + gap + tipH > boxH - pad;
  const rawLeft = preferLeft ? pointerX - gap - tipW : pointerX + gap;
  const rawTop = preferTop ? pointerY - gap - tipH : pointerY + gap;
  const maxLeft = Math.max(pad, boxW - tipW - pad);
  const maxTop = Math.max(pad, boxH - tipH - pad);
  return {
    left: Math.round(Math.min(maxLeft, Math.max(pad, rawLeft))),
    top: Math.round(Math.min(maxTop, Math.max(pad, rawTop))),
  };
}

const STAGE_ORDER = { act1: 1, acts23: 2, endgame: 3 };

export function filterSkillsForStage(skills, stage) {
  if (!Array.isArray(skills)) return [];
  const limit = STAGE_ORDER[stage];
  if (!limit) return skills;
  return skills.filter((grp) => {
    const rank = STAGE_ORDER[grp.stage];
    return !rank || rank <= limit;
  });
}

export function shouldAllowCanvasPointerDrag({ pointerType, embedded, fullscreen } = {}) {
  if (pointerType !== 'touch') return true;
  return !embedded || Boolean(fullscreen);
}

export function removeCustomBuildFromList(builds, targetId) {
  if (!Array.isArray(builds) || builds.length === 0) {
    return { removed: false, builds: [], nextActiveId: '' };
  }
  const target = builds.find((b) => b.id === targetId && Boolean(b.custom));
  if (!target) {
    return { removed: false, builds, nextActiveId: targetId || builds[0].id || '' };
  }
  const nextBuilds = builds.filter((b) => b.id !== targetId);
  return { removed: true, builds: nextBuilds, nextActiveId: nextBuilds[0]?.id || '' };
}
