class DictationVoiceEditor {
  constructor(lattice, policy, surface, opts = {}) {
    this.lattice = lattice;
    this.policy = policy;
    this.surface = surface;
    this.onStateChange = opts.onStateChange || (() => {});
    this.editSession = null;
  }

  get isEditing() {
    return Boolean(this.editSession);
  }

  _getActiveTarget(opts = {}) {
        const now = Date.now();
        const requireFreshIntent = Boolean(opts.requireFreshIntent);
        const lastNorm = this.surface._lastNormalDictationAt || 0;

        if (this.surface.softRange) {
          const sr = this.surface.softRange;
          return {
            wk: sr.startWk,
            spanId: sr.startSpanId,
            idx: sr.startIdx,
            endSpan: sr.endSpanId,
            endIdx: sr.endIdx,
            word: sr.preview || ''
          };
        }

        const hov = this.surface.hoverTarget;
        if (hov && hov.spanId) {
          const lastMove = this.surface._lastPointerMoveAt || 0;
          const hoverIsFresh = !requireFreshIntent || !lastMove || (now - lastMove < 25000) || (lastMove >= lastNorm - 1500);
          if (hoverIsFresh) {
            const el = this.surface.doc.querySelector(`.ls-w[data-wk="${hov.wk}"]`);
            if (el) {
              return {
                wk: hov.wk,
                spanId: hov.spanId,
                idx: hov.idx,
                endSpan: hov.endSpan || el.dataset?.endSpan || hov.spanId,
                endIdx: hov.endIdx !== undefined ? hov.endIdx : +(el.dataset?.endIdx !== undefined ? el.dataset.endIdx : hov.idx),
                word: el.textContent || ''
              };
            }
          }
        }

        if (this.surface.edit && this.surface.edit.spanId) {
          const lastPick = this.surface._lastEditPickAt || 0;
          const pickIsFresh = !requireFreshIntent || !lastPick || (now - lastPick < 25000) || (lastPick >= lastNorm - 1500);
          if (pickIsFresh) {
            if (this.surface.edit.jointOnly) {
              return {
                wk: this.surface.edit.wk,
                spanId: this.surface.edit.spanId,
                idx: this.surface.edit.idx,
                insertAfter: { spanId: this.surface.edit.spanId, idx: this.surface.edit.idx },
                word: '(space)'
              };
            }
            const el = this.surface.doc.querySelector(`.ls-w[data-wk="${this.surface.edit.wk}"]`);
            if (el) {
              return {
                wk: this.surface.edit.wk,
                spanId: this.surface.edit.spanId,
                idx: this.surface.edit.idx,
                endSpan: el.dataset?.endSpan || this.surface.edit.spanId,
                endIdx: +(el.dataset?.endIdx !== undefined ? el.dataset.endIdx : this.surface.edit.idx),
                word: el.textContent || ''
              };
            }
          }
        }
        return null;
      }
  _cleanEditBody(raw, stripLeadTrigger = true) {
        let s = String(raw || '').trim();
        if (stripLeadTrigger) {
          s = s.replace(/^(?:fix|edit|replace|change|insert)(?:\s+(?:this|that|word|here))?\b[:,\s]*/i, '');
        }
        s = s.replace(/[,;\s]*(?:^|\s)(?:all\s+done|that'?s\s+done|done|finish|finished|apply)\s*[.!?]*$/i, '').trim();
        return s;
      }

  handleTranscript({ key, transcript, final }) {
          const raw = String(transcript || '').trim();
          const low = raw.toLowerCase().replace(/[.,!?]+$/g, '').trim();
          if (!low) return false;

          const cmdLow = low.replace(/^(?:(?:oh|uh|um|wait|oops|okay|ok|hey|actually|please)[,\s]+)+/i, '').trim();
          const ov = this.surface?.overlaySvg || null;

          const expandSpelled = (txt) => {
            if (typeof DictationPolicy !== 'undefined' && typeof DictationPolicy.decodeSpelledInText === 'function') {
              return DictationPolicy.decodeSpelledInText(txt);
            }
            return String(txt || '');
          };

          const discardOwnInterim = () => {
            if (typeof this.lattice.removeSpanByKey === 'function') {
              return this.lattice.removeSpanByKey(key, { onlyInterim: true });
            }
            return null;
          };

          const normWord = (w) => String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
          const fuzzyEq = (a, b) => {
            const na = normWord(a), nb = normWord(b);
            if (!na || !nb) return false;
            if (na === nb) return true;
            if (na.length < 4 || nb.length < 4 || Math.abs(na.length - nb.length) > 1) return false;
            let diffs = 0, i = 0, j = 0;
            while (i < na.length && j < nb.length) {
              if (na[i] === nb[j]) { i++; j++; continue; }
              if (++diffs > 1) return false;
              if (na.length > nb.length) i++;
              else if (nb.length > na.length) j++;
              else { i++; j++; }
            }
            return diffs + (na.length - i) + (nb.length - j) <= 1;
          };

          const getEligiblePrefixWords = (excludeSpanId = null) => {
            const ownInterimId = excludeSpanId || (() => {
              const sid = this.lattice.keyToSpan?.get(key);
              const sp = sid ? this.lattice.spans?.get(sid) : null;
              return (sp && !sp.final) ? sid : null;
            })();
            const allW = [...this.surface.doc.querySelectorAll('.ls-w[data-wk]')].filter(n => {
              if (ownInterimId && n.dataset.span === ownInterimId) return false;
              return true;
            });
            const headSpan = this.lattice.writeAfter;
            if (headSpan === null) return [];
            if (headSpan && Array.isArray(this.lattice.order) && this.lattice.order.length) {
              const hIdx = this.lattice.order.indexOf(headSpan);
              if (hIdx !== -1 && hIdx < this.lattice.order.length - 1) {
                const allowed = new Set(this.lattice.order.slice(0, hIdx + 1));
                return allW.filter(n => allowed.has(n.dataset.span));
              }
            }
            return allW;
          };

          const resolveReferentElements = (fallbackCount = 1, excludeSpanId = null) => {
            if (this.surface.softRange) {
              const els = this.surface.getSoftRangeElements().filter(n => n.classList?.contains('ls-w') && (!excludeSpanId || n.dataset.span !== excludeSpanId));
              if (els.length) return els;
            }
            const t = this._getActiveTarget({ requireFreshIntent: true });
            if (t && !t.insertAfter && (!excludeSpanId || t.spanId !== excludeSpanId)) {
              const el = this.surface.doc.querySelector(`.ls-w[data-wk="${t.wk}"]`);
              if (el) return [el];
            }
            return getEligiblePrefixWords(excludeSpanId).slice(-fallbackCount);
          };

          const snapshotCommitMorph = (finalText) => {
            if (!this.surface) return;
            const fromCard = ov?._cur?.fly ? { ...ov._cur.fly } : null;
            const tr = ov?.flyTextEl ? ov.flyTextEl.getBoundingClientRect() : null;
            const fromTextRect = (tr && tr.width > 0) ? { left: tr.left, top: tr.top, width: tr.width, height: tr.height } : null;
            const fromAnchor = ov?._lastAnchorRect ? { ...ov._lastAnchorRect } : null;
            this.surface._commitMorph = {
              text: String(finalText || '').trim(),
              fromCard,
              fromTextRect,
              fromAnchor,
              ts: Date.now()
            };
            if (ov) ov._suppressCloseGlideUntil = performance.now() + 650;
          };

          const toast = (msg, opts) => {
            if (ov && typeof ov._showToast === 'function') ov._showToast(msg, opts);
          };

          const offerTeachSpelled = (oldWord, spelledWord) => {
            const heard = String(oldWord || '').trim().toLowerCase();
            const written = String(spelledWord || '').trim();
            if (!heard || !written || heard === written.toLowerCase() || !this.policy?.addRule) return;
            if (this.policy.rules?.has(heard)) return;
            toast(`✨ Spelled "${written}" · Always replace "${heard}"?`, {
              accent: '#c084fc',
              durationMs: 6500,
              actions: [{
                label: '✓ Teach rule',
                onClick: () => {
                  this.policy.addRule(heard, written, { source: 'spelled', state: 'confirmed' });
                  toast(`✨ Learned: "${heard}" → "${written}"`, { accent: '#facc15', durationMs: 3200 });
                }
              }]
            });
          };

          const insertRescuedText = (text, tag = 'keep') => {
            const clean = String(text || '').trim();
            if (!clean) return false;
            this.lattice.ingest(`${tag}:${Date.now()}`, clean, { final: true });
            if (this.surface) this.surface._lastNormalDictationAt = Date.now();
            toast(`📥 Kept at end: "${clean.length > 48 ? clean.slice(0, 48) + '…' : clean}"`, { accent: '#34d399', durationMs: 3200 });
            return true;
          };

          const getSessionBodyParts = (ses) => {
            if (!ses) return [];
            if (typeof ses.typedBuffer === 'string') {
              const t = ses.typedBuffer.trim();
              return t ? [t] : [];
            }
            return [...(ses.committedParts || [])];
          };

          const cancelWithRescue = (extraTail = '', isSameKey = false) => {
            const ses = this.editSession;
            let bodyText = '';
            let fullText = '';
            if (ses) {
              const parts = getSessionBodyParts(ses);
              const cleanTail = String(extraTail || '').trim();
              if (cleanTail) {
                const stripped = isSameKey ? this._cleanEditBody(cleanTail, true) : cleanTail;
                if (stripped) parts.push(stripped);
              } else if (!parts.length && ses.lastInterimBody) {
                parts.push(ses.lastInterimBody);
              }
              bodyText = parts.join(' ').trim();
              fullText = [ses.leadTrigger, bodyText].filter(Boolean).join(' ').trim();
            }
            if (this.surface) {
              this.surface._onKeepEditAtEnd = null;
              this.surface._onCancelEditWithRescue = null;
            }
            this.cancelEdit('Cancelled by voice (document untouched)');
            if (bodyText) {
              this._lastCancelledEdit = { full: fullText, body: bodyText, ts: Date.now() };
              const preview = fullText.length > 38 ? fullText.slice(0, 38) + '…' : fullText;
              const actions = [
                { label: '📥 Keep at end', onClick: () => { this._lastCancelledEdit = null; insertRescuedText(fullText, 'rescue'); } }
              ];
              if (bodyText && bodyText !== fullText) {
                actions.push({ label: '📥 Without "edit"', onClick: () => { this._lastCancelledEdit = null; insertRescuedText(bodyText, 'rescue'); } });
              }
              toast(`✕ Edit cancelled · saved "${preview}" (say "keep that")`, {
                accent: '#f59e0b',
                durationMs: 7000,
                actions
              });
            } else {
              toast('✕ Edit cancelled', { accent: '#94a3b8', durationMs: 2200 });
            }
          };

          const undoLast = () => {
            if (typeof this.lattice.undo !== 'function') return false;
            const res = this.lattice.undo();
            this.onStateChange({ mode: 'undo', ok: res?.ok });
            if (res?.ok) {
              toast(`↩️ Undid: ${res.label || 'last change'}`, {
                accent: '#00f2fe',
                actions: [{ label: '↪ Redo', onClick: () => this.lattice.redo?.() }]
              });
            }
            return Boolean(res?.ok);
          };

          const revertLastCommandToLiteral = (litKey) => {
            const cmd = this._lastVoiceCommand;
            if (cmd && (Date.now() - cmd.ts) <= 15000) {
              this._lastVoiceCommand = null;
              if (cmd.type === 'delete' || cmd.type === 'redo' || cmd.type === 'style' || cmd.type === 'case') {
                this.lattice.undo?.();
              } else if (cmd.type === 'undo') {
                this.lattice.redo?.();
              } else if (cmd.type === 'select') {
                this.surface.setSoftRange(null);
              } else if (cmd.type === 'teach' && cmd.heard) {
                this.policy?.removeRule?.(cmd.heard);
              }
              if (cmd.raw) {
                this.lattice.ingest(`${litKey}:litcmd`, cmd.raw, { final: true });
                if (this.surface) this.surface._lastNormalDictationAt = Date.now();
              }
              toast(`🔤 Restored & wrote "${cmd.raw}"`, { accent: '#facc15' });
              this.onStateChange({ mode: 'literal-command', raw: cmd.raw });
              return true;
            }
            const rescued = this._lastCancelledEdit;
            if (rescued && (Date.now() - rescued.ts) <= 20000) {
              this._lastCancelledEdit = null;
              return insertRescuedText(rescued.full, litKey);
            }
            return false;
          };

          if (this.editSession) {
            const sameKey = this.editSession.triggerKey === key;

            if (sameKey && this.editSession.committedParts.length === 0 && typeof this.editSession.typedBuffer !== 'string') {
              const stillHasTrigger = /^(fix|edit|replace|change)(?:[:,\s]+|$)/i.test(low);
              if (!stillHasTrigger) {
                if (this.surface) {
                  this.surface._onKeepEditAtEnd = null;
                  this.surface._onCancelEditWithRescue = null;
                }
                this.cancelEdit('Speech revised away from edit trigger');
                if (final && this.surface) this.surface._lastNormalDictationAt = Date.now();
                return false;
              }
            }

            const explicitCancelRe = /(?:^|\b)(?:cancel edit|cancel fix|never mind|nevermind|quit edit|exit edit|stop editing)\s*[.,!?]*$/i;
            const finalCancelRe = /(?:^|\b)(?:cancel|abort)\s*[.,!?]*$/i;
            const isExplicitCancel = explicitCancelRe.test(low);
            const isFinalCancel = final && finalCancelRe.test(low);
            if (isExplicitCancel || isFinalCancel) {
              const stripRe = isExplicitCancel ? explicitCancelRe : finalCancelRe;
              const beforeCancel = raw.replace(stripRe, '').trim();
              cancelWithRescue(beforeCancel, sameKey);
              return true;
            }

            if (final && /(?:^|\s)literal$/i.test(low)) {
              const prefix = sameKey ? '' : (this.editSession.leadTrigger || 'edit');
              const buffered = sameKey ? '' : (getSessionBodyParts(this.editSession).join(' ').trim() || this.editSession.lastInterimBody || '');
              const tail = raw.replace(/(?:^|\s)literal\s*[.,!?]*$/i, '').trim();
              const recovered = [prefix, buffered, tail].filter(Boolean).join(' ').trim();
              if (this.surface) {
                this.surface._onKeepEditAtEnd = null;
                this.surface._onCancelEditWithRescue = null;
              }
              this.cancelEdit('Reverted edit to literal text');
              if (recovered) {
                this.lattice.ingest(`${key}:lit`, recovered, { final: true });
                if (this.surface) this.surface._lastNormalDictationAt = Date.now();
              }
              toast(`🔤 Wrote literally: "${recovered}"`, { accent: '#facc15', durationMs: 2800 });
              return true;
            }

            if (final && /^(?:keep at end|put at end|send to end|move to end|keep that|not an edit)$/i.test(cmdLow)) {
              const parts = getSessionBodyParts(this.editSession);
              const full = [
                this.editSession.leadTrigger,
                ...parts,
                parts.length ? '' : this.editSession.lastInterimBody
              ].filter(Boolean).join(' ').trim();
              if (this.surface) {
                this.surface._onKeepEditAtEnd = null;
                this.surface._onCancelEditWithRescue = null;
              }
              this.cancelEdit('Moved spoken buffer to end');
              if (full) insertRescuedText(full, key);
              return true;
            }

            if (this.surface.softRange) {
              const sr = this.surface.softRange;
              this.editSession.target = {
                wk: sr.startWk,
                spanId: sr.startSpanId,
                idx: sr.startIdx,
                endSpan: sr.endSpanId,
                endIdx: sr.endIdx,
                word: sr.preview || ''
              };
            }

            const hasDone = /(?:^|\s)(?:all\s+done|that'?s\s+done|done|finish|finished|apply)$/i.test(low);
            const bodyPart = this._cleanEditBody(raw, sameKey);

            if (final) {
              if (typeof this.editSession.typedBuffer === 'string') {
                const base = this.editSession.typedBuffer.trim();
                this.editSession.committedParts = base ? [base] : [];
                delete this.editSession.typedBuffer;
              }
              if (bodyPart) this.editSession.committedParts.push(bodyPart);
              if (hasDone) {
                const rawFinal = this.editSession.committedParts.join(' ').trim() || this.editSession.lastInterimBody || '';
                const finalText = expandSpelled(rawFinal);
                const wasSpelled = finalText !== rawFinal;
                const replacedWord = this.editSession.target?.word || '';
                if (this.surface) {
                  this.surface._onKeepEditAtEnd = null;
                  this.surface._onCancelEditWithRescue = null;
                }
                snapshotCommitMorph(finalText);
                this.commitEdit(finalText);
                if (wasSpelled && replacedWord && finalText) {
                  setTimeout(() => offerTeachSpelled(replacedWord, finalText), 380);
                }
              } else {
                this.editSession.lastInterimBody = '';
                const curTxt = expandSpelled(this.editSession.committedParts.join(' ').trim());
                this.surface.showTentativePopup(curTxt, {
                  mode: 'edit',
                  targetWk: this.editSession.target.wk,
                  label: ''
                });
              }
              return true;
            }

            if (bodyPart && !hasDone) {
              this.editSession.lastInterimBody = bodyPart;
            }
            const combined = expandSpelled([...getSessionBodyParts(this.editSession), bodyPart].filter(Boolean).join(' ').trim());
            this.surface.showTentativePopup(combined, {
              mode: 'edit',
              targetWk: this.editSession.target.wk,
              label: ''
            });
            return true;
          }

          if (final && /^(?:keep that|keep it|keep what i said|save what i said|put that at the end|put that at end|send to end|move to end|keep at end|paste that)$/i.test(cmdLow)) {
            const rescued = this._lastCancelledEdit;
            if (rescued && (Date.now() - rescued.ts) <= 20000) {
              discardOwnInterim();
              this._lastCancelledEdit = null;
              return insertRescuedText(rescued.full, key);
            }
          }

          if (final && /^(?:literal|make that literal|write that literally|say that literally)$/i.test(cmdLow)) {
            discardOwnInterim();
            if (revertLastCommandToLiteral(key)) return true;
          }

          if (final && /^(?:delete|remove|erase|backspace|undo|redo|scratch that|bring that back|capitali[sz]e|lowercase|lower case|uppercase|upper case|all caps|bold|unbold|italici[sz]e|unitalici[sz]e|select|deselect|clear selection|teach|always write)\b.*\bliteral$/i.test(cmdLow)) {
            discardOwnInterim();
            const plain = raw.replace(/(?:^|\s)literal\s*[.,!?]*$/i, '').trim();
            if (plain) {
              this.lattice.ingest(`${key}:lit`, plain, { final: true });
              if (this.surface) this.surface._lastNormalDictationAt = Date.now();
              toast(`🔤 Wrote literally: "${plain}"`, { accent: '#facc15', durationMs: 2600 });
              return true;
            }
          }

          if (final && this.policy && typeof this.policy.addRule === 'function') {
            const teachAsMatch = raw.match(/^\s*(?:(?:oh|hey|okay|ok|please)[,\s]+)*teach\s+(.+?)\s+as\s+(.+?)\s*[.,!?]*$/i);
            const alwaysForMatch = !teachAsMatch && raw.match(/^\s*(?:(?:oh|hey|okay|ok|please)[,\s]+)*always\s+write\s+(.+?)\s+for\s+(.+?)\s*[.,!?]*$/i);
            if (teachAsMatch || alwaysForMatch) {
              discardOwnInterim();
              const heard = (teachAsMatch ? teachAsMatch[1] : alwaysForMatch[2]).trim().toLowerCase();
              const writtenRaw = (teachAsMatch ? teachAsMatch[2] : alwaysForMatch[1]).trim();
              const written = expandSpelled(writtenRaw);
              if (heard && written) {
                this.policy.addRule(heard, written, { source: 'taught', state: 'confirmed' });
                this._lastVoiceCommand = { type: 'teach', raw, heard, written, ts: Date.now() };
                toast(`✨ Learned: "${heard}" → "${written}" · say "literal" to undo`, {
                  accent: '#c084fc',
                  durationMs: 5200,
                  actions: [
                    { label: '↩ Remove rule', onClick: () => this.policy.removeRule(heard) },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
                return true;
              }
            }
          }

          if (final && /^(?:scratch that|undo that|undo|bring that back|take that back)$/i.test(cmdLow)) {
            discardOwnInterim();
            if (typeof this.lattice.undo === 'function') {
              const res = this.lattice.undo();
              this.onStateChange({ mode: 'undo', ok: res?.ok });
              if (res?.ok) {
                this._lastVoiceCommand = { type: 'undo', raw, label: res.label || 'Undo', ts: Date.now() };
                toast(`↩️ Undid: ${res.label || 'last change'}`, {
                  accent: '#00f2fe',
                  actions: [
                    { label: '↪ Redo', onClick: () => this.lattice.redo?.() },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
              } else {
                toast('↩️ Nothing to undo', { accent: '#64748b', durationMs: 2000 });
              }
            }
            return true;
          }

          if (final && /^(?:redo|redo that)$/i.test(cmdLow)) {
            discardOwnInterim();
            if (typeof this.lattice.redo === 'function') {
              const res = this.lattice.redo();
              this.onStateChange({ mode: 'redo', ok: res?.ok });
              if (res?.ok) {
                this._lastVoiceCommand = { type: 'redo', raw, label: res.label || 'Redo', ts: Date.now() };
                toast(`↪️ Redid: ${res.label || 'change'}`, {
                  accent: '#00f2fe',
                  actions: [
                    { label: '↩ Undo', onClick: () => undoLast() },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
              } else {
                toast('↪️ Nothing to redo', { accent: '#64748b', durationMs: 2000 });
              }
            }
            return true;
          }

          if (final && /^(?:deselect|clear selection|unselect)$/i.test(cmdLow)) {
            if (this.surface.softRange || this.surface.edit) {
              discardOwnInterim();
              this.surface.setSoftRange(null);
              this.surface.edit = null;
              this.surface._applySel?.();
              toast('✦ Selection cleared', { accent: '#94a3b8', durationMs: 2000 });
              return true;
            }
          }

          if (final && /^select\s+(.+)$/i.test(cmdLow)) {
            const q = cmdLow.replace(/^select\s+/i, '').trim();
            const ownInterimId = (() => {
              const sid = this.lattice.keyToSpan?.get(key);
              const sp = sid ? this.lattice.spans?.get(sid) : null;
              return (sp && !sp.final) ? sid : null;
            })();
            const allW = [...this.surface.doc.querySelectorAll('.ls-w[data-wk]')].filter(n => !ownInterimId || n.dataset.span !== ownInterimId);
            if (allW.length && q === 'all') {
              discardOwnInterim();
              this.surface.setSoftRange(allW[0].dataset.wk, allW[allW.length - 1].dataset.wk, allW[allW.length - 1].dataset.wk);
              this._lastVoiceCommand = { type: 'select', raw, ts: Date.now() };
              toast(`✦ Selected all (${allW.length} words) · say "delete that" or "literal"`, {
                accent: '#facc15',
                actions: [
                  { label: '✕ Clear', onClick: () => this.surface.setSoftRange(null) },
                  { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                ]
              });
              return true;
            }
            const qToks = q.split(/\s+/).map(normWord).filter(Boolean);
            if (allW.length && qToks.length) {
              let foundIdx = -1;
              for (let i = allW.length - qToks.length; i >= 0; i--) {
                let ok = true;
                for (let k = 0; k < qToks.length; k++) {
                  if (!fuzzyEq(allW[i + k].textContent, qToks[k])) { ok = false; break; }
                }
                if (ok) { foundIdx = i; break; }
              }
              if (foundIdx !== -1) {
                discardOwnInterim();
                const first = allW[foundIdx];
                const last = allW[foundIdx + qToks.length - 1];
                this.surface.setSoftRange(first.dataset.wk, last.dataset.wk, last.dataset.wk);
                first.scrollIntoView({ behavior: 'smooth', block: 'center' });
                const rects = allW.slice(foundIdx, foundIdx + qToks.length).map(n => n.getBoundingClientRect());
                if (ov && typeof ov._playHaloBloom === 'function') ov._playHaloBloom(rects);
                this._lastVoiceCommand = { type: 'select', raw, ts: Date.now() };
                const preview = allW.slice(foundIdx, foundIdx + qToks.length).map(n => n.textContent).join(' ');
                toast(`✦ Selected "${preview}" · say "edit … done", "bold that", or "literal"`, {
                  accent: '#facc15',
                  actions: [
                    { label: '✕ Clear', onClick: () => this.surface.setSoftRange(null) },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
                this.onStateChange({ mode: 'select', preview });
                return true;
              }
            }
          }

          if (final && typeof this.lattice.setTokenStyle === 'function') {
            const styleThatMatch = cmdLow.match(/^(bold|unbold|italici[sz]e|unitalici[sz]e)\s+(?:that|this)(?:\s+word)?$/i);
            const styleNMatch = !styleThatMatch && cmdLow.match(/^(bold|unbold|italici[sz]e|unitalici[sz]e)\s+(?:the\s+)?(?:last\s+|previous\s+)?(.+?)\s+words?$/i);
            const styleParsed = styleNMatch ? DictationVoiceEditor.parseSpokenCount(styleNMatch[2]) : null;
            if (styleThatMatch || (styleParsed && !styleParsed.tooLarge)) {
              const removedId = discardOwnInterim();
              const verb = (styleThatMatch ? styleThatMatch[1] : styleNMatch[1]).toLowerCase();
              const count = styleParsed ? Math.max(1, Math.min(200, styleParsed.count)) : 1;
              const targetEls = styleParsed ? getEligiblePrefixWords(removedId).slice(-count) : resolveReferentElements(1, removedId);
              if (targetEls.length) {
                const isItalic = verb.includes('italic');
                const isUn = verb.startsWith('un');
                const prop = isItalic ? 'italic' : 'bold';
                const firstCur = Boolean(this.lattice.styleFor?.(targetEls[0].dataset.span, +targetEls[0].dataset.idx)?.[prop]);
                const nextVal = isUn ? false : (styleThatMatch ? !firstCur : true);
                const lbl = `${nextVal ? (isItalic ? 'Italicize' : 'Bold') : (isItalic ? 'Unitalicize' : 'Unbold')} ${targetEls.length}w`;
                if (typeof this.lattice.pushUndo === 'function') this.lattice.pushUndo(lbl);
                targetEls.forEach(el => this.lattice.setTokenStyle(el.dataset.span, +el.dataset.idx, { [prop]: nextVal }, { noUndo: true }));
                this.surface.requestRender();
                const rects = targetEls.map(n => n.getBoundingClientRect());
                if (ov && typeof ov._playHaloBloom === 'function') ov._playHaloBloom(rects);
                this._lastVoiceCommand = { type: 'style', raw, label: lbl, ts: Date.now() };
                toast(`✨ ${lbl} · say "undo" or "literal"`, {
                  accent: '#00f2fe',
                  actions: [
                    { label: '↩ Undo', onClick: () => undoLast() },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
                return true;
              }
            }
          }

          if (final && typeof this.lattice.spliceTokenRange === 'function') {
            const capMatch = cmdLow.match(/^(capitali[sz]e|cap|lowercase|lower case|uncapitali[sz]e|uppercase|upper case|all caps)\s+(?:that|this)(?:\s+word)?$/i);
            if (capMatch) {
              const removedId = discardOwnInterim();
              const targetEls = resolveReferentElements(1, removedId);
              if (targetEls.length) {
                const modeRaw = capMatch[1].toLowerCase();
                const mode = modeRaw.includes('lower') || modeRaw.startsWith('uncap')
                  ? 'lower'
                  : (modeRaw.includes('upper') || modeRaw.includes('all caps') ? 'upper' : 'cap');
                const nextTokens = targetEls.map(el => {
                  const t = String(el.textContent || '');
                  if (mode === 'lower') return t.toLowerCase();
                  if (mode === 'upper') return t.toUpperCase();
                  return t.charAt(0).toUpperCase() + t.slice(1);
                });
                const first = targetEls[0];
                const last = targetEls[targetEls.length - 1];
                const lbl = mode === 'lower' ? 'Lowercase' : (mode === 'upper' ? 'Uppercase' : 'Capitalize');
                const rects = targetEls.map(n => n.getBoundingClientRect());
                this.lattice.spliceTokenRange(
                  first.dataset.span, +first.dataset.idx,
                  last.dataset.endSpan || last.dataset.span,
                  +(last.dataset.endIdx !== undefined ? last.dataset.endIdx : last.dataset.idx),
                  nextTokens,
                  { label: lbl }
                );
                if (mode === 'lower') {
                  const allItems = [...this.surface.doc.querySelectorAll('.ls-w[data-wk], .ls-joint')];
                  const pos = allItems.indexOf(first);
                  if (pos > 0 && allItems[pos - 1].classList.contains('ls-joint') && allItems[pos - 1].dataset.joint) {
                    const [js, ji] = this.surface._parseKey(allItems[pos - 1].dataset.joint);
                    this.lattice.setJoint?.(js, ji, { cap: false });
                  }
                }
                if (ov && typeof ov._playHaloBloom === 'function') ov._playHaloBloom(rects);
                this._lastVoiceCommand = { type: 'case', raw, label: lbl, ts: Date.now() };
                toast(`Aa ${lbl}: "${nextTokens.join(' ')}" · say "undo" or "literal"`, {
                  accent: '#facc15',
                  actions: [
                    { label: '↩ Undo', onClick: () => undoLast() },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
                return true;
              }
            }
          }

          if (final && typeof this.lattice.spliceTokenRange === 'function') {
            const delNMatch = cmdLow.match(/^(?:delete|remove|erase|scratch|backspace)\s+(?:the\s+)?(?:last\s+|previous\s+|back\s+)?(.+?)\s+words?$/i);
            const delParsed = delNMatch ? DictationVoiceEditor.parseSpokenCount(delNMatch[1]) : null;
            const delLastMatch = !delParsed && /^(?:delete|remove|erase|scratch|backspace)\s+(?:the\s+)?(?:last|previous)\s+word$/i.test(cmdLow);
            const delTargetMatch = !delParsed && !delLastMatch && /^(?:delete|remove|erase)\s+(?:that|this)(?:\s+word)?$/i.test(cmdLow);

            if (delParsed && delParsed.tooLarge) {
              discardOwnInterim();
              toast('⚠️ Delete cap is 500 words — say "select all" then "delete that" to clear everything', {
                accent: '#f59e0b',
                durationMs: 4200
              });
              return true;
            }

            if (delParsed || delLastMatch || delTargetMatch) {
              const removedId = discardOwnInterim();
              let targetEls = [];
              let requestedCount = 0;
              const includePunct = Boolean(delTargetMatch && this.surface.softRange?.includeTrailingPunct);
              if (delTargetMatch) {
                if (this.surface.softRange) {
                  targetEls = this.surface.getSoftRangeElements().filter(n => n.classList?.contains('ls-w') && (!removedId || n.dataset.span !== removedId));
                } else {
                  const t = this._getActiveTarget({ requireFreshIntent: true });
                  if (t && !t.insertAfter && (!removedId || t.spanId !== removedId)) {
                    const el = this.surface.doc.querySelector(`.ls-w[data-wk="${t.wk}"]`);
                    if (el) targetEls = [el];
                  }
                }
              }
              if (!targetEls.length) {
                requestedCount = delParsed ? delParsed.count : 1;
                const eligible = getEligiblePrefixWords(removedId);
                targetEls = eligible.slice(-requestedCount);
              }

              if (targetEls.length) {
                const rects = targetEls.map(n => n.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
                if (ov && typeof ov._playDeleteBurst === 'function') ov._playDeleteBurst(rects);
                const first = targetEls[0];
                const last = targetEls[targetEls.length - 1];
                const endSpan = last.dataset.endSpan || last.dataset.span;
                const endIdx = +(last.dataset.endIdx !== undefined ? last.dataset.endIdx : last.dataset.idx);
                const nDel = targetEls.length;
                const lbl = `Delete ${nDel} word${nDel === 1 ? '' : 's'}`;
                if (includePunct && typeof this.lattice.setJoint === 'function') {
                  this.lattice.setJoint(endSpan, endIdx, { punct: null });
                }
                this.lattice.spliceTokenRange(
                  first.dataset.span, +first.dataset.idx,
                  endSpan, endIdx,
                  [],
                  { label: lbl }
                );
                if (this.surface.softRange) this.surface.setSoftRange(null);
                this._lastVoiceCommand = { type: 'delete', raw, label: lbl, ts: Date.now() };
                const clampedNote = (requestedCount > nDel) ? ' (all available)' : '';
                toast(`✂️ Deleted ${nDel} word${nDel === 1 ? '' : 's'}${clampedNote} · say "undo" or "literal"`, {
                  accent: '#f59e0b',
                  durationMs: 5500,
                  actions: [
                    { label: '↩ Undo', onClick: () => undoLast() },
                    { label: '🔤 Literal', onClick: () => revertLastCommandToLiteral(key + ':btn') }
                  ]
                });
                this.onStateChange({ mode: 'delete', count: nDel });
                return true;
              }
            }
          }

          const target = this._getActiveTarget({ requireFreshIntent: true });
          if (!target) {
            if (final && this.surface) this.surface._lastNormalDictationAt = Date.now();
            return false;
          }

          const triggerMatch = low.match(/^(fix|edit|replace|change)(?:[:,\s]+(.*))?$/i);
          if (!triggerMatch) {
            if (final && this.surface) this.surface._lastNormalDictationAt = Date.now();
            return false;
          }

          if (final && /(?:^|\s)literal$/i.test(low)) {
            if (this.surface) this.surface._lastNormalDictationAt = Date.now();
            return false;
          }

          if (
            /(?:^|\s)(?:cancel edit|cancel fix|never mind|nevermind|quit edit|exit edit|stop editing)$/i.test(low) ||
            (final && /(?:^|\s)(?:cancel|abort)$/i.test(low))
          ) {
            if (final) discardOwnInterim();
            return true;
          }

          if (final) discardOwnInterim();

          const leadMatch = raw.match(/^(?:fix|edit|replace|change)(?:\s+(?:this|that|word|here))?\b/i);
          this.editSession = {
            triggerKey: key,
            leadTrigger: leadMatch ? leadMatch[0] : triggerMatch[1],
            target,
            committedParts: [],
            lastInterimBody: ''
          };

          if (this.surface) {
            this.surface._onKeepEditAtEnd = () => {
              const ses = this.editSession;
              const parts = getSessionBodyParts(ses);
              const full = ses ? [
                ses.leadTrigger,
                ...parts,
                parts.length ? '' : ses.lastInterimBody
              ].filter(Boolean).join(' ').trim() : '';
              this.surface._onKeepEditAtEnd = null;
              this.surface._onCancelEditWithRescue = null;
              this.cancelEdit('Sent spoken text to write head');
              if (full) insertRescuedText(full, 'keepbtn');
            };
            this.surface._onCancelEditWithRescue = () => cancelWithRescue('', false);
          }

          this.surface.setHoverLock(true, { wk: target.wk, spanId: target.spanId, idx: target.idx });
          if (this.surface.softRange) {
            const previewWks = this.surface.getSoftRangeElements().filter(n => n.dataset?.wk).map(n => n.dataset.wk);
            this.surface.setSplicePreview(previewWks.length ? previewWks : [target.wk]);
          } else {
            this.surface.setSplicePreview([target.wk]);
          }

          const hasDone = /(?:^|\s)(?:all\s+done|that'?s\s+done|done|finish|finished|apply)$/i.test(low);
          const bodyPart = this._cleanEditBody(raw, true);
          if (final && hasDone) {
            const expanded = expandSpelled(bodyPart);
            const wasSpelled = expanded !== bodyPart;
            const replacedWord = target.word || '';
            if (this.surface) {
              this.surface._onKeepEditAtEnd = null;
              this.surface._onCancelEditWithRescue = null;
            }
            snapshotCommitMorph(expanded);
            this.commitEdit(expanded);
            if (wasSpelled && replacedWord && expanded) {
              setTimeout(() => offerTeachSpelled(replacedWord, expanded), 380);
            }
            return true;
          }

          if (final && bodyPart) {
            this.editSession.committedParts.push(bodyPart);
          } else if (bodyPart) {
            this.editSession.lastInterimBody = bodyPart;
          }

          this.surface.showTentativePopup(expandSpelled(bodyPart), {
            mode: 'edit',
            targetWk: target.wk,
            label: ''
          });
          this.onStateChange({ mode: 'editing', target });
          return true;
        }
  commitEdit(replacementText) {
      if (!this.editSession) return false;
      const { target } = this.editSession;
      const toks = DictationLattice.tokenize(replacementText || '');
      if (typeof this.lattice.spliceTokenRange === 'function') {
        if (target.insertAfter) {
          this.lattice.spliceTokenRange(
            target.spanId, target.idx,
            target.spanId, target.idx,
            toks,
            { insertAfter: target.insertAfter, label: 'Voice insert' }
          );
        } else {
          this.lattice.spliceTokenRange(
            target.spanId, target.idx,
            target.endSpan, target.endIdx,
            toks,
            { label: `Voice edit "${target.word}"` }
          );
        }
      }
      if (typeof this.surface.setSoftRange === 'function') this.surface.setSoftRange(null);
      this._teardown('committed', replacementText);
      return true;
    }
  cancelEdit(reason = 'Cancelled') {
    if (!this.editSession) return false;
    this._teardown('cancelled', reason);
    return true;
  }

  _teardown(status, detail = '') {
    this.editSession = null;
    this.surface.setHoverLock(false);
    this.surface.setSplicePreview([]);
    this.surface.hideTentativePopup();
    this.onStateChange({ mode: status, detail });
  }

  static parseSpokenCount(raw) {
      const s = String(raw || '')
        .toLowerCase()
        .replace(/-/g, ' ')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!s) return null;

      if (/^\d+$/.test(s)) {
        const n = parseInt(s, 10);
        if (!Number.isFinite(n) || n <= 0) return null;
        return { count: n, tooLarge: n > 500 };
      }

      if (/^(?:a\s+)?couple(?:\s+of)?$/.test(s)) return { count: 2, tooLarge: false };
      if (/^(?:a\s+)?few$/.test(s)) return { count: 3, tooLarge: false };
      if (/^(?:a\s+)?half\s+(?:a\s+)?dozen$/.test(s)) return { count: 6, tooLarge: false };
      if (/^(?:a\s+)?dozen$/.test(s)) return { count: 12, tooLarge: false };

      const UNITS = {
        a: 1, an: 1, one: 1, won: 1,
        two: 2, to: 2, too: 2,
        three: 3,
        four: 4, for: 4, fore: 4,
        five: 5,
        six: 6,
        seven: 7,
        eight: 8, ate: 8,
        nine: 9,
        ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
        fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19
      };
      const TENS = {
        twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50,
        sixty: 60, seventy: 70, eighty: 80, ninety: 90
      };

      const toks = s.split(' ');
      let total = 0;
      let current = 0;
      let sawNumber = false;

      for (const w of toks) {
        if (w === 'and' || w === 'of') continue;
        if (w === 'thousand' || w === 'million' || w === 'billion' || w === 'infinite' || w === 'infinity') {
          return { count: 1000, tooLarge: true };
        }
        if (w === 'hundred') {
          current = (current === 0 ? 1 : current) * 100;
          sawNumber = true;
          continue;
        }
        if (/^\d+$/.test(w)) {
          current += parseInt(w, 10);
          sawNumber = true;
          continue;
        }
        if (UNITS[w] !== undefined) {
          current += UNITS[w];
          sawNumber = true;
          continue;
        }
        if (TENS[w] !== undefined) {
          current += TENS[w];
          sawNumber = true;
          continue;
        }
        return null;
      }

      total += current;
      if (!sawNumber || total <= 0) return null;
      return { count: total, tooLarge: total > 500 };
    }

  handleEditKey(e) {
      if (!this.editSession) return false;
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      const k = e.key;

      if (k === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.cancelEdit('Cancelled via Escape');
        return true;
      }

      const ses = this.editSession;
      const ensureTypedBuffer = () => {
        if (typeof ses.typedBuffer !== 'string') {
          ses.typedBuffer = [...(ses.committedParts || []), ses.lastInterimBody].filter(Boolean).join(' ');
          ses.committedParts = [];
          ses.lastInterimBody = '';
        }
        return ses.typedBuffer;
      };

      if (k === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const rawFinal = typeof ses.typedBuffer === 'string'
          ? ses.typedBuffer.trim()
          : ([...(ses.committedParts || []), ses.lastInterimBody].filter(Boolean).join(' ').trim());
        const expanded = (typeof DictationPolicy !== 'undefined' && typeof DictationPolicy.decodeSpelledInText === 'function')
          ? DictationPolicy.decodeSpelledInText(rawFinal)
          : rawFinal;
        const ov = this.surface?.overlaySvg || null;
        if (this.surface) {
          const fromCard = ov?._cur?.fly ? { ...ov._cur.fly } : null;
          const tr = ov?.flyTextEl ? ov.flyTextEl.getBoundingClientRect() : null;
          const fromTextRect = (tr && tr.width > 0) ? { left: tr.left, top: tr.top, width: tr.width, height: tr.height } : null;
          const fromAnchor = ov?._lastAnchorRect ? { ...ov._lastAnchorRect } : null;
          this.surface._commitMorph = { text: expanded, fromCard, fromTextRect, fromAnchor, ts: Date.now() };
          if (ov) ov._suppressCloseGlideUntil = performance.now() + 650;
          this.surface._onKeepEditAtEnd = null;
          this.surface._onCancelEditWithRescue = null;
        }
        this.commitEdit(expanded);
        return true;
      }

      if (k === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        const cur = ensureTypedBuffer();
        ses.typedBuffer = cur.slice(0, -1);
        this.surface.showTentativePopup(ses.typedBuffer, {
          mode: 'edit',
          targetWk: ses.target.wk,
          label: ''
        });
        return true;
      }

      if (k.length === 1) {
        e.preventDefault();
        e.stopPropagation();
        const cur = ensureTypedBuffer();
        ses.typedBuffer = cur + k;
        this.surface.showTentativePopup(ses.typedBuffer, {
          mode: 'edit',
          targetWk: ses.target.wk,
          label: ''
        });
        return true;
      }

      return false;
    }
}

globalThis.DictationVoiceEditor = DictationVoiceEditor;
if (typeof module !== 'undefined' && module.exports) module.exports = DictationVoiceEditor;