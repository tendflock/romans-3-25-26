(function () {
  "use strict";

  const D = window.TEAM_DATA;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const state = {
    activeSection: "hero",
    revealedBlanks: new Set()
  };

  // Helpers — these are used by Equip in Task 12
  function renderBlankTemplate(template, blanksByKey, scopeId) {
    return template.replace(/\{([a-z])\}/g, (_, key) => {
      const blank = blanksByKey[key];
      if (!blank) return `{${key}}`;
      const id = `${scopeId}-${key}`;
      return `<button type="button" class="blank" data-blank-id="${id}" data-answer="${blank.answer}">_______</button>`;
    });
  }

  function blanksToMap(blanks) {
    const m = {};
    (blanks || []).forEach(b => { m[b.key] = b; });
    return m;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // ── HERO ─────────────────────────────────────────────────────────────
  function renderHero() {
    const el = $("#hero");
    if (!el || !D || !D.meta) return;
    const m = D.meta;
    el.innerHTML = `
      <div class="hero-inner reveal">
        <div class="hero-eyebrow">${m.passage} · TEAM</div>
        <h1 class="hero-passage">${escapeHtml(m.passage)}</h1>
        <p class="hero-burden">${escapeHtml(m.burden)}</p>
        <p class="hero-takehome">${escapeHtml(m.takeHome)}</p>
        <div class="hero-scroll-cue">scroll ↓</div>
      </div>
    `;
  }

  // Renderer dispatch — populated in later tasks
  const teachRenderers = {
    catena(el, block) {
      const sources = block.sources;
      const phrases = block.phrases;
      const sourceById = Object.fromEntries(sources.map(s => [s.id, s]));

      const head = document.createElement("div");
      head.className = "teach-head";
      head.innerHTML = `
        <h2 class="title">${escapeHtml(block.title)}</h2>
        ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
      `;
      el.appendChild(head);

      const wrap = document.createElement("div");
      wrap.className = "catena-wrap";
      wrap.innerHTML = `
        <svg class="catena-thread" aria-hidden="true" preserveAspectRatio="none">
          <line class="catena-thread-line" x1="0" y1="0" x2="0" y2="0"
                stroke="var(--ink-body)" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <ol class="catena-mosaic">
          ${phrases.map(p => {
            const src = sourceById[p.sourceId];
            const color = src ? `oklch(0.55 0.13 ${src.hue})` : "currentColor";
            const srcLabel = src ? src.label : "";
            return `
              <li class="reveal" style="--src-color: ${color};">
                <span class="v">${escapeHtml(p.ref)}</span>
                <span class="t"><span class="src-dot"></span>${escapeHtml(p.text)}</span>
                <span class="src">${escapeHtml(srcLabel)}</span>
              </li>
            `;
          }).join("")}
        </ol>
      `;
      el.appendChild(wrap);

      // Position thread line through the dots; update on resize and after fonts load.
      function positionThread() {
        const svg = wrap.querySelector(".catena-thread");
        const line = wrap.querySelector(".catena-thread-line");
        const mosaic = wrap.querySelector(".catena-mosaic");
        const dots = $$(".src-dot", mosaic);
        if (!dots.length) return;
        const wrapBox = wrap.getBoundingClientRect();
        const first = dots[0].getBoundingClientRect();
        const last = dots[dots.length - 1].getBoundingClientRect();
        const x = first.left + first.width / 2 - wrapBox.left;
        const y1 = first.top + first.height / 2 - wrapBox.top;
        const y2 = last.top + last.height / 2 - wrapBox.top;
        svg.setAttribute("viewBox", `0 0 ${wrapBox.width} ${wrapBox.height}`);
        svg.style.height = `${wrapBox.height}px`;
        line.setAttribute("x1", x);
        line.setAttribute("x2", x);
        line.setAttribute("y1", y1);
        line.setAttribute("y2", y2);
        const length = Math.abs(y2 - y1);
        line.style.strokeDasharray = length;
        line.style.strokeDashoffset = length;
        line.dataset.length = length;
        line.dataset.y1 = y1;
        line.dataset.y2 = y2;
      }

      function updateThread() {
        const line = wrap.querySelector(".catena-thread-line");
        if (!line || !line.dataset.length) return;
        const wrapBox = wrap.getBoundingClientRect();
        const vh = window.innerHeight;
        // Progress is 0 when first dot is at viewport bottom, 1 when last dot is at viewport top half.
        const y1Abs = wrapBox.top + Number(line.dataset.y1);
        const y2Abs = wrapBox.top + Number(line.dataset.y2);
        const start = y1Abs - vh * 0.7;
        const end = y2Abs - vh * 0.3;
        const total = end - start;
        const progress = total <= 0 ? 1 : Math.max(0, Math.min(1, -start / total));
        const length = Number(line.dataset.length);
        line.style.strokeDashoffset = length * (1 - progress);
      }

      function init() {
        positionThread();
        updateThread();
      }

      // Run after layout settles.
      requestAnimationFrame(init);
      window.addEventListener("resize", init);
      window.addEventListener("scroll", updateThread, { passive: true });
      // Re-run when fonts load so positions reflect final metrics.
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(init);
      }
    },

    "greek-terms"(el, block) {
      const head = document.createElement("div");
      head.className = "teach-head";
      head.innerHTML = `
        <h2 class="title">${escapeHtml(block.title)}</h2>
        ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
      `;
      el.appendChild(head);

      const stack = document.createElement("div");
      stack.className = "greek-stack";
      stack.innerHTML = block.terms.map(t => `
        <article class="greek-term reveal">
          <div class="gk-left">
            <p class="gk-greek">${escapeHtml(t.greek)}</p>
            <p class="gk-gloss">${escapeHtml(t.gloss)}</p>
            <p class="gk-ref">${escapeHtml(t.ref)}</p>
          </div>
          <div class="gk-right">
            <p class="gk-note">${escapeHtml(t.note)}</p>
            <p class="gk-cue">${escapeHtml(t.cue)}</p>
          </div>
        </article>
      `).join("");
      el.appendChild(stack);
    },

    "courtroom-chain"(el, block) {
      const head = document.createElement("div");
      head.className = "teach-head";
      head.innerHTML = `
        <h2 class="title">${escapeHtml(block.title)}</h2>
        ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
      `;
      el.appendChild(head);

      const chain = document.createElement("div");
      chain.className = "court-chain";
      chain.innerHTML = block.nodes.map((n, i) => `
        ${i > 0 ? `<div class="court-arrow" data-i="${i}">→</div>` : ""}
        <button class="court-node ${n.terminal ? "terminal" : ""}" data-i="${i}">
          <div class="cn-ref">${n.ref}</div>
          <div class="cn-label">${n.label}</div>
        </button>
      `).join("");
      el.appendChild(chain);

      const note = document.createElement("div");
      note.className = "court-note";
      note.hidden = true;
      el.appendChild(note);

      let activeIdx = null;
      function paint() {
        $$(".court-node", el).forEach(n => {
          const i = Number(n.dataset.i);
          n.dataset.state = i < activeIdx ? "passed"
                          : i === activeIdx ? "active"
                          : "upcoming";
        });
        $$(".court-arrow", el).forEach(a => {
          const i = Number(a.dataset.i);
          a.dataset.state = i <= activeIdx ? "passed" : "upcoming";
        });
      }

      chain.addEventListener("click", (e) => {
        const btn = e.target.closest(".court-node");
        if (!btn) return;
        const i = Number(btn.dataset.i);
        activeIdx = (activeIdx === i) ? null : i;
        if (activeIdx == null) {
          $$(".court-node", el).forEach(n => n.dataset.state = "upcoming");
          $$(".court-arrow", el).forEach(a => a.dataset.state = "upcoming");
          note.hidden = true;
          return;
        }
        paint();
        const n = block.nodes[activeIdx];
        note.hidden = false;
        note.innerHTML = `<strong>${n.ref}</strong> · ${n.note}`;
      });
    },

    "body-parts"(el, block) {
      const head = document.createElement("div");
      head.className = "teach-head";
      head.innerHTML = `
        <h2 class="title">${escapeHtml(block.title)}</h2>
        ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
      `;
      el.appendChild(head);

      const list = document.createElement("ol");
      list.className = "body-mosaic";
      list.innerHTML = block.phrases.map((p, i) => {
        const isClimax = !!p.climax;
        const bg = isClimax ? null : `oklch(0.92 0.05 ${p.hue})`;
        return `
          <li class="bp-line${isClimax ? " climax" : ""}"
              data-i="${i}"
              ${bg ? `style="--bp-bg: ${bg};"` : ""}>
            <span class="bp-text">${p.english}</span>
            <span class="bp-meta">— <span class="bp-part">${p.part}</span> · ${p.image} <span class="bp-ref">(${p.ref})</span></span>
          </li>
        `;
      }).join("");
      el.appendChild(list);

      const climaxIdx = block.phrases.findIndex(p => p.climax);
      let activeIdx = climaxIdx >= 0 ? climaxIdx : 0;
      function paint() {
        $$(".bp-line", el).forEach(line => {
          line.dataset.active = String(Number(line.dataset.i) === activeIdx);
        });
      }
      paint();

      list.addEventListener("click", (e) => {
        const li = e.target.closest(".bp-line");
        if (!li) return;
        activeIdx = Number(li.dataset.i);
        paint();
      });
    },

    "verdict-hinge"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="hinge-scene">
          <div class="hinge-verdict">
            <div class="hinge-label">${escapeHtml(block.left.label)}</div>
            <p>${escapeHtml(block.left.text)}</p>
            <ol>
              ${block.left.items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
            </ol>
          </div>
          <div class="hinge-turn" aria-hidden="true">
            <span>${escapeHtml(block.turn)}</span>
          </div>
          <div class="hinge-mercy">
            <div class="hinge-label">${escapeHtml(block.right.label)}</div>
            <p>${escapeHtml(block.right.text)}</p>
            <ol>
              ${block.right.items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
            </ol>
          </div>
        </div>
      `;
    },

    "grammar-flow"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="grammar-flow">
          ${block.rows.map((row, i) => `
            <article class="grammar-row ${row.emphasis ? "emphasis" : ""}">
              <div class="grammar-ref">${escapeHtml(row.ref)}</div>
              <div class="grammar-main">
                <span class="grammar-role">${escapeHtml(row.role)}</span>
                <strong>${escapeHtml(row.text)}</strong>
                <p>${escapeHtml(row.note)}</p>
              </div>
              ${i < block.rows.length - 1 ? `<div class="grammar-connector" aria-hidden="true">${escapeHtml(row.connector || "↓")}</div>` : ""}
            </article>
          `).join("")}
        </div>
      `;
    },

    "facet-board"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="facet-board">
          <div class="facet-term">
            <span>${escapeHtml(block.term.ref)}</span>
            <strong>${escapeHtml(block.term.label)}</strong>
            <p>${escapeHtml(block.term.note)}</p>
          </div>
          <div class="facet-list">
            ${block.facets.map(facet => `
              <article class="facet">
                <span>${escapeHtml(facet.label)}</span>
                <h3>${escapeHtml(facet.heading)}</h3>
                <p>${escapeHtml(facet.text)}</p>
              </article>
            `).join("")}
          </div>
        </div>
      `;
    },

    "contrast-board"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="contrast-board">
          ${block.columns.map((col, i) => `
            <article class="contrast-column ${i === 0 ? "law" : "gospel"}">
              <div class="contrast-kicker">${escapeHtml(col.kicker)}</div>
              <h3>${escapeHtml(col.heading)}</h3>
              <p>${escapeHtml(col.summary)}</p>
              <ul>
                ${col.items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}
              </ul>
            </article>
          `).join("")}
          <div class="contrast-arrow" aria-hidden="true">→</div>
        </div>
      `;
    },

    "witness-map"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="witness-map">
          <div class="witness-center">
            <span class="witness-ref">${escapeHtml(block.center.ref)}</span>
            <strong>${escapeHtml(block.center.label)}</strong>
            <em>${escapeHtml(block.center.note)}</em>
          </div>
          <div class="witness-orbit">
            ${block.witnesses.map((w, i) => `
              <article class="witness-card" style="--w-i: ${i};">
                <span>${escapeHtml(w.ref)}</span>
                <strong>${escapeHtml(w.label)}</strong>
                <p>${escapeHtml(w.note)}</p>
              </article>
            `).join("")}
          </div>
        </div>
      `;
    },

    "faith-receive"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="faith-scene">
          <div class="faith-empty">
            <div class="hand-lines" aria-hidden="true">
              <span></span><span></span><span></span><span></span>
            </div>
            <p>${escapeHtml(block.emptyHand)}</p>
          </div>
          <div class="faith-object">
            <span>${escapeHtml(block.objectLabel)}</span>
            <strong>${escapeHtml(block.object)}</strong>
          </div>
          <div class="faith-not">
            <h3>${escapeHtml(block.not.heading)}</h3>
            <ul>${block.not.items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
          </div>
        </div>
      `;
    },

    "scope-wall"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="scope-wall">
          <div class="scope-side">
            <span>${escapeHtml(block.left.ref)}</span>
            <strong>${escapeHtml(block.left.label)}</strong>
            <p>${escapeHtml(block.left.note)}</p>
          </div>
          <div class="scope-cross">
            <div class="wall-bricks" aria-hidden="true">
              ${Array.from({ length: 18 }).map(() => "<i></i>").join("")}
            </div>
            <div class="scope-center">
              <span>${escapeHtml(block.center.ref)}</span>
              <strong>${escapeHtml(block.center.label)}</strong>
              <p>${escapeHtml(block.center.note)}</p>
            </div>
          </div>
          <div class="scope-side">
            <span>${escapeHtml(block.right.ref)}</span>
            <strong>${escapeHtml(block.right.label)}</strong>
            <p>${escapeHtml(block.right.note)}</p>
          </div>
        </div>
      `;
    },

    "image-board"(el, block) {
      const images = block.images || [];
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="image-board" data-count="${images.length}">
          ${images.map(img => {
            const hasSrc = !!img.src;
            const inner = hasSrc
              ? `<img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.alt || "")}" loading="lazy">`
              : `<div class="image-placeholder" role="img" aria-label="${escapeHtml(img.alt || "image to be supplied")}">
                   <span>image to supply</span>
                 </div>`;
            return `
              <figure class="image-card">
                ${inner}
                ${img.caption ? `<figcaption>${escapeHtml(img.caption)}</figcaption>` : ""}
                ${img.source ? `<small class="source">${escapeHtml(img.source)}</small>` : ""}
              </figure>
            `;
          }).join("")}
        </div>
      `;
    },

    "throne-scene"(el, block) {
      const initial = block.initialLabel || "throne";
      const sprinkled = block.sprinkledLabel || "MERCY SEAT";
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="throne-scene">
          <svg class="throne-svg" viewBox="0 0 800 420" role="img"
               aria-label="Ark of the covenant with kapporeth lid, flanked by two cherubim. A button below sprinkles seven drops of blood onto the lid.">
            <g class="cherub left" transform="translate(150,200)">
              <path d="M0,60 q-50,-90 -90,-30 q70,-10 80,40 z" />
              <path d="M0,60 q-30,-50 -40,-90 q40,30 50,80 z" />
              <circle cx="0" cy="70" r="12" />
              <path d="M-20,80 q20,30 40,0" fill="none" stroke-width="2" />
            </g>
            <g class="cherub right" transform="translate(650,200)">
              <path d="M0,60 q50,-90 90,-30 q-70,-10 -80,40 z" />
              <path d="M0,60 q30,-50 40,-90 q-40,30 -50,80 z" />
              <circle cx="0" cy="70" r="12" />
              <path d="M-20,80 q20,30 40,0" fill="none" stroke-width="2" />
            </g>
            <text class="throne-label" x="400" y="120" text-anchor="middle" data-label="${escapeHtml(initial)}">${escapeHtml(initial)}</text>
            <line class="throne-tick" x1="320" y1="135" x2="480" y2="135" stroke-width="1" />
            <rect class="kapporeth" x="240" y="180" width="320" height="32" rx="2" />
            <rect class="ark" x="270" y="212" width="260" height="120" rx="1" />
            <g class="ark-bands" stroke-width="2" fill="none">
              <line x1="270" y1="240" x2="530" y2="240" />
              <line x1="270" y1="290" x2="530" y2="290" />
            </g>
            <g class="drops" aria-hidden="true">
              ${[0,1,2,3,4,5,6].map(i => {
                const cx = 290 + i * 36;
                return `<circle class="drop" data-i="${i}" cx="${cx}" cy="60" r="6" />`;
              }).join("")}
            </g>
          </svg>
          <div class="throne-controls">
            <button type="button" class="throne-btn" data-action="sprinkle">Sprinkle the blood</button>
            <button type="button" class="throne-btn ghost" data-action="reset">Reset</button>
          </div>
          ${block.caption ? `<p class="throne-caption">${escapeHtml(block.caption)}</p>` : ""}
        </div>
      `;
      const svg = el.querySelector(".throne-svg");
      const label = svg.querySelector(".throne-label");
      const drops = $$(".drop", svg);
      function sprinkle() {
        svg.classList.add("sprinkled");
        drops.forEach((d, i) => {
          d.style.setProperty("--delay", `${i * 0.18}s`);
          d.classList.remove("animating");
          // force reflow so re-trigger works
          void d.getBoundingClientRect();
          d.classList.add("animating");
        });
        label.textContent = sprinkled;
      }
      function reset() {
        svg.classList.remove("sprinkled");
        drops.forEach(d => d.classList.remove("animating"));
        label.textContent = initial;
      }
      el.addEventListener("click", (e) => {
        const btn = e.target.closest(".throne-btn");
        if (!btn) return;
        if (btn.dataset.action === "sprinkle") sprinkle();
        else if (btn.dataset.action === "reset") reset();
      });
    },

    "tabernacle-walk"(el, block) {
      const stations = block.stations || [];
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="tabwalk">
          <div class="tabwalk-stage">
            <svg class="tabwalk-svg" viewBox="0 0 800 360" role="img"
                 aria-label="Tabernacle floor plan. Outer court on the left, holy place center, holy of holies on the right with the ark. A small marker tracks the high priest moving through five stations of the Day of Atonement.">
              <rect class="court"  x="20"  y="60"  width="540" height="240" rx="2" />
              <rect class="holy"   x="240" y="100" width="280" height="160" rx="2" />
              <rect class="hoh"    x="440" y="100" width="80"  height="160" rx="2" />
              <line class="veil" x1="440" y1="100" x2="440" y2="260" stroke-width="3" />
              <rect class="altar" x="80"  y="170" width="40" height="40" />
              <rect class="ark-icon" x="465" y="155" width="30" height="50" />
              <text class="map-label" x="160" y="50">outer court</text>
              <text class="map-label" x="350" y="92">holy place</text>
              <text class="map-label" x="480" y="92" text-anchor="middle">holy of holies</text>
              <text class="map-label" x="100" y="225" text-anchor="middle">altar</text>
              <text class="map-label" x="480" y="220" text-anchor="middle">ark</text>
              <g class="scapegoat" transform="translate(560,180)">
                <ellipse cx="0" cy="0" rx="20" ry="10" />
                <circle cx="18" cy="-4" r="6" />
                <line x1="-12" y1="8" x2="-12" y2="16" stroke-width="2" />
                <line x1="12" y1="8" x2="12" y2="16" stroke-width="2" />
              </g>
              <circle class="priest" cx="100" cy="190" r="8" />
              <g class="blood-on-ark" aria-hidden="true">
                <circle class="ark-drop" cx="475" cy="135" r="3" />
                <circle class="ark-drop" cx="483" cy="138" r="3" />
                <circle class="ark-drop" cx="468" cy="138" r="3" />
              </g>
            </svg>
            <p class="tabwalk-note" aria-live="polite"></p>
          </div>
          <ol class="tabwalk-stations">
            ${stations.map((s, i) => `
              <li>
                <button type="button" class="tabwalk-step" data-i="${i}" data-region="${escapeHtml(s.region)}">
                  <span class="num">${i + 1}</span>
                  <span class="lbl">${escapeHtml(s.label)}</span>
                </button>
              </li>
            `).join("")}
            <li>
              <button type="button" class="tabwalk-step ghost" data-i="-1" data-region="reset">
                <span class="num">·</span>
                <span class="lbl">reset</span>
              </button>
            </li>
          </ol>
        </div>
      `;
      // Approximate region centers in viewBox coords.
      const regions = {
        court:  { x: 100, y: 190 },
        altar:  { x: 100, y: 190 },
        veil:   { x: 430, y: 180 },
        ark:    { x: 480, y: 180 },
        exit:   { x: 740, y: 180 }
      };
      const tabwalk = el.querySelector(".tabwalk");
      const svg = el.querySelector(".tabwalk-svg");
      const priest = svg.querySelector(".priest");
      const note = el.querySelector(".tabwalk-note");
      const steps = $$(".tabwalk-step", el);

      function go(i, region) {
        steps.forEach(s => s.dataset.state = (Number(s.dataset.i) === i ? "active" : ""));
        tabwalk.dataset.region = region;
        if (region === "reset") {
          priest.setAttribute("cx", regions.court.x);
          priest.setAttribute("cy", regions.court.y);
          note.textContent = "";
          return;
        }
        const r = regions[region] || regions.court;
        priest.setAttribute("cx", r.x);
        priest.setAttribute("cy", r.y);
        const station = stations[i];
        note.textContent = station ? station.note || "" : "";
      }

      tabwalk.addEventListener("click", (e) => {
        const btn = e.target.closest(".tabwalk-step");
        if (!btn) return;
        go(Number(btn.dataset.i), btn.dataset.region);
      });
    },

    "two-goats"(el, block) {
      el.innerHTML = `
        <div class="teach-head">
          <h2 class="title">${escapeHtml(block.title)}</h2>
          ${block.blurb ? `<p class="blurb">${escapeHtml(block.blurb)}</p>` : ""}
        </div>
        <div class="two-goats">
          <article class="goat-scene goat-left">
            <span class="goat-eyebrow">${escapeHtml(block.left.ref)}</span>
            <h3 class="goat-label">${escapeHtml(block.left.label)}</h3>
            <div class="goat-stage" data-action="${escapeHtml(block.left.action)}">
              <svg class="goat-svg" viewBox="0 0 280 220" role="img"
                   aria-label="The LORD's goat is slain; a blood arrow rises to the mercy seat above.">
                <rect class="mini-kapporeth" x="100" y="20" width="80" height="14" rx="2" />
                <text class="mini-kap-label" x="140" y="14" text-anchor="middle">kapporeth</text>
                <g class="blood-arrow">
                  <line x1="140" y1="160" x2="140" y2="46" stroke-width="4" />
                  <polygon points="132,52 148,52 140,38" />
                </g>
                <g class="goat" transform="translate(140,180)">
                  <ellipse cx="0" cy="0" rx="38" ry="16" />
                  <circle cx="34" cy="-6" r="10" />
                  <line x1="-22" y1="14" x2="-22" y2="28" stroke-width="3" />
                  <line x1="20" y1="14" x2="20" y2="28" stroke-width="3" />
                </g>
              </svg>
              <button type="button" class="goat-btn" data-side="left">sprinkle the blood</button>
            </div>
            <p class="goat-text">${escapeHtml(block.left.text)}</p>
            <p class="goat-result">${escapeHtml(block.left.result)}</p>
          </article>
          <article class="goat-scene goat-right">
            <span class="goat-eyebrow">${escapeHtml(block.right.ref)}</span>
            <h3 class="goat-label">${escapeHtml(block.right.label)}</h3>
            <div class="goat-stage" data-action="${escapeHtml(block.right.action)}">
              <svg class="goat-svg" viewBox="0 0 280 220" role="img"
                   aria-label="The scapegoat is sent into the wilderness, sliding out of frame to the right.">
                <line class="ground" x1="0" y1="200" x2="280" y2="200" stroke-dasharray="4 6" stroke-width="2" />
                <text class="wilderness-label" x="248" y="40" text-anchor="end">wilderness →</text>
                <g class="goat goat-walking" transform="translate(80,180)">
                  <ellipse cx="0" cy="0" rx="38" ry="16" />
                  <circle cx="34" cy="-6" r="10" />
                  <line x1="-22" y1="14" x2="-22" y2="28" stroke-width="3" />
                  <line x1="20" y1="14" x2="20" y2="28" stroke-width="3" />
                </g>
              </svg>
              <button type="button" class="goat-btn" data-side="right">send the scapegoat</button>
            </div>
            <p class="goat-text">${escapeHtml(block.right.text)}</p>
            <p class="goat-result">${escapeHtml(block.right.result)}</p>
          </article>
          ${block.bottom ? `<p class="two-goats-bottom">${escapeHtml(block.bottom)}</p>` : ""}
        </div>
      `;
      el.addEventListener("click", (e) => {
        const btn = e.target.closest(".goat-btn");
        if (!btn) return;
        const scene = btn.closest(".goat-scene");
        if (!scene) return;
        scene.classList.toggle("active");
      });
    }
  };

  function renderTeach() {
    const mount = $("#teach-blocks");
    if (!mount || !D || !D.teach) return;
    mount.innerHTML = "";
    D.teach.forEach((block, i) => {
      const renderer = teachRenderers[block.kind];
      if (!renderer) {
        console.warn(`No renderer for teach kind "${block.kind}"`);
        return;
      }
      const blockEl = document.createElement("article");
      blockEl.className = `teach-block teach-block--${block.kind} reveal`;
      blockEl.dataset.kind = block.kind;
      blockEl.dataset.index = String(i);
      renderer(blockEl, block);
      mount.appendChild(blockEl);
    });
  }

  function fillBlank(btn) {
    if (btn.classList.contains("filled")) return;
    btn.textContent = btn.dataset.answer;
    btn.classList.add("filled");
    state.revealedBlanks.add(btn.dataset.blankId);
  }

  function renderEquip() {
    const mount = $("#equip-panel");
    if (!mount || !D || !D.equip) return;
    const eq = D.equip;

    const bigIdeaMap = blanksToMap(eq.bigIdea.blanks);
    const bigIdeaHtml = renderBlankTemplate(eq.bigIdea.template, bigIdeaMap, "bi");

    const moveCards = eq.movements.map((mv, i) => {
      const nameMap = { a: { answer: mv.nameBlank.answer } };
      const nameHtml = renderBlankTemplate(mv.nameTemplate, nameMap, `mv${i}-name`);
      const christMap = blanksToMap(mv.christ.blanks);
      const christHtml = renderBlankTemplate(mv.christ.template, christMap, `mv${i}-ch`);
      return `
        <article class="eq-card">
          <div class="eq-card-roman">${mv.roman}</div>
          <div class="eq-card-name">${nameHtml}</div>
          <div class="eq-card-ref">${mv.ref}</div>
          <div class="eq-card-summary">${mv.summary}</div>
          <div class="eq-card-christ"><em>${christHtml}</em></div>
        </article>
      `;
    }).join("");

    const tw = eq.thisWeek;
    const twHtml = renderBlankTemplate(tw.template, blanksToMap(tw.blanks), "tw");

    mount.innerHTML = `
      <p class="eq-bigidea">${bigIdeaHtml}</p>
      <div class="eq-cards">${moveCards}</div>
      <p class="eq-thisweek"><span class="eyebrow-inline">This week</span>${twHtml}</p>
      <div class="eq-actions">
        <button type="button" class="reveal-all" id="equip-reveal-all">Reveal all <kbd>r</kbd></button>
      </div>
    `;

    mount.addEventListener("click", (e) => {
      const blank = e.target.closest(".blank");
      if (blank) { fillBlank(blank); return; }
      if (e.target.closest("#equip-reveal-all")) {
        $$(".blank", mount).forEach(b => fillBlank(b));
      }
    });
  }
  function renderApply() {
    return renderSlides("#apply-slides", D.apply, "APPLY");
  }
  function renderMission() {
    return renderSlides("#mission-slides", D.mission, "MISSION");
  }

  function renderSlides(mountSel, items, label) {
    const mount = $(mountSel);
    if (!mount || !items) return;
    const total = items.length;
    mount.innerHTML = items.map((q, i) => {
      const dots = items.map((_, k) => `<span class="dot ${k === i ? "active" : ""}"></span>`).join("");
      return `
        <article class="slide reveal" data-i="${i}">
          <div class="eyebrow">${label} · ${i + 1} of ${total}</div>
          <p class="question">${escapeHtml(q.question)}</p>
          <div class="pagination">${dots}</div>
        </article>
      `;
    }).join("");
  }
  function renderSendOut() {
    const mount = $("#send-out-panel");
    if (!mount || !D || !D.sendOut) return;
    const so = D.sendOut;
    const link = so.deeperLink
      ? `<p class="send-link"><a href="${so.deeperLink.url}" target="_blank" rel="noopener">${so.deeperLink.label} →</a></p>`
      : "";
    mount.innerHTML = `
      <p class="send-th">Take-home truth</p>
      <p class="send-truth"><em>${escapeHtml(so.takeHome)}</em></p>
      ${link}
    `;
  }
  function renderRail() {
    const rail = $("#rail");
    if (!rail) return;
    const stops = [
      { id: "hero",      letter: "·" },
      { id: "teach",     letter: "T" },
      { id: "equip",     letter: "E" },
      { id: "apply",     letter: "A" },
      { id: "mission",   letter: "M" },
      { id: "send-out",  letter: "·" }
    ];
    rail.innerHTML = stops.map(s =>
      `<button class="rail-letter" data-target="${s.id}" data-state="upcoming"
               aria-label="Jump to ${s.id}">${s.letter}</button>`
    ).join("");
    rail.addEventListener("click", (e) => {
      const btn = e.target.closest(".rail-letter");
      if (!btn) return;
      const target = document.getElementById(btn.dataset.target);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function setupRailObserver() {
    const stops = ["hero", "teach", "equip", "apply", "mission", "send-out"];
    const sections = stops.map(id => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    let active = "hero";
    function paint() {
      $$(".rail-letter").forEach(btn => {
        const t = btn.dataset.target;
        const tIdx = stops.indexOf(t);
        const aIdx = stops.indexOf(active);
        if (tIdx < aIdx) btn.dataset.state = "passed";
        else if (tIdx === aIdx) btn.dataset.state = "active";
        else btn.dataset.state = "upcoming";
      });
    }
    paint();

    const obs = new IntersectionObserver((entries) => {
      const visible = entries.filter(e => e.isIntersecting);
      if (visible.length) {
        visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        active = visible[0].target.id;
        state.activeSection = active;
        paint();
      }
    }, { rootMargin: "-30% 0px -50% 0px", threshold: [0, 0.25, 0.5, 0.75] });

    sections.forEach(s => obs.observe(s));
  }
  function setupKeyboard() {
    const sectionIds = ["hero", "teach", "equip", "apply", "mission", "send-out"];

    function scrollSlide(dir) {
      const sec = state.activeSection;
      if (sec !== "apply" && sec !== "mission") return false;
      const mountSel = sec === "apply" ? "#apply-slides" : "#mission-slides";
      const slides = $$(`${mountSel} > .slide`);
      if (!slides.length) return false;
      const viewMid = window.scrollY + window.innerHeight / 2;
      let curIdx = 0;
      slides.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const top = window.scrollY + r.top;
        if (top < viewMid) curIdx = i;
      });
      const next = Math.max(0, Math.min(slides.length - 1, curIdx + dir));
      slides[next].scrollIntoView({ behavior: "smooth", block: "start" });
      return true;
    }

    function jump(idx) {
      const id = sectionIds[idx];
      const t = id ? document.getElementById(id) : null;
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    window.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, [contenteditable]")) return;
      switch (e.key) {
        case "ArrowDown":
        case " ":
        case "PageDown":
          if (scrollSlide(+1)) e.preventDefault();
          break;
        case "ArrowUp":
        case "PageUp":
          if (scrollSlide(-1)) e.preventDefault();
          break;
        case "1": jump(1); e.preventDefault(); break;
        case "2": jump(2); e.preventDefault(); break;
        case "3": jump(3); e.preventDefault(); break;
        case "4": jump(4); e.preventDefault(); break;
        case "Home": jump(0); e.preventDefault(); break;
        case "End":  jump(5); e.preventDefault(); break;
        case "r":
          if (state.activeSection === "equip") {
            $$(".blank").forEach(b => fillBlank(b));
            e.preventDefault();
          }
          break;
        case "f":
          if (document.fullscreenElement) document.exitFullscreen();
          else document.documentElement.requestFullscreen().catch(() => {});
          e.preventDefault();
          break;
        case "?":
          toggleKbdHelp();
          e.preventDefault();
          break;
        case "Escape":
          if (document.fullscreenElement) document.exitFullscreen();
          $("#kbd-help").hidden = true;
          break;
      }
    });
  }

  function toggleKbdHelp() {
    const el = $("#kbd-help");
    if (!el) return;
    if (el.hidden) {
      el.hidden = false;
      el.innerHTML = `
        <div class="kbd-help-card">
          <h3>Keyboard</h3>
          <ul>
            <li><kbd>↓</kbd>/<kbd>Space</kbd>/<kbd>PgDn</kbd> — advance</li>
            <li><kbd>↑</kbd>/<kbd>PgUp</kbd> — back</li>
            <li><kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd>/<kbd>4</kbd> — Teach / Equip / Apply / Mission</li>
            <li><kbd>Home</kbd>/<kbd>End</kbd> — top / bottom</li>
            <li><kbd>r</kbd> — reveal all blanks (in Equip)</li>
            <li><kbd>f</kbd> — fullscreen</li>
            <li><kbd>Esc</kbd> — exit fullscreen / close help</li>
          </ul>
        </div>
      `;
      el.addEventListener("click", () => { el.hidden = true; }, { once: true });
    } else {
      el.hidden = true;
    }
  }

  function setupReveal() {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }),
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
    );
    $$(".reveal").forEach(el => obs.observe(el));
  }

  function init() {
    if (!D) {
      console.error("window.TEAM_DATA is missing");
      return;
    }
    renderHero();
    renderTeach();
    renderEquip();
    renderApply();
    renderMission();
    renderSendOut();
    renderRail();
    setupRailObserver();
    setupKeyboard();
    setupReveal();
    if (D.mission) {
      const seen = new Set();
      D.mission.forEach(q => (q.tags || []).forEach(t => seen.add(t)));
      const need = ["evangelism", "apologetics", "home", "abroad"];
      const missing = need.filter(t => !seen.has(t));
      if (missing.length) {
        console.warn(`Mission missing tag categories: ${missing.join(", ")}`);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Expose for debugging
  window.__TEAM = { D, state, $, $$, fillBlank };
})();
