class DictationKeyboardSpecDoc {
  static getMeta() {
    return {
      kicker: 'Deep Recon & Engineering Spec',
      title: '4. Function-Level Keyboard, Cursor & Policy Audit',
      subtitle: 'Exact file, class, and method map for fixing word-level Backspace, Arrow navigation, "period literal comma" precedence, and DictationLab CSS parity in a lean-context thread.'
    };
  }

  static manifest() {
    return [
      {
        section: 'kb_lean_context',
        partLabel: 'Chapter 4 • Lean Thread Setup',
        title: 'Minimal Context Bundle for the Next Model',
        blocks: [
          { id: 'p_kb_context', type: 'p' },
          { id: 'sidebar_kb_files', type: 'sidebar', kicker: 'Exact Files Only', title: 'Minimal Context Set for Keyboard + Policy Fixes' }
        ]
      },
      {
        section: 'kb_backspace_arrows',
        partLabel: 'Chapter 4 • Cursor & Keyboard Bugs',
        title: 'Word-Level Backspace, Arrows & Write-Head Edge Cases',
        blocks: [
          { id: 'p_kb_rules', type: 'p' },
          { id: 'sidebar_kb_functions', type: 'sidebar', kicker: 'Function Map', title: 'Exact Functions & Bugs in Library/LatticeSurface.js' }
        ]
      },
      {
        section: 'kb_policy_css',
        partLabel: 'Chapter 4 • Policy & Standalone UI',
        title: 'Post-Hoc "literal" Precedence & DictationLab Button Polish',
        blocks: [
          { id: 'p_kb_literal', type: 'p' },
          { id: 'p_kb_css', type: 'p' }
        ]
      }
    ];
  }

  static p_kb_context() {
      return [
        "**Goal:** Give a frontier reasoning model the smallest possible context containing only the dictation surface, lattice, policy, and standalone shell so it can verify and polish tricky keyboard/voice interactions without unrelated workspace noise.",
        "**Already Completed in This Session:** Word-level `Backspace` (deletes trailing punctuation first, then full word; respects left-edge `jointSide === 'left'`; `Shift+Backspace` or active `this.typing` keeps 1-char trim), word-by-word `ArrowLeft`/`ArrowRight` (including `ArrowRight` from `Home`), `_getWriteHeadTargetWord()` empty-span fallback fix, `DictationPolicy.apply()` `'period literal comma'` precedence fix, bare `'lowercase'`/`'uppercase'`/`'bold'` bypassing `'edit'` on selection/hover in `DictationVoiceEditor.js`, and `DictationLab.js` toolbar CSS parity.",
        "**Verified Safe Cleanup:** `DictationLab/js/DictationVoiceEditor.js` (`c0733533016b`) has zero references anywhere in `DictationLab` (`index.html`, `docs.html`, `luno.json`, `DictationLab.js` all use `Library/DictationVoiceEditor.js` `6094e32b0c2a`) and can be deleted."
      ];
    }
  static sidebar_kb_files() {
    return [
      "Load ONLY these files for Dictation Keyboard/Policy/CSS work:\n" +
      "• DictationLab/luno.json (use visibilitySet: 'keyboard-fix' or 'app')\n" +
      "• DictationLab/DictationLab.js\n" +
      "• DictationLab/js/DictationReconDocs.js (this spec)\n" +
      "• Library/LatticeSurface.js\n" +
      "• Library/DictationLattice.js\n" +
      "• Library/DictationPolicy.js\n" +
      "• Library/DictationVoiceEditor.js\n" +
      "• Library/DictationComposer.js (reference for Luno button/chip styling)"
    ];
  }

  static p_kb_rules() {
    return [
      "**Author Word-Cursor Contract (Target UX):** Dictation operates at the level of **whole words, space joints, and punctuation**—not character offsets. Fine per-character pointing is intentionally avoided.",
      "**Target Keyboard Rules:** (1) Pressing `Backspace` deletes **trailing punctuation first** if present on the joint behind the cursor (e.g. `hello.` -> `hello`), otherwise deletes the **entire word** before the cursor in one tap (`Shift+Backspace` or active `this.typing` can remain character-level if desired). (2) `ArrowLeft` / `ArrowRight` step cleanly **word-by-word** (even starting from `Home` when `L.writeAfter === null`). (3) Clicking a word and typing a letter replaces that highlighted word."
    ];
  }

  static sidebar_kb_functions() {
      return [
        "Dictation Keyboard, Policy & UI Audit (Status & Notes for Next Model):\n" +
        "1. [FIXED] Library/LatticeSurface.js _getWriteHeadTargetWord(): Now walks backward from writeAfter in L.order instead of falling back to the last word of the document when a mid-document span becomes empty.\n" +
        "2. [FIXED] Library/LatticeSurface.js _handleKey(e): Backspace now operates at word/punctuation granularity (removes trailing curJ.punct first, else deletes the whole word behind the cursor; Shift+Backspace or active typing trims 1 char). Left-edge clicks (jointSide === 'left') delete punctuation or the word immediately before the clicked word. ArrowLeft/ArrowRight now step cleanly word-by-word including ArrowRight from Home (writeAfter === null).\n" +
        "3. [FIXED] Library/DictationPolicy.js apply(items): Cross-span post-hoc 'literal' and 'period literal comma' now revert the preceding command/punctuation backward before interpreting the following comma, instead of binding forward onto 'comma'.\n" +
        "4. [FIXED] Library/DictationVoiceEditor.js handleTranscript(): Bare 'lowercase' / 'uppercase' / 'capitalize' / 'bold' / 'italicize' now bypass 'edit' whenever softRange, hovered word, or selected word is active—leaving the write head untouched and allowing immediate post-hoc 'literal' revert.\n" +
        "5. [FIXED] DictationLab.js + LatticeSurface._injectStyles(): Upgraded .ls-btn toolbar chips to match Luno's DictationComposer aesthetic.\n" +
        "6. [OPEN FOR BEST MODEL / TESTING]: (a) Mobile soft-keyboard IME input ('Unidentified' keyCode 229 on div[tabindex=0]), (b) verifying multi-word choice replacement when typing over a multi-word span, (c) syncing updated Library/* files to AardvarkExtension/vendor/dictation/ (or LunoExtension/vendor/dictation/), (d) optional local Whisper slow-path daemon (applySecondOpinion + buildWhisperPromptHint) for automatic punctuation & capitalization."
      ];
    }
  static p_kb_literal() {
    return [
      "**Live Bug Reproduced (`DictationPolicy.apply` in `Library/DictationPolicy.js`):** Saying `\"period literal comma\"` (expecting the word `period` followed by `,`) currently produces `\". comma\"`.",
      "**Root Cause:** In `DictationPolicy.apply()`, when scanning `\"literal\"` at `i = 1`, branch `(1) Forward literal` checks `forwardHit = matchAt(i + 1, true)` **before** checking `(2) Immediate post-hoc literal` (`prevOut` is revertible). Because `\"comma\"` is also a command, `\"literal\"` binds forward onto `\"comma\"` instead of reverting `\"period\"` backward, leaving `\"period\"` as `.` and turning `\"comma\"` into literal text. Fix requires disambiguating backward vs. forward binding (e.g., when `prevOut` is an unescaped command/punct AND `next` is a punct/command, or tracking `speechStart`/pause timing)."
    ];
  }

  static p_kb_css() {
    return [
      "**Standalone `DictationLab` Styling vs. Luno (`DictationLab/DictationLab.js` vs. `Library/DictationComposer.js`):** `DictationComposer._buildUI()` styles every button via `mkBtn()` with explicit `monospace`, `11px–12px`, `fontWeight: 700`, `borderRadius: 6px`, `1px solid #30363d`, `#11151c` header bar, and semantic colors (`#0d2818`/`#3fb950` for Listen, `#003847`/`#00f2fe` for Controls, `#fbbf24`, `#c084fc`). `DictationLab.js` uses bare `.ls-btn` inside an unstyled flex `bar` with 14 ungrouped buttons. Align `DictationLab.js` toolbar CSS and group secondary toggles into a clean drawer/menu."
    ];
  }
}

class DictationExtensionPlanDoc {
  static getMeta() {
    return {
      kicker: 'Unified Extension & Luno Staging Spec',
      title: '5. LunoExtension Architecture, 1-Click Stage/Clean & Site Scraper',
      subtitle: 'Complete verified inventory of AardvarkExtension, QuoraToysExtension, BookmarkletWorkshop, LunoServer, and the blueprint for creating LunoProjects/LunoExtension/.'
    };
  }

  static manifest() {
    return [
      {
        section: 'ext_inventory',
        partLabel: 'Chapter 5 • Verified Master Map',
        title: 'Master Code Locations (Hashes Verified Across Workspace)',
        blocks: [
          { id: 'p_ext_goal', type: 'p' },
          { id: 'sidebar_ext_masters', type: 'sidebar', kicker: 'Authoritative Masters', title: 'Where Every Feature Master Lives Today' }
        ]
      },
      {
        section: 'ext_stage_clean',
        partLabel: 'Chapter 5 • Build & Clean Loop',
        title: '1-Click Stage / Clean Extension Mechanism in Luno',
        blocks: [
          { id: 'p_ext_staging', type: 'p' },
          { id: 'sidebar_ext_staging', type: 'sidebar', kicker: 'Zero Duplicate Masters', title: 'Stage-to-Vendor, Load Unpacked & Clean Workflow' }
        ]
      },
      {
        section: 'ext_scraper_bookmarklets',
        partLabel: 'Chapter 5 • Self-Improving Bridge & Bookmarklets',
        title: 'Site Scraper (`QuoraBridge`), Luno Teleport, COOP Relay & Modular Bookmarklets',
        blocks: [
          { id: 'p_ext_bridge', type: 'p' },
          { id: 'p_ext_bookmarklets', type: 'p' },
          { id: 'sidebar_ext_threads', type: 'sidebar', kicker: 'Next Threads', title: 'Lightweight Thread Loading Sets (visibilitySets)' }
        ]
      }
    ];
  }

  static p_ext_goal() {
    return [
      "**Target Directory:** Create a fresh sibling directory `LunoProjects/LunoExtension/` leaving `AardvarkExtension/` and `QuoraToysExtension/` intact until the unified extension is verified, then retire both legacy folders.",
      "**All-In-One Scope:** Combine Inline Lattice Dictation, Aardvark DOM Inspector, QuoraToys Drawing/Matting Studio (`QuoraMinimalStudio`), Site Structure Scraper (`QuoraBridge`), Luno Teleport + COOP Relay, Video Looper, Bookmarks Organizer, LLM Helper, and Modular Bookmarklet Generator."
    ];
  }

  static sidebar_ext_masters() {
    return [
      "Verified Master Sources (Never Edit Copies Inside Extensions):\n" +
      "• Dictation Core (Match Verified): Library/{DictationLattice,DictationPolicy,DictationEngineAdapter,DictationVoiceEditor,LatticeOverlaySvg,LatticeSurface,DictationTimelineDrawer}.js (already matched in AardvarkExtension/vendor/dictation/).\n" +
      "• Drawing & Image Studio: QuoraToys/js/{QuoraMinimalStudio,MinimalStudioMatting,MinimalStudioVector,MinimalStudioLayersExport,MinimalStudioPageSlicer,MinimalStudioAtlasLab,StudioGeometry,StudioKeyRouter,StudioPrefsStore,StudioSessionStore,StereogramEngine,QuoraToys}.js + Library/{AppColorUtils,ColorPicker,HueRingCP,TriangleCP,SpriteAtlasKit}.js + Library/curve/* (replaces stale DrawingTool.js & CurveFitter.js).\n" +
      "• Teleport & Site Scraper: Luno/teleport/LunoTeleportAgentSrc.js (identical to QuoraToysExtension/features/LunoTeleportAgentSrc.js) + QuoraToysExtension/features/QuoraBridge.js + QuoraToysExtension/features/QuoraToysInSitu.js + AardvarkExtension/background.js (YOLO_RPC_REQ_RELAY).\n" +
      "• Inline Dictation, Aardvark, Video Looper & Bookmarks: AardvarkExtension/features/AardvarkInlineDictation.js, content/DictationFieldBadge.js, features/{Aardvark*,Video*,SegmentManager,TimelineUI,LooperKeystrokeHandler,LlmHelper*}.js, content/{YouTubeContent,PlayerBridge,GoogleContent,ContentController}.js, services/{YouTubeService,BookmarkService}.js, BookMarksOrganizer/.\n" +
      "• Modular Bookmarklets: BookmarkletWorkshop/{BookmarkletApp,BookmarkletEncoder,BookmarkletPresets,BookmarkletUI,...}.js + aardvarkBookmarklet/ + Luno/docs/LunoTeleportDocsTab.js.\n" +
      "• Shared UI Utils: Library/DomBasics.js, Library/UITools.js (replaces stale utils/DialogBox.js), Library/WindowMessenger.js."
    ];
  }

  static p_ext_staging() {
    return [
      "**Problem Solved:** Chrome MV3 requires all extension scripts and `web_accessible_resources` to reside inside the unpacked extension directory, yet master files live in `Library/`, `QuoraToys/`, and `Luno/teleport/` and are shared across ~20 projects.",
      "**Solution:** Keep only extension-specific files permanently in `LunoExtension/` (adding `vendor/` to `LunoExtension/.gitignore`), and declare a `\"stageMap\"` inside `LunoExtension/luno.json` mapping each master file to `LunoExtension/vendor/...`."
    ];
  }

  static sidebar_ext_staging() {
      return [
        "Verified LunoServer & UI Hooks for 1-Click Stage/Clean Build (Step 6 Recon):\n" +
        "1. Luno/core/LunoServer.js Routes (lines 1258-1361): Add POST /api/extension/stage and POST /api/extension/clean right beside /api/deploy (line 1334) and /api/save (line 1338), using LunoServer.getWebRootDir() and LunoServer.resolveProjectBaseDir('LunoExtension'). Note: executeServerScript injects `fs`, so any RUN: SERVER script must avoid redeclaring `const fs` (use `const _fs = typeof fs !== 'undefined' ? fs : require('fs')`).\n" +
        "2. Luno/app/ClientAppUI.js & LunoDeployEngine.js: Wire 'Stage Extension' / 'Clean Staged' buttons in renderGitDeck() (ClientAppUI.js line 525) or Starter Cards (line 80-103).\n" +
        "3. LunoExtension/luno.json 'stageMap' + .gitignore: Keep vendor/ gitignored inside LunoExtension/. stageMap copies:\n" +
        "   • Dictation: Library/{DictationLattice,DictationPolicy,DictationEngineAdapter,DictationVoiceEditor,LatticeOverlaySvg,LatticeSurface,DictationTimelineDrawer}.js -> vendor/dictation/\n" +
        "   • Studio: QuoraToys/js/{QuoraMinimalStudio,MinimalStudioMatting,MinimalStudioVector,MinimalStudioLayersExport,MinimalStudioPageSlicer,MinimalStudioAtlasLab,StudioGeometry,StudioKeyRouter,StudioPrefsStore,StudioSessionStore,StereogramEngine,QuoraToys}.js + QuoraToys/css/basicsWithDialogBox.css + Library/{AppColorUtils,ColorPicker,HueRingCP,TriangleCP,SpriteAtlasKit}.js + Library/curve/* -> vendor/studio/\n" +
        "   • Teleport & Utils: Luno/teleport/LunoTeleportAgentSrc.js -> vendor/teleport/, Library/{DomBasics,UITools,WindowMessenger}.js -> vendor/lib/\n" +
        "4. Static/Zip Fallback: Reuse AardvarkExtension/src/App.js (showDirectoryPicker + _createZip) and LunoZipExporter.createZip() for zero-server sharing."
      ];
    }
  static p_ext_bridge() {
    return [
      "**Self-Improving Site Scraper + Luno Bridge:** `QuoraBridge.js` already exposes `walkDom`, `query`, `findEditables`, `watchMutations`, `getAardvarkSelection`, `triggerTool`, `fillTextField`, and `scrapeStructure` over `WindowMessenger`, while `AardvarkExtension/background.js` already implements `YOLO_RPC_REQ_RELAY` across extension messaging.",
      "**Unified Bridge Goal:** Combine `QuoraBridge.js` + `LunoTeleportAgentSrc.js` + background `chrome.tabs` relay so `luno.tp` in `RUN: CLIENT` scripts works even on strict COOP/CSP sites (like Quora and Google AI Studio—making `opMount` Trusted-Types-safe with `createElement`/`textContent` and zero `innerHTML`). Using this bridge, the LLM can inspect a site's live DOM and wire `AardvarkInlineDictation` + `QuoraMinimalStudio` directly into native page editors and image frames."
    ];
  }

  static p_ext_bookmarklets() {
    return [
      "**Modular Bookmarklet Flexibility:** Keep `BookmarkletWorkshop` + `LunoTeleportAgentSrc` compiler integrated so single-purpose bookmarklets (`🌙 Luno Link`, `🔍 Aardvark`, `🔁 Video Looper`, `✨ Quora Studio`) can still be customized by an LLM and dragged straight to the bookmarks bar without installing the full extension."
    ];
  }

  static sidebar_ext_threads() {
      return [
        "Fresh-Thread Loading Recipes (Smallest Context for Highest Focus):\n" +
        "• Thread A — Build LunoProjects/LunoExtension/ + Luno /api/extension/stage & clean:\n" +
        "  Target Luno (visibilitySet: 'storage-deploy' or 'core-light') + pull Luno/core/LunoServer.js (LINES 1255-1365), QuoraToysExtension/{manifest.json,background.js,features/QuoraBridge.js,features/QuoraToysInSitu.js}, and AardvarkExtension/{manifest.json,background.js,PopupController.js,popup.html,config.js,content/*}.\n" +
        "  Merge: Aardvark + Inline Dictation + QuoraMinimalStudio + QuoraBridge + LunoTeleportAgentSrc + YOLO_RPC_REQ_RELAY (COOP bypass) + Video Looper + Bookmarks Organizer + LLM Helper + BookmarkletWorkshop.\n" +
        "• Thread B — Dictation Edge-Case Testing, Mobile IME & Whisper Slow-Path:\n" +
        "  Target DictationLab (visibilitySet: 'keyboard-fix') + pull Library/{LatticeSurface,DictationLattice,DictationPolicy,DictationVoiceEditor,DictationComposer}.js.\n" +
        "  Focus: Test word-level Backspace/Arrows/lowercase/literal fixes live, handle mobile IME (key === 'Unidentified'), and wire Iteration 15 local Whisper slow-path.\n" +
        "• Thread C — Site Scraper + In-Page Quora & AI Studio Integration:\n" +
        "  Target Luno (visibilitySet: 'teleport') + LunoExtension/features/QuoraBridge.js + QuoraToys (QuoraMinimalStudio). Make opMount Trusted-Types-safe (createElement/textContent, zero innerHTML) and wire Quora reply-box dictation + inline image markup."
      ];
    }
}

globalThis.DictationKeyboardSpecDoc = DictationKeyboardSpecDoc;
globalThis.DictationExtensionPlanDoc = DictationExtensionPlanDoc;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DictationKeyboardSpecDoc, DictationExtensionPlanDoc };
}