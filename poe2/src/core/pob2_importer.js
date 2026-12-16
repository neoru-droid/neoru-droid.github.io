/**
 * Pure Path of Building 2 (Base64 + zlib XML) decoder and parser.
 */

function base64UrlToBytes(code) {
  const clean = code.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(padded, 'base64'));
  }
  const bin = atob(padded);
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

async function inflateZlib(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).text();
}

function readAttr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m ? m[1] : '';
}

function parseNodeIdList(rawNodes) {
  if (!rawNodes) return [];
  return rawNodes
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
}

function parseGroupGems(innerXml) {
  const gems = [];
  for (const gm of innerXml.matchAll(/<Gem\b([^>]*)\/?>/g)) {
    if (readAttr(gm[1], 'enabled') === 'false') continue;
    const spec = readAttr(gm[1], 'nameSpec');
    if (spec) gems.push(spec);
  }
  return gems;
}

function extractSkillGroups(xml) {
  const groups = [];
  for (const match of xml.matchAll(/<Skill\b([^>]*)>([\s\S]*?)<\/Skill>/g)) {
    if (readAttr(match[1], 'enabled') === 'false') continue;
    const gems = parseGroupGems(match[2]);
    if (gems.length > 0) groups.push({ label: readAttr(match[1], 'label'), gems });
  }
  return groups;
}

export async function decodePob2Code(rawCode) {
  if (typeof rawCode !== 'string' || rawCode.trim().length < 8) {
    throw new Error('PoB2 code is empty or too short');
  }
  const trimmed = rawCode.trim();
  if (trimmed.startsWith('<?xml') || trimmed.startsWith('<PathOfBuilding')) {
    return trimmed;
  }
  try {
    const xml = await inflateZlib(base64UrlToBytes(trimmed));
    if (!xml.includes('<PathOfBuilding')) throw new Error('missing root tag');
    return xml;
  } catch (err) {
    throw new Error(`Invalid PoB2 build code: ${err.message}`);
  }
}

function readBuildHeader(xml) {
  const buildTag = (xml.match(/<Build\b[^>]*\/?>/) || [''])[0];
  return {
    classEn: readAttr(buildTag, 'className') || 'Ranger',
    ascEn: readAttr(buildTag, 'ascendClassName') || '',
    level: Number(readAttr(buildTag, 'level') || 1),
  };
}

export function parsePob2Xml(xml) {
  const specTag = (xml.match(/<Spec\b[^>]*\/?>/) || [''])[0];
  const notesMatch = xml.match(/<Notes>([\s\S]*?)<\/Notes>/);

  return {
    ...readBuildHeader(xml),
    specTitle: readAttr(specTag, 'title') || 'PoB2 Import',
    nodeIds: parseNodeIdList(readAttr(specTag, 'nodes')),
    skillGroups: extractSkillGroups(xml),
    notes: notesMatch ? notesMatch[1].trim() : '',
  };
}
