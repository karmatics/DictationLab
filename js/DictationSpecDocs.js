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
      "**Which App Are We Working In?** All Generation 2 dictation development lives in **`DictationLab/`** paired with shared **`Library/`** modules. You do **not** need `HomeSetup` in context for dictation threads.",
      "`Luno/` hosts its own prompt composer (`Library/DictationComposer.js`), which also consumes the shared `Library/` engine (`DictationLattice`, `DictationPolicy`, `DictationEngineAdapter`, `LatticeSurface`, `LatticeOverlaySvg`). Improvements made in those shared `Library/` classes benefit both `DictationLab` and `Luno` immediately. `DictationExperiment/` is an older quarantined sandbox."
    ];
  }

  static sidebar_file_map() {
    return [
      "Generation 2 Dictation File Map:\n" +
      "• DictationLab/DictationLab.js — Dual-mode shell (clean app mode vs. DocumentReader Living Spec mode).\n" +
      "• DictationLab/js/DictationVoiceEditor.js — Clean voice-edit state machine ('fix/edit ... done', 'cancel', 'literal' backtrack, 'keep at end', 'scratch that').\n" +
      "• DictationLab/js/DictationHarnessComponent.js — Resizable test harness + inline settings panel for DocumentReader.\n" +
      "• DictationLab/js/DictationSpecDocs.js — This Living Specification & fresh-thread handoff ledger.\n" +
      "• Library/DictationLattice.js — Event-sourced lattice model, LCS diffing, spliceTokenRange, setPlainWord, undo/redo, stutter dedup.\n" +
      "• Library/DictationPolicy.js — Display transform: forward & post-hoc 'literal', ignoreOccurrence, localStorage rules, joint punct/cap.\n" +
      "• Library/LatticeSurface.js — Text projection, keyboard shielding, joint typing, Smart Paste Buffer, lsWordReveal, auto-dialog guard.\n" +
      "• Library/LatticeOverlaySvg.js — Body-rooted SVG overlay: hover brackets, diamond joint marker, rounded Bezier multi-line hulls, SVG Flyover HUD + Bezier ribbons, flashSpan ripple.\n" +
      "• Library/DictationEngineAdapter.js — Single-owner Web Speech wrapper + runtime 'cancel' / 'literal' edit safety net."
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
        "COMPLETED (Baseline + Iterations 1–13):\n" +
        "• [DONE] Cross-Tab Extension Vocabulary Sync & Timeline Playback / Caption Export Drawer: AardvarkExtension syncs learned replacement rules in real time across all websites and Chrome profiles via chrome.storage.sync; Library/DictationTimelineDrawer.js provides a dark-glass playback scrubber (0.75×–2×), live karaoke document highlight, optional page <video> sync, and 1-click WebVTT / SRT / Timed JSON downloads (wired in both AardvarkInlineDictation and DictationComposer).\n" +
        "• [DONE] Display Choice Trimming & Touch Bottom-Sheet Ergonomics: DictationLattice.choiceCoreBounds trims swallowed common neighbours from choice underlines/chips/rules; touch viewports use 44px bottom sheets and 480ms long-press write-head placement.\n" +
        "• [DONE] Per-Word Timestamps, Revision Timing Inheritance & WebVTT / SRT / JSON Export: Speech marks + optional mediaClock, Timing Rule 1 inheritance, cold-aging timing preservation, and Timing Rule 4 rule/spell interval merging.\n" +
        "• [DONE] Hands-Free Spelling Mode (NATO + Homophones + 'capital'), Voice Teach Mode & Persistent Source-Aware Rules with Auto-Learn and Reject-Once Popover.\n" +
        "• [DONE] Hands-Free Reversible Voice Commands ('select <phrase>', 'bold/italicize/capitalize that', 'delete N words', 'undo', 'redo' + post-hoc 'literal'), Draggable SVG Hull Endcaps & Fuzzy Punctuation Pill, Zero-Lost-Speech Cancel Rescue, Luxury Silk Commit Morph, True Content-Diff Transitions & Aardvark Chrome Extension Inline Field Takeover (v1.1.1)."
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
        "• Iteration 14 — WebMIDI Controller Hooks & Native DictationComposer Voice-Editor Unification (Immediate Next): Add Library/DictationMidiController.js for hardware MIDI knob/pad control (scrub softRange, undo/redo, cycle alternatives, commit/cancel voice edit) and unify DictationComposer._handleTranscript with DictationVoiceEditor's full command + rescue suite.\n" +
        "• Iteration 15 — Audio Capture & Forced Alignment Research (v2 measured timestamps via optional MediaRecorder alongside Web Speech)."
      ];
    }
  static p_road_2() {
    return [
      "**Instructions for an Incoming LLM Thread:** Load `DictationLab` (`core`/`handoff` visibility set) + `Library` dictation modules (`DictationLattice`, `DictationPolicy`, `LatticeSurface`, `LatticeOverlaySvg`, `DictationEngineAdapter`). Do NOT ask for `HomeSetup`. Read Chapter 2 first so you don't re-implement completed features, then execute the next item in Chapter 3 using surgical `<script data-file=\"...\" data-method=\"...\" data-action=\"patch\">` containers and update Chapters 2 & 3 in the same response."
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