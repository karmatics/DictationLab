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
        "COMPLETED (Baseline + Iterations 1–14):\n" +
        "• [DONE — Iteration 14] Unified Library/DictationVoiceEditor.js + Two-Cursors Hardening + Snappy UI + Hybrid Whisper Slow-Path Hooks: Promoted DictationVoiceEditor to Library/ and wired both Luno's DictationComposer (registered in Luno/luno.json) and DictationLab onto one engine; fixed stuck edit sessions (try/finally teardown, _consumedKeys, discardOwnInterim, bare 'cancel', Escape/Enter/typing in Luno, 500ms MutationObserver detach grace); fixed pure-model standalone + mid-breath 'delete N words' (digits, words, homophones); added hover + 'edit comma/period done' joint punctuation; fixed 'literal'/'literally' so bare 'literal' is never swallowed in normal prose; strictly decoupled mid-doc typing/adding/paste from writeAfter and preserved choices/styles in splitSpanAt; streamlined word-alternatives popover to instant-close word chips; removed per-frame reflow in LatticeOverlaySvg (~50ms silk pop-in, one-time hint, 1-click ✓ Apply); added Whisper hooks (perfStart/perfEnd, recordCommandWindow, applySecondOpinion 3-position authority dial, buildWhisperPromptHint, getExportTextAsync) and synced AardvarkExtension/vendor/dictation/.\n" +
        "• [DONE — Iterations 1–13b] Real <textarea> Plain Text mode (Ctrl+E / double-click), unified Word+Space SVG box, Cross-Tab Extension Vocabulary Sync, DictationTimelineDrawer (0.75×–2× playback + WebVTT/SRT/JSON), choiceCoreBounds trimming, touch bottom sheets + 480ms long-press write-head, per-word timestamps & revision inheritance, NATO/homophone spelling mode, voice teach & auto-learn rules, draggable SVG hull endcaps + fuzzy punctuation pill, Zero-Lost-Speech cancel rescue, Luxury Silk Commit Morph, and Aardvark Chrome Extension Inline Field Takeover."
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
        "REMAINING STEPS (Iterative Forward Plan):\n" +
        "• Iteration 15 — Local Whisper Slow-Path Bridge (Library/DictationWhisperBridge.js) (Immediate Next): Add AudioWorklet 16kHz mono PCM capture streaming over ws://localhost:9090 to a local whisper.cpp / WhisperLive (+ Silero VAD) daemon, calling lattice.applySecondOpinion({ t0, t1, text, authority }) and policy.buildWhisperPromptHint(lattice), plus wire the 3-Position Authority Dial (Punctuation Only / Punctuation + Suggestions / Full Polish) into DictationControlDialog and Flush-Before-Copy into Copy actions.\n" +
        "• Iteration 16 — WebMIDI Controller Hooks (Library/DictationMidiController.js): Hardware MIDI knob/pad control (scrub softRange, undo/redo, cycle alternatives, commit/cancel voice edit).\n" +
        "• Iteration 17 — Audio Capture & Forced Alignment Research (v2 measured timestamps via optional MediaRecorder alongside Web Speech)."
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
        whatsNext: 'Chapter 3 defines the remaining open roadmap and fresh-thread instructions.'
      },
      roadmap: {
        title: '3. Remaining Roadmap & Handoff',
        tldr: 'Remaining steps A–E: Luno DictationComposer sync, draggable SVG hull handles, spoken command registry, word timing/WebVTT, and Chrome extension.',
        whatsNext: 'Use Export MD or Copy Fresh-Thread Handoff to seed your next thread.'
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