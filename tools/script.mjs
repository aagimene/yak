#!/usr/bin/env node
// The stability explainer's script lives in kayak/stability/script/README.md, one block per slide.
//   node tools/script.mjs apply    README.md -> the <section class="step"> blocks of kayak/stability/index.html
//   node tools/script.mjs export   index.html -> README.md (keeps the part headings and Diagram notes already there)
// No dependencies. The page itself has no build step: `apply` rewrites the HTML file in place.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const HTML = join(root, 'kayak/stability/index.html'), MD = join(root, 'kayak/stability/script/README.md');
const STEP = /    <section class="step[^"]*" data-scene="([^"]+)"[^>]*>(.*?)<\/section>\n/gs;

// Inline text: *x* is emphasis, (+x) is the "positive" colour, (-x) the "negative" colour,
// (g:x) is bold in the gravity colour, (b:x) bold in the buoyancy colour.
const toHtml = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\(g:([^)]*)\)/g, '<b class="grav">$1</b>').replace(/\(b:([^)]*)\)/g, '<b class="buoy">$1</b>').replace(/\(\+([^)]*)\)/g, '<span class="pos">$1</span>').replace(/\(-([^)]*)\)/g, '<span class="neg">$1</span>')
  .replace(/\*([^*]+)\*/g, '<em>$1</em>');
const toMd = h => h.replace(/<b class="grav">(.*?)<\/b>/g, '(g:$1)').replace(/<b class="buoy">(.*?)<\/b>/g, '(b:$1)').replace(/<span class="pos">(.*?)<\/span>/g, '(+$1)').replace(/<span class="neg">(.*?)<\/span>/g, '(-$1)')
  .replace(/<em>(.*?)<\/em>/g, '*$1*').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** README.md -> [{ id, part, text[], sub[], stages[[key, text]], list[] }]; part: the heading above the first slide of each part. */
function parse(md) {
  const slides = [];
  let cur = null, para = null, part = null;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    let m;
    if ((m = /^##\s+(.*?)\s*✓?\s*$/.exec(line)) && !line.startsWith('###')) part = m[1];
    if ((m = /^###\s+(\S+)/.exec(line))) { cur = { id: m[1], part, text: [], sub: [], stages: [], list: [] }; part = null; slides.push(cur); para = null; continue; }
    if (/^#{1,2}\s/.test(line) || /^---+$/.test(line)) { cur = null; continue; }
    if (!cur) continue;
    if (!line) { para = null; continue; }
    if (/^!\[/.test(line) || /^<img\b/.test(line) || /^diagram:/i.test(line)) { para = null; continue; }
    if ((m = /^>\s?(.*)$/.exec(line))) { cur.sub.push(m[1]); para = null; continue; }
    if ((m = /^-\s+([a-z0-9]+(?:\/[a-z0-9]+)?):\s+(.*)$/.exec(line))) { cur.stages.push([m[1], m[2]]); para = null; continue; }
    if ((m = /^\d+\.\s+(.*)$/.exec(line))) { cur.list.push(m[1]); para = null; continue; }
    if (para == null) { cur.text.push(line); para = cur.text.length - 1; } else cur.text[para] += ' ' + line;
  }
  return slides;
}

function stepHtml(s) {
  const out = [];
  if (s.id === 'title') out.push(`      <h1>${toHtml(s.text.join(' '))}</h1>`);
  else if (s.stages.length) {
    out.push(`      <p data-stage="intro" class="cur">${toHtml(s.text.join(' '))}</p>`);
    for (const [k, t] of s.stages) out.push(`      <p data-stage="${k}">${toHtml(t)}</p>`);
  } else for (const t of s.text) out.push(`      <p>${toHtml(t)}</p>`);
  for (const t of s.sub) out.push(`      <p class="sub">${toHtml(t)}</p>`);
  if (s.list.length) out.push('      <ol class="sub">', ...s.list.map(t => `        <li>${toHtml(t)}</li>`), '      </ol>');
  const part = s.part ? ` data-part="${toHtml(s.part).replace(/"/g, '&quot;')}"` : '';      // the slide navigator's headings
  return `    <section class="step${s.id === 'title' ? ' big' : ''}" data-scene="${s.id}"${part}>\n${out.join('\n')}\n    </section>\n`;
}

function apply() {
  const slides = parse(readFileSync(MD, 'utf8')), html = readFileSync(HTML, 'utf8');
  const all = [...html.matchAll(STEP)], start = all[0].index, end = all.at(-1).index + all.at(-1)[0].length;
  writeFileSync(HTML, html.slice(0, start) + slides.map(stepHtml).join('\n') + html.slice(end));
  // Report what the page cannot draw yet: ids with no scene in story.js show their text with no diagram.
  const story = readFileSync(join(root, 'kayak/assets/story.js'), 'utf8'), known = new Set([...story.matchAll(/^  ([a-zA-Z0-9]+):\s*\{ view:/gm)].map(m => m[1]));
  const before = all.map(m => m[1]), now = slides.map(s => s.id);
  console.log(`${slides.length} slides written (was ${before.length}).`);
  const fresh = now.filter(id => !known.has(id)), gone = before.filter(id => !now.includes(id));
  if (fresh.length) console.log('No diagram yet (text only):', fresh.join(', '));
  if (gone.length) console.log('Removed:', gone.join(', '));
  const empty = slides.filter(s => !s.text.length && !s.stages.length).map(s => s.id);
  if (empty.length) console.log('No text:', empty.join(', '));
}

function exportMd() {
  const old = existsSync(MD) ? readFileSync(MD, 'utf8') : '';
  // What to keep from the existing file: its intro, the part heading above each slide, and each slide's Diagram note.
  const intro = old.includes('\n---\n') ? old.slice(0, old.indexOf('\n---\n') + 5) : '', partAbove = {}, note = {};
  let part = null, id = null;
  for (const line of old.slice(intro.length).split('\n')) {
    let m;
    if ((m = /^##\s+(.*)$/.exec(line))) part = m[1];
    else if ((m = /^###\s+(\S+)/.exec(line))) { id = m[1]; if (part) { partAbove[id] = part; part = null; } }
    else if (/^diagram:/i.test(line.trim()) && id) note[id] = line.trim();
  }
  let out = intro;
  for (const m of readFileSync(HTML, 'utf8').matchAll(STEP)) {
    const [, sid, body] = m, lines = [];
    if (partAbove[sid]) out += `\n## ${partAbove[sid]}\n`;
    out += `\n### ${sid}\n\n`;
    if (existsSync(join(root, `kayak/stability/script/thumbs/${sid}.jpg`))) out += `![${sid}](thumbs/${sid}.jpg)\n\n`;
    if (note[sid]) out += note[sid] + '\n\n';
    for (const p of body.matchAll(/<(h1|p|li)([^>]*)>(.*?)<\/\1>/gs)) {
      const stage = /data-stage="([^"]+)"/.exec(p[2])?.[1], t = toMd(p[3]);
      if (p[1] === 'li') lines.push(`${lines.filter(l => /^\d+\./.test(l)).length + 1}. ${t}`);
      else if (/class="sub"/.test(p[2])) lines.push(`> ${t}`, '');
      else if (stage && stage !== 'intro') lines.push(`- ${stage}: ${t}`);
      else lines.push(t, '');
    }
    out += lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }
  writeFileSync(MD, out);
  console.log('wrote', MD);
}

const cmd = { apply, export: exportMd }[process.argv[2]];
if (cmd) cmd(); else console.log('usage: node tools/script.mjs apply | export');
