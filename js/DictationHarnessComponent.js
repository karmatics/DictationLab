class DictationHarnessComponent {

  static render(container) {
      if (!container) return;
      container.innerHTML = '';
      const h = LatticeSurface.h;

      const lattice = new DictationLattice({ hotMs: 30000, warmMs: 180000 });
      const policy = new DictationPolicy();

      const frame = h('div', {
        style: {
          background: '#070a13',
          border: '1.5px solid #232d3f',
          borderRadius: '10px',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          height: '380px',
          minHeight: '240px',
          maxHeight: '78vh',
          resize: 'vertical',
          boxShadow: '0 14px 36px rgba(0,0,0,0.65)',
          fontFamily: 'monospace'
        }
      });

      const btn = (label, fn, cls = '') => h('button', { className: 'ls-btn ' + cls, style: { fontSize: '11px', padding: '4px 9px' }, onclick: fn }, label);
      const listenBtn = btn('🎙️ Listen', () => toggleListen(), 'pri');
      const cancelBtn = btn('✕ Cancel Edit', () => { voiceEditor?.cancelEdit('Cancelled'); surface?.focus?.(); });
      cancelBtn.style.display = 'none';
      cancelBtn.style.borderColor = '#f59e0b';
      cancelBtn.style.color = '#fbbf24';

      const rawModeBtn = btn('📝 Plain Text', () => {
        if (!surface.isRawEditing && adapter.isListening) toggleListen();
        surface.toggleRawEdit();
      });

      const status = h('div', { style: { flex: '1', minWidth: '100px', color: '#94a3b8', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, '🔇 Ready');

      const settingsBar = h('div', {
        style: {
          display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center',
          padding: '6px 10px', background: '#0c1220', borderBottom: '1px solid #1e293b', fontSize: '11px'
        }
      });

      const toolbar = h('div', {
        style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', padding: '8px 10px', background: '#111827', borderBottom: '1px solid #232d3f' }
      },
        listenBtn,
        cancelBtn,
        rawModeBtn,
        status,
        btn('📖 App Mode', () => { window.open(window.location.pathname.replace(/docs\.html$/, 'index.html'), '_blank'); }),
        btn('📋 Copy Handoff', (e) => {
          const b = e.currentTarget;
          const md = DictationHarnessComponent.buildFreshThreadHandoff();
          navigator.clipboard?.writeText(md).then(() => {
            const orig = b.textContent;
            b.textContent = '✓ Handoff Copied!';
            setTimeout(() => { b.textContent = orig; }, 1600);
          });
        }),
        btn('Copy Text', () => navigator.clipboard?.writeText(surface.getExportText ? surface.getExportText() : surface.getText())),
        btn('Clear', () => {
          voiceEditor?.cancelEdit();
          if (surface.isRawEditing) surface.exitRawEdit();
          surface.pasteBuffer = [];
          surface._syncPasteDock();
          surface.setSoftRange(null);
          lattice.reset();
          surface.focus();
        })
      );

      const stage = h('div', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column' } });
      const footer = h('div', {
        style: { padding: '4px 10px', background: '#0a0e1a', borderTop: '1px solid #1e293b', color: '#64748b', fontSize: '10px', display: 'flex', justifyContent: 'space-between' }
      },
        h('span', {}, 'Drag bottom edge to resize harness • Ctrl+E Plain Text • Say "delete four words" / "undo"'),
        h('span', { style: { color: '#facc15' } }, 'Yellow-on-Black + SVG Flyover Active')
      );

      frame.append(toolbar, settingsBar, stage, footer);
      container.appendChild(frame);

      let voiceEditor = null;
      const surface = new LatticeSurface(stage, lattice, policy, {
        compact: true,
        onEditKey: (e) => (voiceEditor && voiceEditor.isEditing ? voiceEditor.handleEditKey(e) : false),
        onRawModeChange: (isRaw) => {
          rawModeBtn.textContent = isRaw ? '✨ Lattice Mode' : '📝 Plain Text';
          rawModeBtn.style.borderColor = isRaw ? '#c084fc' : '';
          rawModeBtn.style.color = isRaw ? '#d2a8ff' : '';
        },
        onCancelEdit: () => { if (voiceEditor?.isEditing) { voiceEditor.cancelEdit('Cancelled'); return true; } return false; },
        onEscape: () => {
          if (voiceEditor?.isEditing) { voiceEditor.cancelEdit('Cancelled'); return true; }
          if (surface.softRange) { surface.setSoftRange(null); return true; }
          return false;
        }
      });

      if (typeof DictationVoiceEditor !== 'undefined') {
        voiceEditor = new DictationVoiceEditor(lattice, policy, surface, {
          onStateChange: (ev) => {
            cancelBtn.style.display = voiceEditor.isEditing ? 'inline-flex' : 'none';
            if (ev.mode === 'editing') status.textContent = `✏️ Editing "${ev.target?.word}" — speak + "done", or type + Enter`;
            else if (ev.mode === 'committed') status.textContent = `✓ Edited: "${ev.detail || 'deleted'}"`;
            else if (ev.mode === 'cancelled') status.textContent = '✕ Edit cancelled';
          }
        });
      }

      const adapter = new DictationEngineAdapter(lattice, {
        onStatus: t => { if (!voiceEditor?.isEditing) status.textContent = t; },
        onStateChange: (on) => {
          surface.setListening(on);
          listenBtn.textContent = on ? '⏹ Stop' : '🎙️ Listen';
        },
        onTranscript: voiceEditor ? (info) => voiceEditor.handleTranscript(info) : null,
        onAfterBatch: (ev, liveTxt) => { if (!voiceEditor?.isEditing) surface.setFlyoverInterim(liveTxt); }
      });

      const toggleListen = () => {
        if (adapter.isListening) {
          voiceEditor?.cancelEdit('Stopped');
          adapter.stop();
          listenBtn.textContent = '🎙️ Listen';
        } else {
          if (surface.isRawEditing) surface.exitRawEdit();
          if (adapter.start()) {
            listenBtn.textContent = '⏹ Stop';
          }
        }
        surface.focus();
      };

      const hudBtn = btn(surface.getHudMode() === 'svg-flyover' ? '🛸 HUD: SVG Flyover' : '▬ HUD: Bottom Dock', () => {
        const next = surface.setHudMode(surface.getHudMode() === 'svg-flyover' ? 'dock' : 'svg-flyover');
        hudBtn.textContent = next === 'svg-flyover' ? '🛸 HUD: SVG Flyover' : '▬ HUD: Bottom Dock';
      });

      const wheelBtn = btn('🎡 Wheel Roll', () => {
        const next = surface.setWheelSelectMode(!surface._wheelSelectMode);
        wheelBtn.textContent = next ? '🎡 Wheel: On' : '🎡 Wheel Roll';
        wheelBtn.style.borderColor = next ? '#facc15' : '';
        wheelBtn.style.color = next ? '#facc15' : '';
      });

      const dragBtn = btn(surface._dragMoveEnabled ? '✂️ Drag: On' : '✂️ Drag Move', () => {
        const next = surface.setDragMoveMode(!surface._dragMoveEnabled);
        dragBtn.textContent = next ? '✂️ Drag: On' : '✂️ Drag Move';
        dragBtn.style.borderColor = next ? '#c084fc' : '';
        dragBtn.style.color = next ? '#d2a8ff' : '';
      });

      const curApp = surface._appearance || { fluxFg: '#facc15', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 };
      const fgPick = h('input', { type: 'color', value: curApp.fluxFg, title: 'Interim text color', oninput: e => surface.applyAppearance({ ...surface._appearance, fluxFg: e.target.value }) });
      const bgPick = h('input', { type: 'color', value: curApp.fluxBg === 'transparent' ? '#090d16' : curApp.fluxBg, title: 'Interim highlight bg', oninput: e => surface.applyAppearance({ ...surface._appearance, fluxBg: e.target.value }) });
      const msRange = h('input', { type: 'range', min: 150, max: 1800, step: 50, value: curApp.fadeMs, style: { width: '70px' }, oninput: e => surface.applyAppearance({ ...surface._appearance, fadeMs: +e.target.value }) });

      const presetBtn = (lbl, cfg) => btn(lbl, () => {
        const n = surface.applyAppearance(cfg);
        fgPick.value = n.fluxFg;
        bgPick.value = n.fluxBg === 'transparent' ? '#090d16' : n.fluxBg;
        msRange.value = n.fadeMs;
      });

      const demoHullBtn = btn('🧪 Multi-Line SVG Demo', () => {
        lattice.reset();
        const p = 'h' + Date.now();
        lattice.ingest(`${p}:0`, 'Say whatever comes to mind without worrying about cursor jumps, comma because everything in this layer floats smoothly above the document in vector SVG.', { final: true });
        setTimeout(() => {
          const ws = [...surface.doc.querySelectorAll('.ls-w[data-wk]')];
          if (ws.length > 16) surface.setSoftRange(ws[4].dataset.wk, ws[16].dataset.wk, ws[16].dataset.wk);
        }, 60);
      });

      settingsBar.append(
        hudBtn, wheelBtn, dragBtn,
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#cbd5e1' } }, 'Text', fgPick),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#cbd5e1' } }, 'Bg', bgPick),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#cbd5e1' } }, 'Fade', msRange),
        presetBtn('Yellow/Black', { fluxFg: '#facc15', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 }),
        presetBtn('Emerald', { fluxFg: '#4ade80', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 }),
        demoHullBtn
      );
    }
  static buildFreshThreadHandoff() {
    const done = DictationDoneDoc.sidebar_done_list().join('\n');
    const rem = DictationRoadmapDoc.sidebar_remaining().join('\n');
    const files = DictationArchDoc.sidebar_file_map().join('\n');
    return [
      '# 🎙️ DICTATIONLAB — FRESH-THREAD HANDOFF SPECIFICATION',
      `Generated: ${new Date().toISOString()}`,
      'Scope: Load ONLY DictationLab + Library dictation modules (do NOT load HomeSetup).',
      '',
      '## 1. PHILOSOPHY',
      ...DictationOverviewDoc.p_philo_1(),
      ...DictationOverviewDoc.p_philo_2(),
      '',
      '## 2. ARCHITECTURE & FILES',
      files,
      '',
      '## 3. ALREADY COMPLETED (DO NOT RE-BUILD)',
      done,
      '',
      '## 4. REMAINING ROADMAP (NEXT STEPS)',
      rem,
      '',
      '## 5. PROTOCOL FOR INCOMING AI',
      ...DictationRoadmapDoc.p_road_2()
    ].join('\n');
  }
}

globalThis.DictationHarnessComponent = DictationHarnessComponent;
if (typeof module !== 'undefined' && module.exports) module.exports = DictationHarnessComponent;