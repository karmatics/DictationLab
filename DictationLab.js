class DictationLab {
  constructor() {
    this.root = null;
    this.lattice = null;
    this.policy = null;
    this.surface = null;
    this.adapter = null;
    this._timers = [];
    this._statTimer = null;
  }

  async run(env) {
        if (this.root) this.destroy();
        if (!env || !env.container) throw new Error('[DictationLab] run() requires env.container');
        if (typeof DomBasics !== 'undefined' && typeof DomBasics.run === 'function') DomBasics.run();

        const wantDocs = (typeof window !== 'undefined') && (
          window.DICTATION_LAB_MODE === 'docs' ||
          /[?&]docs=1\b/i.test(window.location.search || '') ||
          /^#\/?(overview|architecture|completed|roadmap|keyboard|extension)\b/i.test(window.location.hash || '')
        );

        if (wantDocs && typeof DocumentReader !== 'undefined' && typeof DictationOverviewDoc !== 'undefined') {
          return await this.runSpecReader(env);
        }

        const h = LatticeSurface.h;
        this.lattice = new DictationLattice({ hotMs: 30000, warmMs: 180000 });
        this.policy = new DictationPolicy();
        this.docsOpen = false;

        const btn = (label, fn, cls = '', title = '') => h('button', {
          className: 'ls-btn ' + cls,
          title: title || null,
          onclick: fn
        }, label);

        this.listenBtn = btn('🎙️ Start Listening', () => this.toggleListen(), 'pri');
        this.cancelEditBtn = btn('✕ Cancel Edit', () => {
          if (this.voiceEditor) this.voiceEditor.cancelEdit('Cancelled');
          this.surface?.focus?.();
        });
        this.cancelEditBtn.style.display = 'none';
        this.cancelEditBtn.style.borderColor = '#f59e0b';
        this.cancelEditBtn.style.color = '#fbbf24';

        this.rawModeBtn = btn('⌨️ Plain Text', () => {
          if (!this.surface) return;
          if (!this.surface.isRawEditing && this.adapter?.isListening) {
            this.toggleListen();
          }
          this.surface.toggleRawEdit();
        }, 'accent', 'Swap between Lattice mode and a plain old <textarea> (Ctrl+E or double-click)');

        const dragInit = (() => { try { return localStorage.getItem('dictation_drag_move') === '1'; } catch (e) { return false; } })();
        this.dragBtn = btn(dragInit ? '✂️ Drag: On' : '✂️ Drag', () => {
          const next = this.surface.setDragMoveMode(!this.surface._dragMoveEnabled);
          this.dragBtn.textContent = next ? '✂️ Drag: On' : '✂️ Drag';
          this.dragBtn.style.borderColor = next ? '#c084fc' : '';
          this.dragBtn.style.color = next ? '#d2a8ff' : '';
          this.surface?.focus?.();
        });
        if (dragInit) { this.dragBtn.style.borderColor = '#c084fc'; this.dragBtn.style.color = '#d2a8ff'; }

        this.wheelBtn = btn('🎡 Wheel', () => {
          const next = this.surface.setWheelSelectMode(!this.surface._wheelSelectMode);
          this.wheelBtn.textContent = next ? '🎡 Wheel: On' : '🎡 Wheel';
          this.wheelBtn.style.borderColor = next ? '#facc15' : '';
          this.wheelBtn.style.color = next ? '#facc15' : '';
          this.surface?.focus?.();
        });

        const hudInit = (() => { try { return localStorage.getItem('dictation_hud_mode_v1') || 'svg-flyover'; } catch (e) { return 'svg-flyover'; } })();
        this.hudBtn = btn(hudInit === 'svg-flyover' ? '🛸 SVG HUD' : '▬ Bottom Dock', () => {
          const cur = this.surface.getHudMode();
          const next = this.surface.setHudMode(cur === 'svg-flyover' ? 'dock' : 'svg-flyover');
          this.hudBtn.textContent = next === 'svg-flyover' ? '🛸 SVG HUD' : '▬ Bottom Dock';
          this.surface?.focus?.();
        });

        this.vocabBtn = btn('🗣️ Vocab', () => this.openVocabDialog(), 'accent', 'Manage custom vocabulary & auto-learned rules');

        this.prevBtn = btn('🕘 Previous', (e) => {
          this.surface?.openPreviousPopover?.(e.currentTarget);
        }, 'cyan', 'Restore one of the last 4 cleared or copied drafts from this window');

        const clearDoc = (saveReason = 'cleared') => {
          this.cancelDemo();
          if (this.voiceEditor) this.voiceEditor.cancelEdit();
          if (this.surface) {
            this.surface.cancelCopyClearCountdown?.(false);
            const curTxt = this.surface.getExportText ? this.surface.getExportText() : this.surface.getText();
            if (curTxt && curTxt.trim() && saveReason) {
              this.surface.pushDraftHistory(curTxt, saveReason);
            }
            if (this.surface.isRawEditing) this.surface.exitRawEdit();
            this.surface.pasteBuffer = [];
            this.surface._syncPasteDock();
            this.surface.setSoftRange(null);
          }
          this.lattice.reset();
          try { sessionStorage.removeItem('dictation_lab_win_draft_v1'); } catch (e) {}
          this.surface?.syncRestoreBar?.();
          this.surface?.focus?.();
        };

        this.copyBtn = btn('📋 Copy', (e) => {
          const b = e.currentTarget;
          this.surface?.startCopyClearCountdown?.(b, {
            delayMs: 3200,
            countingHtml: '✓ Copied · Keep',
            keptHtml: '✓ Kept',
            getText: () => (this.surface.getExportTextAsync ? this.surface.getExportTextAsync() : this.surface.getExportText()),
            onClear: () => clearDoc(null)
          });
        }, 'cyan', 'Copy text and auto-clear after countdown (tap again to keep)');

        this.status = h('div', { style: { flex: '1', minWidth: '80px', color: '#94a3b8', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '11.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, '🔇 Idle');
        this.stats = h('div', { style: { padding: '6px 12px', borderTop: '1px solid #21262d', background: '#0a0e1a', color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '11px' } });

        this.colorDrawer = h('div', {
          style: { display: 'none', padding: '7px 12px', background: '#0d1322', borderBottom: '1px solid #21262d', gap: '10px', alignItems: 'center', flexWrap: 'wrap', fontSize: '11.5px', fontFamily: 'monospace' }
        });

        const bar = h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', padding: '7px 12px', background: '#11151c', borderBottom: '1px solid #21262d', flexWrap: 'wrap' } },
          this.listenBtn,
          this.cancelEditBtn,
          this.rawModeBtn,
          btn('Demo: U2', () => { this.playDemo('u2'); this.surface?.focus?.(); }),
          btn('Demo: commands', () => { this.playDemo('commands'); this.surface?.focus?.(); }),
          this.status,
          this.vocabBtn,
          this.hudBtn,
          this.wheelBtn,
          this.dragBtn,
          btn('🎨 Colors', () => this.toggleColorDrawer()),
          btn('📖 Full Spec', () => { window.DICTATION_LAB_MODE = 'docs'; this.run(env); }, 'cyan'),
          btn('📋 Handoff', (e) => {
            if (typeof DictationHarnessComponent === 'undefined') return;
            const b = e.currentTarget;
            navigator.clipboard?.writeText(DictationHarnessComponent.buildFreshThreadHandoff()).then(() => {
              const o = b.textContent; b.textContent = '✓ Copied!'; setTimeout(() => { b.textContent = o; }, 1500);
            });
          }),
          this.prevBtn,
          this.copyBtn,
          btn('🧹 Clear', () => clearDoc('cleared'), 'danger')
        );
        const stage = h('div', { style: { flex: '1', minHeight: '0', minWidth: '0' } });
        this.docsMount = h('div', { style: { display: 'none' } });
        const bodyRow = h('div', { style: { flex: '1', minHeight: '0', display: 'flex', overflow: 'hidden' } }, stage, this.docsMount);

        this.root = h('div', { style: { display: 'flex', flexDirection: 'column', height: '100vh', background: '#070a13', color: '#f1f5f9' } }, bar, this.colorDrawer, bodyRow, this.stats);
        env.container.appendChild(this.root);

        const syncPrevBtn = (list) => {
          const n = Array.isArray(list) ? list.length : 0;
          this.prevBtn.textContent = n > 0 ? `🕘 Previous (${n})` : '🕘 Previous';
          this.prevBtn.style.opacity = n > 0 ? '1' : '0.48';
        };

        this.surface = new LatticeSurface(stage, this.lattice, this.policy, {
          captureUnfocusedTyping: true,
          storageScope: 'dictation_lab',
          onHistoryChange: syncPrevBtn,
          onEditKey: (e) => (this.voiceEditor && this.voiceEditor.isEditing ? this.voiceEditor.handleEditKey(e) : false),
          onRawModeChange: (isRaw) => {
            this.rawModeBtn.textContent = isRaw ? '✨ Lattice Mode' : '⌨️ Plain Text';
            this.rawModeBtn.style.borderColor = isRaw ? '#c084fc' : '#8257e566';
            this.rawModeBtn.style.color = isRaw ? '#d2a8ff' : '#d2a8ff';
          },
          onCancelEdit: () => {
            if (this.voiceEditor && this.voiceEditor.isEditing) {
              this.voiceEditor.cancelEdit('Cancelled');
              return true;
            }
            return false;
          },
          onEscape: () => {
            if (this.voiceEditor && this.voiceEditor.isEditing) {
              this.voiceEditor.cancelEdit('Cancelled via Escape');
              return true;
            }
            if (this.surface && this.surface.softRange) {
              this.surface.setSoftRange(null);
              return true;
            }
            return false;
          }
        });
        syncPrevBtn(this.surface.getDraftHistory());

        try {
          const winDraft = sessionStorage.getItem('dictation_lab_win_draft_v1');
          if (winDraft && winDraft.trim()) {
            this.surface.restoreDraft(winDraft, { skipPushCurrent: true });
          }
        } catch (e) {}

        this.lattice.on(() => {
          try {
            const txt = this.surface?.getText?.() || '';
            if (txt.trim()) sessionStorage.setItem('dictation_lab_win_draft_v1', txt);
            else sessionStorage.removeItem('dictation_lab_win_draft_v1');
          } catch (e) {}
        });

        this.voiceEditor = typeof DictationVoiceEditor !== 'undefined'
          ? new DictationVoiceEditor(this.lattice, this.policy, this.surface, {
              onStateChange: (ev) => {
                this.cancelEditBtn.style.display = this.voiceEditor.isEditing ? 'inline-flex' : 'none';
                if (ev.mode === 'editing') this.status.textContent = `✏️ Editing "${ev.target?.word}" — speak + "done", or type + Enter`;
                else if (ev.mode === 'committed') this.status.textContent = `✓ Edited: "${ev.detail || 'deleted'}"`;
                else if (ev.mode === 'cancelled') this.status.textContent = '✕ Voice edit cancelled';
                else if (ev.mode === 'undo') this.status.textContent = ev.ok ? '↶ Undid last action' : 'Nothing to undo';
              }
            })
          : null;

        this.adapter = new DictationEngineAdapter(this.lattice, {
          onStatus: t => { if (!this.voiceEditor?.isEditing) this.status.textContent = t; },
          onStateChange: (on) => {
            this.surface?.setListening?.(on);
            this.listenBtn.textContent = on ? '⏹️ Stop Listening' : '🎙️ Start Listening';
            this.listenBtn.className = on ? 'ls-btn danger' : 'ls-btn pri';
          },
          onTranscript: this.voiceEditor ? (info) => this.voiceEditor.handleTranscript(info) : null,
          onAfterBatch: (ev, liveTxt) => {
            if (!this.voiceEditor?.isEditing) this.surface?.setFlyoverInterim?.(liveTxt);
          }
        });

        this._statTimer = setInterval(() => this.updateStats(), 700);
        this.updateStats();
        this.surface.focus();
        return this;
      }
  toggleListen() {
      if (this.adapter.isListening) {
        if (this.voiceEditor && this.voiceEditor.isEditing) {
          this.voiceEditor.cancelEdit('Stopped listening');
        }
        this.adapter.stop();
        this.listenBtn.textContent = 'Start Listening';
      } else {
        if (this.surface?.isRawEditing) this.surface.exitRawEdit();
        if (this.voiceEditor && typeof this.voiceEditor.clearConsumedKeys === 'function') {
          this.voiceEditor.clearConsumedKeys();
        }
        if (this.adapter.start()) {
          this.listenBtn.textContent = 'Stop Listening';
        }
      }
      this.surface?.focus?.();
    }
  updateStats() {
    const s = this.lattice.stats();
    this.stats.textContent = `spans ${s.spans} (hot ${s.hot} / warm ${s.warm} / cold ${s.cold}) · choice points ${s.choices} · alternatives ${s.alts} · corrections ${s.corrections} · rules ${this.policy.rules.size}   |   Alt+click a span or click blank space to move the write head`;
  }

  cancelDemo() { this._timers.forEach(clearTimeout); this._timers = []; }

  playDemo(name) {
    this.cancelDemo();
    const p = 'demo' + Date.now();
    const scripts = {
      u2: [
        [0, `${p}:0`, "I'm going to the YouTube", {}],
        [800, `${p}:0`, "I'm going to the you too", {}],
        [1600, `${p}:0`, "I'm going to the U2 concert", {}],
        [2400, `${p}:0`, "I'm going to the U2 concert tonight", { final: true }],
        [2500, `${p}:0`, "I'm going to the YouTube concert tonight", { asAlt: true }]
      ],
      commands: [
        [0, `${p}:0`, "it's going to be great", {}],
        [800, `${p}:0`, "it's going to be great period new paragraph", {}],
        [1500, `${p}:0`, "it's going to be great period new paragraph", { final: true }],
        [2200, `${p}:1`, "say literal period when you want the word", {}],
        [3000, `${p}:1`, "say literal period when you want the word", { final: true }],
        [3600, `${p}:2`, "i saw you too at the concert", { final: true }]
      ]
    };
    (scripts[name] || []).forEach(([d, key, text, o]) => {
      this._timers.push(setTimeout(() => this.lattice.ingest(key, text, o), d));
    });
  }

  destroy() {
      this.cancelDemo();
      clearInterval(this._statTimer);
      if (this.adapter) this.adapter.destroy();
      if (this.surface) this.surface.destroy();
      if (this.aardvark) { this.aardvark.destroy(); this.aardvark = null; }
      if (this.sidePanel) { this.sidePanel.destroy(); this.sidePanel = null; }
      if (this.reader) { try { this.reader.destroy(); } catch (e) {} this.reader = null; }
      if (this.root) this.root.remove();
      this.root = null;
    }
  toggleDocs() {
      this.docsOpen = !this.docsOpen;
      if (!this.docsMount) return;
      if (this.docsOpen && typeof DictationLabDocs !== 'undefined') {
        this.docsMount.replaceChildren(DictationLabDocs.buildPanel(() => this.toggleDocs(), this));
        this.docsMount.style.display = 'flex';
      } else {
        this.docsMount.style.display = 'none';
      }
    }
  toggleColorDrawer() {
      if (!this.colorDrawer || !this.surface) return;
      const isHidden = this.colorDrawer.style.display === 'none';
      if (!isHidden) {
        this.colorDrawer.style.display = 'none';
        return;
      }
      const h = LatticeSurface.h;
      const cur = this.surface._appearance || { fluxFg: '#facc15', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 };
      const apply = (patch) => {
        const next = { ...this.surface._appearance, ...patch };
        this.surface.applyAppearance(next);
        fgIn.value = next.fluxFg;
        bgIn.value = next.fluxBg === 'transparent' ? '#090d16' : next.fluxBg;
        setIn.value = next.settledFg;
        msIn.value = next.fadeMs;
        msVal.textContent = next.fadeMs + 'ms';
      };

      const fgIn = h('input', { type: 'color', value: cur.fluxFg, oninput: e => apply({ fluxFg: e.target.value }) });
      const bgIn = h('input', { type: 'color', value: cur.fluxBg === 'transparent' ? '#090d16' : cur.fluxBg, oninput: e => apply({ fluxBg: e.target.value }) });
      const setIn = h('input', { type: 'color', value: cur.settledFg, oninput: e => apply({ settledFg: e.target.value }) });
      const msVal = h('span', { style: { color: '#00f2fe' } }, cur.fadeMs + 'ms');
      const msIn = h('input', { type: 'range', min: 150, max: 2000, step: 50, value: cur.fadeMs, oninput: e => apply({ fadeMs: +e.target.value }) });

      const preset = (name, cfg) => h('button', {
        className: 'ls-btn',
        style: { padding: '3px 8px', fontSize: '10.5px' },
        onclick: () => apply(cfg)
      }, name);

      this.colorDrawer.replaceChildren(
        h('span', { style: { color: '#facc15', fontWeight: 'bold' } }, 'Fade Colors:'),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } }, 'Interim', fgIn),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } }, 'Highlight', bgIn),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } }, 'Settled', setIn),
        h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } }, 'Fade', msIn, msVal),
        preset('Yellow/Black', { fluxFg: '#facc15', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 }),
        preset('Emerald', { fluxFg: '#4ade80', fluxBg: '#000000', settledFg: '#f8fafc', fadeMs: 650 }),
        preset('Cyan Mist', { fluxFg: '#7dd3fc', fluxBg: '#0c2238', settledFg: '#f1f5f9', fadeMs: 800 }),
        preset('Soft Ink', { fluxFg: '#fde047', fluxBg: 'transparent', settledFg: '#e2e8f0', fadeMs: 900 })
      );
      this.colorDrawer.style.display = 'flex';
    }

  async runSpecReader(env) {
        this._env = env;
        document.documentElement.style.overflowY = 'auto';
        document.body.style.overflowY = 'auto';
        env.container.style.height = 'auto';
        env.container.style.minHeight = '100vh';

        const pages = [
          { id: 'overview', title: '0. Philosophy & Live Harness', docClass: () => globalThis.DictationOverviewDoc },
          { id: 'architecture', title: '1. Project Boundaries & Files', docClass: () => globalThis.DictationArchDoc },
          { id: 'completed', title: '2. Already Implemented (DONE)', docClass: () => globalThis.DictationDoneDoc },
          { id: 'roadmap', title: '3. Remaining Roadmap & Handoff', docClass: () => globalThis.DictationRoadmapDoc },
          { id: 'keyboard', title: '4. Keyboard, Cursor & Policy Audit', docClass: () => globalThis.DictationKeyboardSpecDoc },
          { id: 'extension', title: '5. LunoExtension & Stage/Clean Plan', docClass: () => globalThis.DictationExtensionPlanDoc }
        ];

        this.reader = new DocumentReader({
          container: env.container,
          brandTitle: 'DictationLab Living Spec',
          brandIcon: '🎙️',
          dossierId: 'DictationLab',
          pages,
          summariesClass: globalThis.DictationSpecSummaries || null,
          itemNotes: globalThis.CadPlanItemNotes || null,
          itemNotesClass: globalThis.CadPlanItemNotes || null,
          editorClass: globalThis.CadPlanDocumentEditor || null
        });

        await this.reader.init();

        if (typeof CadPlanAardvark !== 'undefined') {
          this.aardvark = new CadPlanAardvark({
            container: env.container,
            dossierId: 'DictationLab',
            itemNotes: globalThis.CadPlanItemNotes || null,
            documentReader: this.reader
          });
          this.aardvark.init();
          this.reader.aardvark = this.aardvark;
        }

        if (typeof SidePanel !== 'undefined') {
          this.sidePanel = new SidePanel('left', 300, null);
          this.reader.options.sidePanel = this.sidePanel;
          this.sidePanel.header.innerHTML = '';
          const title = makeElement('div', { style: { fontFamily: 'monospace', fontSize: '11px', fontWeight: '800', color: '#facc15', flex: 1 } }, '🎙️ DictationLab Spec');
          const appBtn = makeElement('button', {
            className: 'dr-nav-btn primary',
            style: { padding: '3px 8px', fontSize: '10px', marginRight: '6px' },
            onclick: () => { window.DICTATION_LAB_MODE = 'app'; if (window.location.hash) history.replaceState(null, '', window.location.pathname); this.run(env); }
          }, '← Clean App');
          const closeBtn = makeElement('button', { className: 'dr-nav-btn', style: { padding: '3px 7px', fontSize: '10px' }, onclick: () => this.sidePanel.close() }, '✕');
          this.sidePanel.header.append(title, appBtn, closeBtn);

          const list = this.sidePanel.contentContainer;
          list.innerHTML = '';
          list.style.cssText = 'flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;font-family:system-ui,sans-serif;';
          pages.forEach(p => {
            const card = makeElement('div', {
              style: { padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b', background: 'rgba(255,255,255,0.03)', cursor: 'pointer', fontSize: '12px', fontWeight: '700', color: '#f8fafc' },
              onclick: () => this.reader.switchPage(p.id, true)
            }, p.title);
            list.appendChild(card);
          });
          if (window.innerWidth >= 860) this.sidePanel.open();
        }
        return this;
      }
  openVocabDialog() {
      if (!this.policy) return;
      const h = LatticeSurface.h;
      const wrap = h('div', {
        style: { display: 'flex', flexDirection: 'column', gap: '10px', color: '#e2e8f0', fontFamily: 'monospace', fontSize: '12px' }
      });

      const heardIn = h('input', { className: 'ls-in', placeholder: 'Misheard phrase (e.g. "you too")' });
      const writeIn = h('input', { className: 'ls-in', placeholder: 'Replace with (e.g. "U2")' });
      const listBox = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '230px', overflowY: 'auto' } });

      const renderList = () => {
        const suggestions = this.lattice ? this.lattice.suggestedRules(1).filter(s => !this.policy.rules.has(s.heard.toLowerCase())) : [];
        const rows = [];
        if (suggestions.length) {
          rows.push(h('div', { style: { color: '#facc15', fontSize: '11px', fontWeight: 'bold' } }, '✨ Suggested from your edits:'));
          suggestions.forEach(s => {
            rows.push(h('div', {
              style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: 'rgba(250,204,21,0.08)', border: '1px solid rgba(250,204,21,0.3)', borderRadius: '6px' }
            },
              h('span', {}, `"${s.heard}" → "${s.chose}"`),
              h('button', { className: 'ls-btn pri', style: { padding: '2px 8px', fontSize: '10.5px' }, onclick: () => { this.policy.addRule(s.heard, s.chose); renderList(); } }, '+ Always')
            ));
          });
        }
        rows.push(h('div', { style: { color: '#00f2fe', fontSize: '11px', fontWeight: 'bold', marginTop: '4px' } }, `Active Rules (${this.policy.rules.size}):`));
        if (this.policy.rules.size === 0) {
          rows.push(h('div', { style: { color: '#64748b', fontStyle: 'italic' } }, 'No custom rules saved yet.'));
        } else {
          for (const [heard, write] of this.policy.rules.entries()) {
            rows.push(h('div', {
              style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: 'rgba(255,255,255,0.03)', border: '1px solid #1e293b', borderRadius: '6px' }
            },
              h('span', {}, `"${heard}" → `, h('strong', { style: { color: '#00f2fe' } }, `"${write}"`)),
              h('button', { className: 'ls-btn', style: { padding: '2px 7px', fontSize: '10.5px', color: '#f87171' }, onclick: () => { this.policy.removeRule(heard); renderList(); } }, '✕')
            ));
          }
        }
        listBox.replaceChildren(...rows);
      };

      const addBtn = h('button', {
        className: 'ls-btn pri',
        onclick: () => {
          if (!heardIn.value.trim() || !writeIn.value.trim()) return;
          this.policy.addRule(heardIn.value, writeIn.value);
          heardIn.value = '';
          writeIn.value = '';
          renderList();
        }
      }, '+ Add');

      wrap.append(
        h('div', { style: { color: '#94a3b8', fontSize: '11px' } }, 'Automatic spoken-phrase replacements (say "literal <word>" anytime to bypass).'),
        h('div', { style: { display: 'flex', gap: '6px' } }, heardIn, writeIn, addBtn),
        listBox
      );
      renderList();

      if (typeof UITools !== 'undefined' && typeof UITools.makeDialog === 'function') {
        UITools.makeDialog({
          title: '🗣️ Custom Vocabulary & Auto-Learned Rules',
          size: [480, 400],
          position: [Math.max(16, Math.floor((window.innerWidth - 480) / 2)), 70],
          contentElement: wrap,
          appendTo: document.body
        });
      }
    }
}

globalThis.DictationLab = DictationLab;
if (typeof module !== 'undefined' && module.exports) module.exports = DictationLab;