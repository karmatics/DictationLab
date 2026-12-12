class DictationOverviewDoc {
  static getMeta() {
    return {
      kicker: 'Living Specification & Test Harness',
      title: '0. Universal Dictation Philosophy & Live Harness',
      subtitle: 'A jitter-free, two-cursor speech editor with floating SVG overlays, smooth word wipe-in, and zero-penalty voice editing. Designed for both humans and fresh-thread LLMs.'
    };
  }

  static manifest() {
    return [
      {
        section: 'live_harness',
        partLabel: 'Chapter 0 • Interactive Test Harness',
        title: 'Resizable Dictation Workbench & Inline Settings',
        blocks: [
          { id: 'comp_dictation_harness', type: 'component', component: 'DictationHarnessComponent' },
          { id: 'p_philo_1', type: 'p' },
          { id: 'p_philo_2', type: 'p' },
          { id: 'sidebar_two_cursors', type: 'sidebar', kicker: 'Core Invariants', title: 'The Four Design Laws (Do Not Violate)' }
        ]
      }
    ];
  }

  static p_philo_1() {
      return [
        "**Why Dictation Normally Breaks:** Speech engines revise mid-sentence (*'YouTube'* → *'you too'* → *'U2'*). Traditional editors paste raw text and force you to stop speaking, hunt with a tiny caret, and navigate back. Here, **speaking and correcting never compete**.",
        "**The Two Cursors Law:** The **Write Head** (floating cyan/gold SVG caret) marks where new speech lands. The **Edit Selection** (word, space joint, or multi-line dashed SVG hull) is independent—hovering, tapping `Shift`, punctuating, or wheel-rolling a range **never moves the write head**.",
        "**Cognitive Efficiency via Smooth Transitions:** Abrupt pop-ins and layout jumps force the brain to re-orient on every edit. Everything here—word wipe-ins, color fades from fresh speech to settled ink, edit-commit ripples, and the floating SVG card—glides, fades, and settles smoothly with zero layout jitter."
      ];
    }

  static p_philo_2() {
      return [
        "**Whole-Page Floating SVG Interface (`LatticeOverlaySvg`):** Even when the dictation box is a compact area inside a larger page, the SVG overlay attaches to `document.body` (`position: fixed`). It expands outward over available screen space instead of trapping edit UI inside a cramped box—supporting both a **Body-Rooted SVG Flyover HUD** (connected back to the edited text via sweeping Bezier ribbons) and an optional **Bottom Dock** mode.",
        "**Persistent Relative-Distance Positioning:** Dragging the SVG Flyover closer or farther away remembers your preferred **relative vector offset** (`{ dx, dy }` from the edited word/range, not rigid screen coordinates). If it blocks something, push it clear once and future edits respect that spacing until you drag it back or tap `↺`.",
        "**Standalone App vs. Living Spec (`DictationLab`):** `DictationLab/index.html` runs the pure dictation surface; `DictationLab/docs.html` embeds the resizable test harness inside `DocumentReader` with fresh-thread handoff bundling."
      ];
    }
  static sidebar_two_cursors() {
    return [
      "Core Architectural Rules for Humans & LLMs:\n" +
      "• 1. Pure Model / Projection Split: DictationLattice and DictationPolicy NEVER touch the DOM. LatticeSurface projects state; LatticeOverlaySvg floats visuals on document.body.\n" +
      "• 2. Zero Layout Jitter: New words wipe in left-to-right via clip-path (`lsWordReveal`) inside their final layout box and fade from Yellow-on-Black (`#facc15` on `#000`) to settled ivory.\n" +
      "• 3. Never Trap Speech: Voice edit only targets an explicit word/range, always honors standalone 'cancel' (immediate abort) and post-hoc 'literal' (backtracks 'edit ...' back into prose at the write head).\n" +
      "• 4. No Unrequested Popups: Controls dialogs NEVER auto-open when starting the mic; when opened manually via Controls, they position beside the dictation box."
    ];
  }
}

class DictationArchDoc {
  static getMeta() {
    return {
      kicker: 'Codebase & Module Map',
      title: '1. Project Boundaries & File Responsibilities',
      subtitle: 'What lives in DictationLab vs. Library vs. Luno so fresh threads load only the exact dictation context needed.'
    };
  }

  static manifest() {
    return [
      {
        section: 'project_map',
        partLabel: 'Chapter 1 • Module Inventory',
        title: 'Clean Lego File Architecture',
        blocks: [
          { id: 'p_arch_1', type: 'p' },
          { id: 'sidebar_file_map', type: 'sidebar', kicker: 'Authoritative Paths', title: 'Files Active in Generation 2 Dictation' },
          { id: 'p_arch_2', type: 'p' }
        ]
      }
    ];
  }

  static p_arch_1() {
      return [
        "**Which App Are We Working In?** All Generation 2 dictation code lives in shared **`Library/`** modules consumed identically by **`DictationLab/`**, **`Luno/`** (Write Prompt via `Luno/app/OutboxPromptBox.js` → `Library/DictationComposer.js`), and **`AardvarkExtension/vendor/dictation/`**. You do **not** need `HomeSetup` in context for dictation threads.",
        "`Library/DictationVoiceEditor.js` is now the single authoritative voice-edit & command engine shared by both `DictationLab` and `Luno`'s `DictationComposer` (registered in both `Luno/luno.json` and `DictationLab/luno.json`). `Library/DictationDocs.js` is the authoritative 26-section master spec; `DictationExperiment/` is an older quarantined sandbox."
      ];
    }

  static sidebar_file_map() {
      return [
        "Authoritative Generation 2 Dictation File Map (Exact Workspace Paths for Fast Recon):\n" +
        "• Library/DictationLattice.js — Pure event-sourced lattice model, LCS diffing, spliceTokenRange, splitSpanAt (preserves choices/styles/timing), monotonic perfStart/perfEnd, commandWindows, and Whisper applySecondOpinion() reconciliation engine.\n" +
        "• Library/DictationPolicy.js — Display transform: forward & post-hoc 'literal'/'literally' (never swallows bare 'literal' in normal prose), spelling decoder, auto-learned rules, joint punct/cap, and buildWhisperPromptHint().\n" +
        "• Library/DictationVoiceEditor.js — Single shared voice-edit & command engine for BOTH Luno & DictationLab ('edit/fix ... done', anchor-splicing, 'edit comma/period done' joint punctuation, pure-model standalone + mid-breath 'delete N words', 'cancel' rescue, 'literal'/'literally' revert, try/finally unstuck guarantees, command window stamping).\n" +
        "• Library/DictationEngineAdapter.js — Single-owner Web Speech wrapper, session reconciliation, speech timing marks, and runtime cancel/literal safety net.\n" +
        "• Library/LatticeSurface.js — Text projection, Two-Cursors decoupling on typing/adding/paste, snappy word-only choice popover (auto-close on click), Plain Text <textarea> toggle, Smart Paste Buffer, and getExportTextAsync() flush-before-copy hook.\n" +
        "• Library/LatticeOverlaySvg.js — Body-rooted SVG overlay: hover brackets, rounded multi-line hulls + draggable endcaps, reflow-free ~50ms silk SVG Flyover HUD with one-time hint & 1-click ✓ Apply, Luxury Silk Commit Morph, and Halo/Delete bursts.\n" +
        "• Library/DictationComposer.js — Luno Write Prompt host (mounted by Luno/app/OutboxPromptBox.js) + DictationSettings, DictationAnchorMatcher, DictationControlDialog, and DictationSnapshotter.\n" +
        "• Library/DictationTimelineDrawer.js — Karaoke playback scrubber + WebVTT / SRT / Timed JSON export.\n" +
        "• Library/DictationDocs.js — 26-section master specification (do NOT load HomeSetup).\n" +
        "• DictationLab/DictationLab.js, DictationLab/luno.json, Luno/luno.json — App shells & boot manifests loading Library/DictationVoiceEditor.js.\n" +
        "• AardvarkExtension/vendor/dictation/ — Synced mirror of the 6 core Library/ modules for the Chrome extension."
      ];
    }
  static p_arch_2() {
    return [
      "**Lean Prompt Loading (`visibilitySets`):** `DictationLab/luno.json` defines a `\"handoff\"` visibility set containing only `DictationLab` and its core spec, keeping token footprint small when starting fresh threads."
    ];
  }
}

class DictationDoneDoc {
  static getMeta() {
    return {
      kicker: 'Completed Engineering Ledger',
      title: '2. Already Implemented (Do Not Re-Build)',
      subtitle: 'Authoritative record of capabilities already built and integrated into the codebase. Incoming LLMs: treat these as existing baseline functionality.'
    };
  }

  static manifest() {
    return [
      {
        section: 'done_ledger',
        partLabel: 'Chapter 2 • Baseline Status',
        title: 'Verified Implemented Features',
        blocks: [
          { id: 'p_done_1', type: 'p' },
          { id: 'sidebar_done_list', type: 'sidebar', kicker: 'Status: DONE', title: 'Completed Capabilities Checklist' }
        ]
      }
    ];
  }

  static p_done_1() {
    return [
      "The following subsystems are **already built** in `Library/` and `DictationLab/`. Future threads should extend or polish them rather than rebuilding them from scratch."
    ];
  }

  static sidebar_done_list() {
          return [
            "COMPLETED (Baseline + Iterations 1–17):\n" +
            "• [DONE — Iteration 17] Zero-Twitch Live Speech, Uniform .ls-flux Band, Trusted-Types Safety & Quora/AI-Studio Extension v2.2.0: Restricted Library/LatticeSurface.js _playWordReflow() (canFlip) strictly to explicit user edits (never during live speech ingest/reconcile/finalize or timer ticks), added _cancelWordReflow() before doc-relative measurement, applied background-color directly to .ls-doc .ls-flux for identical word/space highlight height, and removed innerHTML from copy countdown buttons for AI Studio Trusted-Types compliance. Upgraded LunoExtension to v2.2.0: pre-loaded TargetTether.js in manifest.json & background.js, added Shadow-DOM composedPath in DictationFieldBadge.js, locked AardvarkInlineDictation ResizeObserver while listening so auto-growing textareas don't bounce the overlay, added compact Quora .doc top-docking + Rich-Caret Mode (📥 Insert + saved Range restoration so photos/links in Quora Answers stay intact), added extractQuoraFeed() in SiteBridge.js, and recorded Quora's .doc > .section > .span > .content blueprint in Luno/docs/teleport/sites/quora-dom-architecture.html.\n" +
            "• [DONE — Iteration 16] 3-State WYSIWYG Hover + Circular Space Halo, Always Auto-Scroll, Shadow-DOM/AI-Studio Scraper & Luno Multi-Tab COOP Relay.\n" +
            "• [DONE — Iteration 15] Spoken-Punctuation Backspace, Two-Layer SVG, FLIP Word Reflow & Unified LunoExtension.\n" +
            "• [DONE — Iteration 14b] Everyday Editing, Cursor Polish, Multi-Word Choice Outlines, Delayed Literal & Copy/Clear History.\n" +
            "• [DONE — Iterations 1–14] Unified Library/DictationVoiceEditor.js, Plain Text <textarea> mode (Ctrl+E), Cross-Tab Vocab Sync, DictationTimelineDrawer, NATO spelling, draggable SVG hull endcaps, Luxury Silk Commit Morph, and Aardvark Inline Field Takeover."
          ];
        }
}

class DictationRoadmapDoc {
  static getMeta() {
    return {
      kicker: 'Forward Engineering Plan',
      title: '3. Remaining Roadmap & Fresh-Thread Handoff',
      subtitle: 'Only open/remaining tasks live here. Copy the handoff prompt from this chapter to resume seamlessly in any new thread.'
    };
  }

  static manifest() {
    return [
      {
        section: 'remaining_steps',
        partLabel: 'Chapter 3 • Open Work',
        title: 'Remaining Steps & Next-Thread Instructions',
        blocks: [
          { id: 'p_road_1', type: 'p' },
          { id: 'sidebar_remaining', type: 'sidebar', kicker: 'Status: TODO', title: 'Remaining Engineering Steps' },
          { id: 'p_road_2', type: 'p' }
        ]
      }
    ];
  }

  static p_road_1() {
    return [
      "Now that the standalone workbench, SVG flyover layer, voice-edit escape hatches, and living documentation are in place, here are the remaining forward milestones:"
    ];
  }

  static sidebar_remaining() {
        return [
          "REMAINING STEPS (Next Session):\n" +
          "• Step 1 — Field-Test Extension Dictation & Quora Answer Writing: Reload LunoExtension after the Rich-Caret update and test dictating into Quora comments, Quora Answer modals (with inserted photos/links via 📥 Insert), and Google AI Studio.\n" +
          "• Step 2 — Quora Answer Modal & Photo-Toolbar Tuning: Open a live Quora Answer modal and scrape [role=\"dialog\"] via luno.ext('extractQuoraFeed') / 'tree' to refine Answer submit/toolbar hooks and verify paste/insert fidelity in Quora's .doc > .section editor.\n" +
          "• Step 3 — LunoServer 1-Click Stage/Clean API: Add POST /api/extension/stage & /api/extension/clean in Luno/core/LunoServer.js calling LunoExtension/scripts/stage.js + add buttons in Luno UI.\n" +
          "• Later — Local Whisper Slow-Path Bridge (Library/DictationWhisperBridge.js) & WebMIDI hooks."
        ];
      }
  static p_road_2() {
      return [
        "**Fast-Recon Instructions for an Incoming LLM Thread:** Do **NOT** load `HomeSetup` or scan the whole repo. Request only these exact files (via `luno-request` if not already bundled): `Library/DictationLattice.js`, `Library/DictationPolicy.js`, `Library/DictationVoiceEditor.js`, `Library/DictationEngineAdapter.js`, `Library/LatticeSurface.js`, `Library/LatticeOverlaySvg.js`, `Library/DictationComposer.js`, plus `DictationLab/DictationLab.js` & `DictationLab/js/DictationSpecDocs.js`. Check `Luno/luno.json` and `DictationLab/luno.json` when adding new `Library/` files, and sync `AardvarkExtension/vendor/dictation/` after verified `Library/` edits. Read Chapter 2 first so you never rebuild completed work, then execute the next item in Chapter 3 using surgical patches and update Chapters 2 & 3 in the same pass."
      ];
    }
}

class DictationSpecSummaries {

  static getAll() {
      return {
        overview: {
          title: '0. Philosophy & Live Harness',
          tldr: 'Two-cursor dictation philosophy, zero-jitter SVG overlays, and embedded resizable live test harness with inline settings.',
          whatsNext: 'Chapter 1 maps DictationLab vs. Library vs. Luno files.'
        },
        architecture: {
          title: '1. Project Boundaries & Files',
          tldr: 'Clarifies DictationLab (standalone), Library (shared engine), and Luno (DictationComposer host) so fresh threads load minimal context.',
          whatsNext: 'Chapter 2 lists everything already implemented (baseline done).'
        },
        completed: {
          title: '2. Already Implemented (DONE)',
          tldr: 'Complete inventory of finished work: post-hoc literal, voice-edit cancel/backtrack, joint typing, SVG Flyover HUD, word wipe-in, smart paste buffer, and auto-dialog guard.',
          whatsNext: 'Chapter 3 defines the remaining open roadmap; Chapters 4–5 capture the detailed keyboard audit and unified LunoExtension plan.'
        },
        roadmap: {
          title: '3. Remaining Roadmap & Handoff',
          tldr: 'Forward priorities: Dictation keyboard/literal/CSS fixes (Ch. 4), unified LunoExtension + 1-click stage/clean builder (Ch. 5), Whisper slow-path, and WebMIDI.',
          whatsNext: 'Read Chapters 4 and 5 for exact function maps and lean thread loading sets.'
        },
        keyboard: {
          title: '4. Keyboard, Cursor & Policy Audit',
          tldr: 'Function-level audit of LatticeSurface._handleKey, _getWriteHeadTargetWord, _pick, DictationPolicy.apply ("period literal comma"), and DictationLab CSS parity.',
          whatsNext: 'Load keyboard-fix visibility set in a fresh thread to execute cleanly.'
        },
        extension: {
          title: '5. LunoExtension & Stage/Clean Plan',
          tldr: 'Verified master-file map across AardvarkExtension, QuoraToysExtension, Library, QuoraToys, Luno/teleport, and BookmarkletWorkshop + 1-click Luno stage/clean design.',
          whatsNext: 'Create LunoProjects/LunoExtension/ and wire /api/extension/stage & /api/extension/clean.'
        }
      };
    }
  static get(id) { return this.getAll()[id] || null; }

  static toMarkdown() {
    const all = this.getAll();
    const lines = ['# DictationLab — Living Specification & Handoff Summary', ''];
    for (const [id, s] of Object.entries(all)) {
      lines.push(`## ${s.title} (\`${id}\`)`, `- **Summary:** ${s.tldr}`, `- **Next:** ${s.whatsNext}`, '');
    }
    return lines.join('\n').trim();
  }
}

globalThis.DictationOverviewDoc = DictationOverviewDoc;
globalThis.DictationArchDoc = DictationArchDoc;
globalThis.DictationDoneDoc = DictationDoneDoc;
globalThis.DictationRoadmapDoc = DictationRoadmapDoc;
globalThis.DictationSpecSummaries = DictationSpecSummaries;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DictationOverviewDoc, DictationArchDoc, DictationDoneDoc, DictationRoadmapDoc, DictationSpecSummaries };
}