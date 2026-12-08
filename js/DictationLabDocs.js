class DictationLabDocs {

  static getRoadmap() {
      return [
        { step: 1, status: 'done', title: 'Core Usability & Post-Hoc "literal"', desc: 'Post-hoc "literal" after commands/rules, global-shortcut shielding, clean typed words, character Backspace, and Space/Enter continuation.' },
        { step: 2, status: 'done', title: 'Voice Edit, "cancel", & Built-In Lab Docs', desc: 'Safe "fix/edit ... done" only when targeting a word, spoken "cancel" abort, hover + Shift capitalization, hover + punctuation, and embedded docs.' },
        { step: 3, status: 'done', title: 'Floating SVG Overlay Layer & Fade Color Tuner', desc: 'Body-rooted SVG layer (ResizeObserver + scroll-clipped) animating write-head, hover, and word/joint selection with zero jitter + yellow-on-black default.' },
        { step: 4, status: 'done', title: 'Smart Paste Buffer & Overlapping-Word Deduplication', desc: 'Short pastes insert inline; large/rich pastes stage into a compact byte/word/HTML buffer pill; fixed _revise wraparound & cross-span stutters.' },
        { step: 5, status: 'done', title: 'Mid-Document Joint Typing & Multi-Line SVG Range Hull', desc: 'Space-joint insertion without overwriting neighbors, drag-move SVG drop caret, mouse-wheel/Shift+Click multi-line dashed SVG polygon, and start/end handles.' },
        { step: 6, status: 'done', title: 'Auto-Learned Rules, Vocab Panel & Quick Tests', desc: 'Per-occurrence rejection, 🗣️ Vocab manager with ✨ auto-suggestions, and built-in 1-click verification tests inside Docs.' },
        { step: 7, status: 'next', title: 'Sync All Upgrades to Luno Host (DictationComposer.js)', desc: 'Inspect Library/DictationComposer.js and mirror VoiceEditor, post-hoc literal, yellow-on-black, SVG overlays, and paste buffer into Luno.' },
        { step: 8, status: 'planned', title: 'Universal Chrome Extension & 1-Line Drop-In', desc: 'Package the unified engine into AardvarkExtension and DictationWidget.attach() for any site.' }
      ];
    }

  static buildPanel(onClose, lab = null) {
      const h = LatticeSurface.h;
      const roadmap = this.getRoadmap();
      const badgeCol = { done: '#10b981', next: '#facc15', planned: '#94a3b8' };

      const tabRoadmap = h('button', { className: 'ls-btn pri', style: { fontSize: '10.5px', padding: '3px 9px' } }, '🗺️ Roadmap');
      const tabTests = h('button', { className: 'ls-btn', style: { fontSize: '10.5px', padding: '3px 9px' } }, '🧪 Quick Tests');
      const body = h('div', { style: { flex: '1', overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: 'system-ui, sans-serif' } });

      const renderRoadmap = () => {
        tabRoadmap.className = 'ls-btn pri';
        tabTests.className = 'ls-btn';
        const cheatsheet = h('div', {
          style: { background: '#050811', border: '1px solid #1e293b', borderRadius: '6px', padding: '10px', fontSize: '11px', lineHeight: '1.55', color: '#cbd5e1' }
        }, [
          h('strong', { style: { color: '#facc15', display: 'block', marginBottom: '4px' } }, 'Voice & Mouse Cheatsheet'),
          h('div', {}, '• Post-hoc literal/literally: say "comma literally" / "period literal" to revert the last command (bare "literal" in prose is never swallowed).'),
          h('div', {}, '• Delete N words: say "delete five words" / "delete 4" (standalone or mid-breath) + "undo" or "literally" to revert.'),
          h('div', {}, '• Hover + voice edit: hover word + "edit <words> done", or "edit comma/period done" to punctuate after the word, or "cancel".'),
          h('div', {}, '• Wheel / Shift+Click range: point near start or end + roll wheel (Shift+Wheel or 🎡 Wheel) to adjust dashed SVG boundaries.'),
          h('div', {}, '• Mid-doc insert: click a space joint between words and type/paste without moving your mic write head.')
        ]);
        const cards = roadmap.map(r => h('div', {
          style: {
            background: r.status === 'next' ? 'rgba(250,204,21,0.07)' : 'rgba(255,255,255,0.02)',
            border: `1px solid ${r.status === 'next' ? '#facc1566' : '#1e293b'}`,
            borderLeft: `4px solid ${badgeCol[r.status]}`,
            borderRadius: '6px',
            padding: '8px 10px'
          }
        }, [
          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' } }, [
            h('strong', { style: { color: '#f8fafc', fontSize: '11.5px' } }, `${r.step}. ${r.title}`),
            h('span', { style: { fontSize: '9px', color: badgeCol[r.status], textTransform: 'uppercase', fontWeight: '800' } }, r.status)
          ]),
          h('div', { style: { color: '#94a3b8', fontSize: '11px', lineHeight: '1.45' } }, r.desc)
        ]));
        body.replaceChildren(cheatsheet, ...cards);
      };

      const renderTests = () => {
        tabTests.className = 'ls-btn pri';
        tabRoadmap.className = 'ls-btn';
        const mkTest = (title, desc, fn) => h('div', {
          style: { background: '#050811', border: '1px solid #1e293b', borderRadius: '6px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }
        }, [
          h('strong', { style: { color: '#facc15', fontSize: '11.5px' } }, title),
          h('div', { style: { color: '#94a3b8', fontSize: '11px', lineHeight: '1.4' } }, desc),
          h('button', { className: 'ls-btn pri', style: { alignSelf: 'flex-start', fontSize: '10.5px', padding: '4px 10px' }, onclick: fn }, '▶ Run Test')
        ]);

        body.replaceChildren(
          mkTest('1. Post-Hoc "literal" / "literally" Revert', 'Ingests "hello comma literally world" and "a literal translation" to verify commands revert while ordinary prose keeps "literal".', () => {
            if (!lab?.lattice) return;
            lab.lattice.reset();
            const p = 't' + Date.now();
            lab.lattice.ingest(`${p}:0`, 'hello comma literally world', { final: true });
            lab.lattice.ingest(`${p}:1`, 'a literal translation', { final: true });
          }),
          mkTest('2. Edit Comma Deduplication', 'Replaces "hello" (with trailing comma) with "hi comma" to verify output is "Hi, world" (single comma, never ",,").', () => {
            if (!lab?.lattice) return;
            lab.lattice.reset();
            const p = 'c' + Date.now();
            const sp = lab.lattice.ingest(`${p}:0`, 'hello world', { final: true });
            lab.lattice.setJoint(sp.id, 0, { punct: ',' });
            lab.lattice.spliceTokenRange(sp.id, 0, sp.id, 0, ['hi', 'comma']);
          }),
          mkTest('3. Cross-Span Stutter Overlap Guard', 'Simulates Chrome splitting "going to the" + "to the grocery store" within 1s to verify duplicate trimming.', () => {
            if (!lab?.lattice) return;
            lab.lattice.reset();
            const p = 's' + Date.now();
            lab.lattice.ingest(`${p}:0`, 'we are going to the', { final: true });
            lab.lattice.ingest(`${p}:1`, 'to the grocery store tonight', { final: true });
          }),
          mkTest('4. Multi-Line Dashed SVG Selection Hull', 'Populates a multi-line paragraph and highlights a ragged mid-line-to-mid-line soft range via SVG polygon.', () => {
            if (!lab?.lattice || !lab?.surface) return;
            lab.lattice.reset();
            const p = 'm' + Date.now();
            lab.lattice.ingest(`${p}:0`, 'One of the coolest parts of a floating SVG overlay is that a selection starting mid-line and wrapping across several lines renders as a true stepped dashed polygon rather than a clumsy rectangle.', { final: true });
            setTimeout(() => {
              const ws = [...lab.surface.doc.querySelectorAll('.ls-w[data-wk]')];
              if (ws.length > 18) lab.surface.setSoftRange(ws[5].dataset.wk, ws[18].dataset.wk, ws[18].dataset.wk);
            }, 80);
          }),
          mkTest('5. Smart Paste Attachment Buffer', 'Stages a simulated multi-line HTML clipboard paste into the LLM-style byte/word attachment bar.', () => {
            if (!lab?.surface) return;
            const bigText = 'This is a simulated large clipboard paste containing formatting metadata that stays neatly staged in your attachment buffer until you decide to preview or inline it into the main document.\n\nLine two with extra context for testing byte and word counters.';
            lab.surface.pasteBuffer.push({
              id: 'pb_test_' + Date.now(),
              text: bigText,
              html: '<p><strong>Formatted</strong> paste test</p>',
              bytes: bigText.length,
              words: bigText.split(/\s+/).length,
              lines: 3
            });
            lab.surface._syncPasteDock();
          }),
          mkTest('6. Simulated Whisper Second Opinion', 'Ingests unpunctuated "i saw you too at the concert tonight" and runs applySecondOpinion("I saw U2 at the concert tonight.") — click underlined "you too" to pick U2 ✦.', () => {
            if (!lab?.lattice) return;
            lab.lattice.reset();
            const p = 'w' + Date.now();
            const sp = lab.lattice.ingest(`${p}:0`, 'i saw you too at the concert tonight', { final: true });
            if (sp && typeof lab.lattice.applySecondOpinion === 'function') {
              lab.lattice.applySecondOpinion({
                spanIds: [sp.id],
                text: 'I saw U2 at the concert tonight.',
                authority: 'punct-and-suggest'
              });
            }
          })
        );
      };

      tabRoadmap.onclick = renderRoadmap;
      tabTests.onclick = renderTests;

      const copyCtxBtn = h('button', {
        className: 'ls-btn',
        style: { fontSize: '10.5px', padding: '3px 8px', color: '#00f2fe', borderColor: '#00f2fe55' },
        onclick: () => {
          const md = typeof DictationHarnessComponent !== 'undefined' && DictationHarnessComponent.buildFreshThreadHandoff
            ? DictationHarnessComponent.buildFreshThreadHandoff()
            : [
                '# DictationLab — Active Specification',
                '',
                ...roadmap.map(r => `- **Step ${r.step} [${r.status.toUpperCase()}] — ${r.title}:** ${r.desc}`),
                '',
                'Key Files: Library/DictationLattice.js, Library/DictationPolicy.js, Library/DictationVoiceEditor.js, Library/DictationEngineAdapter.js, Library/LatticeSurface.js, Library/LatticeOverlaySvg.js, Library/DictationComposer.js, DictationLab/DictationLab.js, DictationLab/js/DictationSpecDocs.js'
              ].join('\n');
          navigator.clipboard?.writeText(md).then(() => {
            copyCtxBtn.textContent = '✓ Copied!';
            setTimeout(() => { copyCtxBtn.textContent = '📋 Copy Context'; }, 1600);
          });
        }
      }, '📋 Copy Context');

      renderRoadmap();

      return h('div', {
        style: {
          width: '370px', maxWidth: '92vw', borderLeft: '1px solid #232d3f',
          background: '#0a0e1a', display: 'flex', flexDirection: 'column', overflow: 'hidden'
        }
      }, [
        h('div', {
          style: { padding: '8px 10px', borderBottom: '1px solid #232d3f', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', background: '#111827', flexWrap: 'wrap' }
        }, [
          h('div', { style: { display: 'flex', gap: '4px' } }, [tabRoadmap, tabTests]),
          h('div', { style: { display: 'flex', gap: '4px' } }, [
            copyCtxBtn,
            h('button', { className: 'ls-btn', style: { padding: '3px 8px', fontSize: '11px' }, onclick: onClose }, '✕')
          ])
        ]),
        body
      ]);
    }
}

globalThis.DictationLabDocs = DictationLabDocs;
if (typeof module !== 'undefined' && module.exports) module.exports = DictationLabDocs;