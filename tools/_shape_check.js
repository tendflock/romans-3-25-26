// One-off smoke check — assert each teach block has the fields its renderer expects.
// Mirrors the per-kind property access in app.js teachRenderers.
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const code = fs.readFileSync(path.join(__dirname, "..", "data.js"), "utf8");
const ctx = { window: {} };
new Function("window", code)(ctx.window);
const D = ctx.window.TEAM_DATA;

const errs = [];
const require_fields = {
  "grammar-flow":   { top: ["rows"],
                      row: ["ref", "role", "text", "note"] },
  "greek-terms":    { top: ["terms"],
                      row: ["greek", "gloss", "ref", "note", "cue"] },
  "image-board":    { top: ["images"],
                      row: ["alt"] /* src may be "" (placeholder); caption + source optional but expected */ },
  "catena":         { top: ["sources", "phrases"],
                      sourceFields: ["id", "label", "hue"],
                      phraseFields: ["ref", "text", "sourceId"] },
  "courtroom-chain":{ top: ["nodes"],
                      row: ["ref", "label", "note"] },
  "contrast-board": { top: ["columns"],
                      row: ["kicker", "heading", "summary", "items"] },
  "facet-board":    { top: ["term", "facets"],
                      termFields: ["ref", "label", "note"],
                      row: ["label", "heading", "text"] },
  "witness-map":    { top: ["center", "witnesses"],
                      centerFields: ["ref", "label", "note"],
                      row: ["ref", "label", "note"] },
  "verdict-hinge":  { top: ["left", "turn", "right"],
                      sideFields: ["label", "text", "items"] },
  "throne-scene":   { top: ["initialLabel", "sprinkledLabel"] /* caption optional */ },
  "tabernacle-walk":{ top: ["stations"],
                      row: ["label", "region", "note"] },
  "two-goats":      { top: ["left", "right"],
                      sideFields: ["ref", "label", "action", "text", "result"] }
};

function check(block, idx) {
  const spec = require_fields[block.kind];
  if (!spec) { errs.push(`teach[${idx}] (${block.kind}): no shape spec`); return; }
  for (const k of spec.top) {
    if (block[k] === undefined) errs.push(`teach[${idx}] (${block.kind}): missing top field "${k}"`);
  }
  if (spec.row) {
    const arrField = spec.top[0]; // first top-level array
    const arr = block[arrField];
    if (Array.isArray(arr)) {
      arr.forEach((r, i) => spec.row.forEach(f => {
        if (r[f] === undefined) errs.push(`teach[${idx}] (${block.kind}).${arrField}[${i}]: missing "${f}"`);
      }));
    }
  }
  if (spec.sourceFields) {
    (block.sources || []).forEach((s, i) => spec.sourceFields.forEach(f => {
      if (s[f] === undefined) errs.push(`teach[${idx}] catena.sources[${i}]: missing "${f}"`);
    }));
  }
  if (spec.phraseFields) {
    (block.phrases || []).forEach((p, i) => spec.phraseFields.forEach(f => {
      if (p[f] === undefined) errs.push(`teach[${idx}] catena.phrases[${i}]: missing "${f}"`);
    }));
  }
  if (spec.termFields && block.term) {
    spec.termFields.forEach(f => {
      if (block.term[f] === undefined) errs.push(`teach[${idx}] facet-board.term: missing "${f}"`);
    });
  }
  if (spec.centerFields && block.center) {
    spec.centerFields.forEach(f => {
      if (block.center[f] === undefined) errs.push(`teach[${idx}] witness-map.center: missing "${f}"`);
    });
  }
  if (spec.sideFields) {
    ["left", "right"].forEach(side => {
      if (block[side]) spec.sideFields.forEach(f => {
        if (block[side][f] === undefined) errs.push(`teach[${idx}] ${block.kind}.${side}: missing "${f}"`);
      });
    });
  }
}

D.teach.forEach(check);

// Apply / mission counts
const ac = D.apply.length, mc = D.mission.length;
if (ac !== 3) errs.push(`apply count = ${ac}, expected 3`);
if (mc !== 3) errs.push(`mission count = ${mc}, expected 3`);

// Mission tag coverage
const tags = new Set();
D.mission.forEach(q => (q.tags || []).forEach(t => tags.add(t)));
console.log(`mission tags used: ${[...tags].join(", ")}`);

// Teach kind tally
const tally = {};
D.teach.forEach(b => { tally[b.kind] = (tally[b.kind] || 0) + 1; });
console.log("teach kind tally:");
Object.entries(tally).forEach(([k, n]) => console.log(`  ${k}: ${n}`));

if (errs.length) {
  console.error(`\nFAIL — ${errs.length} shape error(s):`);
  errs.forEach(e => console.error("  - " + e));
  process.exit(1);
} else {
  console.log(`\nok — all ${D.teach.length} teach blocks match their renderer's shape; apply=${ac}; mission=${mc}.`);
}
