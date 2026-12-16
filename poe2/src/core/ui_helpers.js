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
