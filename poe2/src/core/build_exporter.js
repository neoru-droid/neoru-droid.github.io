/**
 * Official GGG Path of Exile 2 BuildPlanner (.build JSON) serializer.
 */

const SLOT_COORD_MAP = {
  Weapon1: { inventory_id: 'Weapon1', slot_x: 0 },
  Offhand1: { inventory_id: 'Offhand1', slot_x: 0 },
  Helm1: { inventory_id: 'Helm1', slot_x: 0 },
  Amulet1: { inventory_id: 'Amulet1', slot_x: 0 },
  Ring1: { inventory_id: 'Ring1', slot_x: 0 },
  Ring2: { inventory_id: 'Ring2', slot_x: 0 },
  Gloves1: { inventory_id: 'Gloves1', slot_x: 0 },
  Boots1: { inventory_id: 'Boots1', slot_x: 0 },
  Belt1: { inventory_id: 'Belt1', slot_x: 0 },
  BodyArmour1: { inventory_id: 'BodyArmour1', slot_x: 0 },
};

function stripMarkupBraces(text) {
  return String(text || '').replace(/[{}]/g, '').trim();
}

export function buildSafeFilename(name, treeVersion = '1.0') {
  const base = name && name.trim() ? name.trim() : 'Unnamed';
  return `${base.replace(/[\\/:*?"<>|\x00-\x1F]/g, '-')} [${treeVersion}].build`;
}

function appendStagePassives(ids, label, treeById, seen, out) {
  for (const nid of ids || []) {
    if (seen.has(nid)) continue;
    seen.add(nid);
    const node = treeById.get(nid);
    if (node && node.stringId) {
      out.push({ id: node.stringId, weapon_set: 0, additional_text: label });
    }
  }
}

function buildPassivesList(passiveStages, treeById, lang) {
  const p = passiveStages || {};
  const stages = [
    [p.stage1, lang === 'en' ? 'Stage 1 (Lv 1-18)' : 'Этап 1 (ур. 1-18)'],
    [p.stage2, lang === 'en' ? 'Stage 2 (Lv 19-35)' : 'Этап 2 (ур. 19-35)'],
    [p.stage3, lang === 'en' ? 'Stage 3 (Lv 36+)' : 'Этап 3 (ур. 36+)'],
  ];
  const out = [];
  const seen = new Set();
  for (const [ids, label] of stages) {
    appendStagePassives(ids, label, treeById, seen, out);
  }
  return out;
}

function resolveLocalized(primary, fallback, defaultVal = '') {
  return primary || fallback || defaultVal;
}

function serializeSkillGroup(grp, lang) {
  const activeId = grp?.active?.gameId || '';
  if (!activeId) return null;
  const entry = { id: activeId };
  const rawNote = lang === 'en' ? resolveLocalized(grp.noteEn, grp.noteRu) : grp.noteRu;
  const note = stripMarkupBraces(rawNote);
  if (note) entry.additional_text = note;
  const supports = (grp.supports || []).map((s) => s.gameId).filter(Boolean);
  if (supports.length > 0) entry.support_skills = supports;
  return entry;
}

function buildInventorySlots(gearHints) {
  const out = [];
  for (const [slotKey, hint] of Object.entries(gearHints || {})) {
    const mapped = SLOT_COORD_MAP[slotKey];
    const cleanHint = stripMarkupBraces(hint);
    if (mapped && cleanHint) {
      out.push({ ...mapped, additional_text: cleanHint });
    }
  }
  return out;
}

function resolveTitle(build, lang) {
  const pair = lang === 'en' ? [build.titleEn, build.titleRu] : [build.titleRu, build.titleEn];
  return resolveLocalized(pair[0], pair[1], 'Unnamed');
}

export function exportNativePoe2Build(build, treeById, options = {}) {
  const lang = options.lang === 'en' ? 'en' : 'ru';
  const desc = lang === 'en' ? build.summaryEn || build.summaryRu : build.summaryRu;
  const hints = lang === 'en' ? (build.gearHintsEn || build.gearHints) : build.gearHints;
  const root = {
    name: resolveTitle(build, lang),
    author: options.author || 'neoru-droid',
    description: stripMarkupBraces(desc),
    passives: buildPassivesList(build.passiveStages, treeById, lang),
    skills: (build.skills || []).map((g) => serializeSkillGroup(g, lang)).filter(Boolean),
    inventory_slots: buildInventorySlots(hints),
  };
  if (build.ascInternalId) root.ascendancy = build.ascInternalId;
  return root;
}
