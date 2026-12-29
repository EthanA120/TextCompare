(() => {
  "use strict";

  // --------------------------------------------------
  // SVG Icons (Sun / Moon / Toggle chevrons)
  // --------------------------------------------------
  const ICON_SUN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  const ICON_MOON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

  // --------------------------------------------------
  // DOM References
  // --------------------------------------------------
  const el = (id) => document.getElementById(id);

  const appEl = document.querySelector(".app");
  const inputOriginal = el("inputOriginal");
  const inputModified = el("inputModified");
  const editorBodyOriginal = inputOriginal.closest(".editor-body");
  const editorBodyModified = inputModified.closest(".editor-body");
  const gutterOriginal = el("gutterOriginal");
  const gutterModified = el("gutterModified");
  const statsOriginal = el("statsOriginal");
  const statsModified = el("statsModified");
  const originalFilename = el("originalFilename");
  const modifiedFilename = el("modifiedFilename");
  const editorsSection = el("editorsSection");

  const btnCompare = el("btnCompare");
  const btnUndo = el("btnUndo");
  const btnRedo = el("btnRedo");
  const btnSample = el("btnSample");
  const btnSwap = el("btnSwap");
  const btnClear = el("btnClear");
  const btnRemoveEmptyLines = el("btnRemoveEmptyLines");
  const btnRtl = el("btnRtl");
  const rtlLabel = el("rtlLabel");
  const fontSelect = el("fontSelect");
  const resultsSection = el("resultsSection");
  const btnTheme = el("btnTheme");
  const themeIcon = el("themeIcon");
  const btnToggleEditors = el("btnToggleEditors");
  const toggleEditorsIcon = el("toggleEditorsIcon");
  const toggleEditorsLabel = el("toggleEditorsLabel");
  const btnOptions = el("btnOptions");
  const optionsPanel = el("optionsPanel");
  const optionsWrap = el("optionsWrap");
  const optionsBadge = el("optionsBadge");
  const btnCopyDiff = el("btnCopyDiff");
  const btnDownloadDiff = el("btnDownloadDiff");
  const btnPrint = el("btnPrint");
  const btnPrevDiff = el("btnPrevDiff");
  const btnNextDiff = el("btnNextDiff");
  const navCounter = el("navCounter");
  const navControls = el("navControls");
  const btnToggleInlinePairing = el("btnToggleInlinePairing");
  const inlinePairingLabel = el("inlinePairingLabel");

  const chipHideUnchanged = el("chipHideUnchanged");
  const chipIgnoreBlankLines = el("chipIgnoreBlankLines");
  const chipIgnoreWhitespace = el("chipIgnoreWhitespace");
  const chipIgnoreCase = el("chipIgnoreCase");
  const chipWrapEditors = el("chipWrapEditors");
  const chipWrapLines = el("chipWrapLines");
  const chipConvertBreaks = el("chipConvertBreaks");
  const chipBreaksCount = el("chipBreaksCount");

  const btnFixBreaksOriginal = el("btnFixBreaksOriginal");
  const btnFixBreaksModified = el("btnFixBreaksModified");
  const fixBreaksLabelOriginal = el("fixBreaksLabelOriginal");
  const fixBreaksLabelModified = el("fixBreaksLabelModified");
  const specialBreaksBanner = el("specialBreaksBanner");
  const specialBreaksText = el("specialBreaksText");
  const btnFixAllBreaks = el("btnFixAllBreaks");
  const btnDismissBreaks = el("btnDismissBreaks");

  const optLiveCompare = el("optLiveCompare");
  const optSyncScroll = el("optSyncScroll");
  const optGranularity = el("optGranularity");
  const optIgnoreWhitespace = el("optIgnoreWhitespace");
  const optIgnoreCase = el("optIgnoreCase");
  const optIgnoreBlankLines = el("optIgnoreBlankLines");
  const optIgnoreQuotesDashes = el("optIgnoreQuotesDashes");
  const optDetectMoved = el("optDetectMoved");
  const optHideUnchanged = el("optHideUnchanged");
  const optWrapEditors = el("optWrapEditors");
  const optWrapLines = el("optWrapLines");
  const optHighlightMatchingInputLine = el("optHighlightMatchingInputLine");
  const optIgnoreRegex = el("optIgnoreRegex");
  const regexError = el("regexError");

  const confirmModal = el("confirmModal");
  const btnConfirmCancel = el("btnConfirmCancel");
  const btnConfirmProceed = el("btnConfirmProceed");

  const summaryStats = el("summaryStats");
  const activeFilters = el("activeFilters");
  const diffOutput = el("diffOutput");
  const toastEl = el("toast");
  const toastMsg = el("toastMsg");
  const toastUndo = el("toastUndo");
  const viewButtons = Array.from(document.querySelectorAll(".seg-btn[data-view]"));

  // --------------------------------------------------
  // State
  // --------------------------------------------------
  const STORAGE_KEY = "textcompare_prefs_v2";
  const CONTEXT_LINES = 3;
  const MAX_LCS_CELLS = 4_000_000;
  const MAX_INLINE_CHARS = 2500;
  const FULL_LINE_CHANGE_RATIO = 0.25;

  const SPECIAL_BREAKS_RE = /[\u2028\u2029\v]/g;
  const MAX_WRAP_MEASURE_LINES = 800;

  let currentView = "split";
  let inlinePairing = "row";
  let isRtl = false;
  let lastDiffOps = [];
  let lastHunkCount = 0;
  let activeHunkIndex = -1;
  let expandedFolds = new Set();
  let compareTimer = null;
  let toastTimer = null;
  let isSyncingScroll = false;
  const undoStack = [];
  const redoStack = [];
  const HISTORY_LIMIT = 100;
  const TYPING_DEBOUNCE_MS = 650;
  let typingTimer = null;
  let typingSessionActive = false;
  let typingBaseline = null;
  let breaksBannerDismissed = false;
  let gutterMirrorEl = null;
  let activeInputLineHighlight = null;

  // --------------------------------------------------
  // Utilities
  // --------------------------------------------------
  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg, allowUndo = false) {
    toastMsg.textContent = msg;
    toastUndo.hidden = !allowUndo;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
      setTimeout(() => {
        toastEl.hidden = true;
      }, 220);
    }, allowUndo ? 5000 : 2200);
  }

  function getEditorSnapshot() {
    return {
      orig: inputOriginal.value,
      mod: inputModified.value,
      origName: originalFilename.textContent,
      origHidden: originalFilename.hidden,
      modName: modifiedFilename.textContent,
      modHidden: modifiedFilename.hidden,
    };
  }

  function snapshotsEqual(a, b) {
    return a && b &&
      a.orig === b.orig &&
      a.mod === b.mod &&
      a.origName === b.origName &&
      a.origHidden === b.origHidden &&
      a.modName === b.modName &&
      a.modHidden === b.modHidden;
  }

  function updateHistoryButtons() {
    btnUndo.disabled = undoStack.length === 0;
    btnRedo.disabled = redoStack.length === 0;
  }

  function finishTypingSession() {
    typingSessionActive = false;
    typingBaseline = null;
    clearTimeout(typingTimer);
    typingTimer = null;
  }

  function saveUndoSnapshot() {
    finishTypingSession();
    const snapshot = getEditorSnapshot();
    if (snapshotsEqual(undoStack[undoStack.length - 1], snapshot)) return;
    undoStack.push(snapshot);
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
    updateHistoryButtons();
  }

  function beginTypingHistory(baseline = null) {
    if (!typingSessionActive) {
      typingSessionActive = true;
      const snapshot = baseline || getEditorSnapshot();
      if (!snapshotsEqual(undoStack[undoStack.length - 1], snapshot)) {
        undoStack.push(snapshot);
        if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
        redoStack.length = 0;
        updateHistoryButtons();
      }
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(finishTypingSession, TYPING_DEBOUNCE_MS);
  }

  function applyEditorSnapshot(snapshot) {
    inputOriginal.value = snapshot.orig;
    inputModified.value = snapshot.mod;
    originalFilename.textContent = snapshot.origName;
    originalFilename.hidden = snapshot.origHidden;
    modifiedFilename.textContent = snapshot.modName;
    modifiedFilename.hidden = snapshot.modHidden;
    updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    updateEditorMeta(inputModified, gutterModified, statsModified);
    updateSpecialBreaksUI();
  }

  function restoreUndoSnapshot() {
    finishTypingSession();
    if (undoStack.length === 0) return;
    redoStack.push(getEditorSnapshot());
    applyEditorSnapshot(undoStack.pop());
    if (redoStack.length > HISTORY_LIMIT) redoStack.shift();
    updateHistoryButtons();
    runCompare(true);
    showToast("Previous text restored");
  }

  function restoreRedoSnapshot() {
    finishTypingSession();
    if (redoStack.length === 0) return;
    undoStack.push(getEditorSnapshot());
    applyEditorSnapshot(redoStack.pop());
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    updateHistoryButtons();
    runCompare(true);
    showToast("Change restored");
  }

  function normalizeLineEndings(text) {
    return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  }

  function splitLines(text) {
    if (text === "") return [];
    return normalizeLineEndings(text).split("\n");
  }

  function countStats(text) {
    const normalized = normalizeLineEndings(text);
    const lines = normalized === "" ? 0 : normalized.split("\n").length;
    const trimmed = normalized.trim();
    const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
    return { lines, words, chars: normalized.length };
  }

  function countSpecialBreaks(text) {
    if (!text) return 0;
    const matches = text.match(SPECIAL_BREAKS_RE);
    return matches ? matches.length : 0;
  }

  function convertSpecialBreaks(text) {
    return text.replace(SPECIAL_BREAKS_RE, "\n");
  }

  function updateSpecialBreaksUI() {
    const origCount = countSpecialBreaks(inputOriginal.value);
    const modCount = countSpecialBreaks(inputModified.value);
    const total = origCount + modCount;

    btnFixBreaksOriginal.hidden = origCount === 0;
    fixBreaksLabelOriginal.textContent = origCount > 0 ? `Fix breaks (${origCount})` : "Fix breaks";

    btnFixBreaksModified.hidden = modCount === 0;
    fixBreaksLabelModified.textContent = modCount > 0 ? `Fix breaks (${modCount})` : "Fix breaks";

    chipConvertBreaks.classList.toggle("has-breaks", total > 0);
    chipBreaksCount.textContent = String(total);
    chipBreaksCount.hidden = total === 0;

    if (total === 0) {
      breaksBannerDismissed = false;
      specialBreaksBanner.hidden = true;
      return;
    }

    if (!breaksBannerDismissed) {
      const detail = [];
      if (origCount > 0) detail.push(`${origCount} in Original`);
      if (modCount > 0) detail.push(`${modCount} in Modified`);
      specialBreaksText.textContent = `Detected ${total} special line break${total === 1 ? "" : "s"} (\\u2028, \\u2029, \\v): ${detail.join(", ")}.`;
      specialBreaksBanner.hidden = false;
    } else {
      specialBreaksBanner.hidden = true;
    }
  }

  function applyConvertSpecialBreaks(side) {
    const origCount = countSpecialBreaks(inputOriginal.value);
    const modCount = countSpecialBreaks(inputModified.value);

    const doOrig = (side === "original" || side === "both") && origCount > 0;
    const doMod = (side === "modified" || side === "both") && modCount > 0;

    if (!doOrig && !doMod) {
      showToast("No special line breaks (\\u2028, \\u2029, \\v) found");
      return;
    }

    saveUndoSnapshot();
    let converted = 0;

    if (doOrig) {
      converted += origCount;
      inputOriginal.value = convertSpecialBreaks(inputOriginal.value);
      updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    }
    if (doMod) {
      converted += modCount;
      inputModified.value = convertSpecialBreaks(inputModified.value);
      updateEditorMeta(inputModified, gutterModified, statsModified);
    }

    breaksBannerDismissed = false;
    updateSpecialBreaksUI();
    runCompare(true);
    showToast(`Converted ${converted} special line break${converted === 1 ? "" : "s"} to regular lines`, true);
  }

  function ensureGutterMirror() {
    if (!gutterMirrorEl) {
      gutterMirrorEl = document.createElement("div");
      gutterMirrorEl.className = "gutter-mirror";
      gutterMirrorEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(gutterMirrorEl);
    }
    return gutterMirrorEl;
  }

  function updateEditorMeta(textarea, gutter, statsEl) {
    const text = textarea.value;
    const { lines, words } = countStats(text);
    statsEl.textContent = `${lines.toLocaleString()} ${lines === 1 ? "line" : "lines"} · ${words.toLocaleString()} w`;

    const rawLines = text === "" ? [""] : normalizeLineEndings(text).split("\n");
    const shouldMeasureWrap =
      optWrapEditors.checked && textarea.clientWidth > 0 && rawLines.length <= MAX_WRAP_MEASURE_LINES;

    if (shouldMeasureWrap) {
      const style = window.getComputedStyle(textarea);
      const mirror = ensureGutterMirror();
      mirror.style.width = `${textarea.clientWidth}px`;
      mirror.style.fontFamily = style.fontFamily;
      mirror.style.fontSize = style.fontSize;
      mirror.style.fontWeight = style.fontWeight;
      mirror.style.letterSpacing = style.letterSpacing;
      mirror.style.lineHeight = style.lineHeight;
      mirror.style.paddingLeft = style.paddingLeft;
      mirror.style.paddingRight = style.paddingRight;
      mirror.style.direction = style.direction;
      mirror.style.textAlign = style.textAlign;
      mirror.style.paddingTop = "0";
      mirror.style.paddingBottom = "0";

      const lineHeightPx = parseFloat(style.lineHeight) || 19.375;
      const frag = document.createDocumentFragment();
      const probes = [];
      for (let i = 0; i < rawLines.length; i++) {
        const probe = document.createElement("div");
        probe.textContent = rawLines[i] === "" ? "\u00a0" : rawLines[i];
        frag.appendChild(probe);
        probes.push(probe);
      }
      mirror.innerHTML = "";
      mirror.appendChild(frag);

      const gutterFrag = document.createDocumentFragment();
      for (let i = 0; i < probes.length; i++) {
        const h = Math.max(lineHeightPx, probes[i].getBoundingClientRect().height);
        const lnEl = document.createElement("div");
        lnEl.className = "gutter-line";
        lnEl.style.height = `${h}px`;
        lnEl.style.lineHeight = `${lineHeightPx}px`;
        lnEl.textContent = String(i + 1);
        gutterFrag.appendChild(lnEl);
      }
      gutter.innerHTML = "";
      gutter.appendChild(gutterFrag);
    } else {
      const gutterFrag = document.createDocumentFragment();
      const count = Math.max(1, rawLines.length);
      for (let i = 1; i <= count; i++) {
        const lnEl = document.createElement("div");
        lnEl.className = "gutter-line";
        lnEl.textContent = String(i);
        gutterFrag.appendChild(lnEl);
      }
      gutter.innerHTML = "";
      gutter.appendChild(gutterFrag);
    }

    gutter.scrollTop = textarea.scrollTop;
  }

  function refreshAllGutters() {
    updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    updateEditorMeta(inputModified, gutterModified, statsModified);
  }

  // --------------------------------------------------
  // Preferences, Theme, RTL & Quick Chip Sync
  // --------------------------------------------------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeIcon.innerHTML = theme === "dark" ? ICON_SUN : ICON_MOON;
  }

  function applyFont(font) {
    const stacks = {
      system: '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif',
      arial: 'Arial, "Segoe UI", sans-serif',
      heebo: '"Heebo", "Segoe UI", Arial, sans-serif',
      inter: '"Inter", "Segoe UI", Arial, sans-serif',
      geist: '"Geist", "Segoe UI", Arial, sans-serif',
    };
    const stack = stacks[font] || stacks.system;
    document.documentElement.style.setProperty("--font-text", stack);
  }

  function applyRtl(enabled) {
    isRtl = !!enabled;
    appEl.classList.toggle("rtl-mode", isRtl);
    btnRtl.classList.toggle("active", isRtl);
    btnRtl.setAttribute("aria-pressed", String(isRtl));
    rtlLabel.textContent = "RTL";
    inputOriginal.setAttribute("dir", isRtl ? "rtl" : "ltr");
    inputModified.setAttribute("dir", isRtl ? "rtl" : "ltr");
  }

  function clearInputLineHighlight() {
    if (!activeInputLineHighlight) return;
    const { editorCard } = activeInputLineHighlight;
    editorCard?.classList.remove("input-line-highlight");
    activeInputLineHighlight = null;
  }

  function getLineOffsets(text) {
    const offsets = [0];
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "\n") offsets.push(i + 1);
    }
    offsets.push(text.length);
    return offsets;
  }

  function selectInputLine(textarea, lineNo) {
    const text = textarea.value;
    const lines = normalizeLineEndings(text).split("\n");
    if (lineNo < 1 || lineNo > lines.length) return false;

    const offsets = getLineOffsets(normalizeLineEndings(text));
    const start = offsets[lineNo - 1];
    const end = offsets[lineNo] - (lineNo < offsets.length - 1 ? 1 : 0);
    if (start === end || lines[lineNo - 1].trim() === "") return false;

    clearInputLineHighlight();
    textarea.setSelectionRange(start, end);

    const style = window.getComputedStyle(textarea);
    const mirror = ensureGutterMirror();
    mirror.style.width = `${textarea.clientWidth}px`;
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontWeight = style.fontWeight;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.style.lineHeight = style.lineHeight;
    mirror.style.paddingLeft = style.paddingLeft;
    mirror.style.paddingRight = style.paddingRight;
    mirror.style.direction = style.direction;
    mirror.style.textAlign = style.textAlign;
    mirror.innerHTML = "";
    lines.forEach((line) => {
      const probe = document.createElement("div");
      probe.textContent = line || "\u00a0";
      mirror.appendChild(probe);
    });
    const lineProbe = mirror.children[lineNo - 1];
    const lineTop = lineProbe ? lineProbe.getBoundingClientRect().top - mirror.getBoundingClientRect().top : 0;
    textarea.scrollTop = Math.max(0, lineTop - textarea.clientHeight / 2);

    const editorCard = textarea.closest(".editor-card");
    clearInputLineHighlight();
    textarea.focus({ preventScroll: true });
    textarea.setSelectionRange(start, end);
    editorCard?.scrollIntoView({ behavior: "smooth", block: "center" });
    editorCard?.classList.add("input-line-highlight");
    activeInputLineHighlight = { textarea, lineNo, editorCard };
    setTimeout(() => {
      if (activeInputLineHighlight?.textarea === textarea) {
        editorCard?.classList.remove("input-line-highlight");
      }
    }, 1400);
    return true;
  }

  function revealDiffInputLine(side, lineNo) {
    const selector = `[data-input-side="${side}"][data-input-line="${lineNo}"]`;
    let cell = diffOutput.querySelector(selector);
    if (cell) return cell;
    if (currentView !== "split" || !optHideUnchanged.checked) return null;

    const opts = buildOptions();
    const { rows } = buildSplitRows(lastDiffOps, opts);
    const rowIndex = rows.findIndex((row) => {
      const line = side === "original" ? row.left?.oldLine : row.right?.newLine;
      return line === lineNo;
    });
    if (rowIndex < 0) return null;

    const keep = new Array(rows.length).fill(false);
    const isChange = rows.map((row) => row.kind === "change");
    for (let i = 0; i < rows.length; i++) {
      if (!isChange[i]) continue;
      const from = Math.max(0, i - CONTEXT_LINES);
      const to = Math.min(rows.length - 1, i + CONTEXT_LINES);
      for (let k = from; k <= to; k++) keep[k] = true;
    }

    let i = 0;
    while (i < rows.length) {
      if (keep[i]) {
        i++;
        continue;
      }
      const start = i;
      while (i < rows.length && !keep[i]) i++;
      if (rowIndex >= start && rowIndex < i) {
        expandedFolds.add(`fold-${start}-${i}`);
        runCompare(false);
        cell = diffOutput.querySelector(selector);
        break;
      }
    }
    return cell;
  }

  function highlightDiffInputLine(cell) {
    diffOutput.querySelectorAll(".diff-code.input-line-highlight").forEach((el) => {
      el.classList.remove("input-line-highlight");
    });
    diffOutput.querySelectorAll("tr.diff-row.is-active").forEach((row) => {
      row.classList.remove("is-active");
    });

    const row = cell.closest("tr");
    cell.classList.add("input-line-highlight");
    row?.classList.add("is-active");
    cell.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      cell.classList.remove("input-line-highlight");
      row?.classList.remove("is-active");
    }, 1400);
  }

  function applyWrapEditors(enabled) {
    appEl.classList.toggle("wrap-editors", !!enabled);
    refreshAllGutters();
  }

  function syncQuickChips() {
    const syncPair = (chip, checkbox) => {
      chip.classList.toggle("active", checkbox.checked);
      chip.setAttribute("aria-pressed", String(checkbox.checked));
    };
    syncPair(chipHideUnchanged, optHideUnchanged);
    syncPair(chipIgnoreBlankLines, optIgnoreBlankLines);
    syncPair(chipIgnoreWhitespace, optIgnoreWhitespace);
    syncPair(chipIgnoreCase, optIgnoreCase);
    syncPair(chipWrapEditors, optWrapEditors);
    syncPair(chipWrapLines, optWrapLines);
  }

  const optionHints = {
    optLiveCompare: "Live compare updates the comparison automatically as you edit.",
    optSyncScroll: "The Original and Modified editors now scroll together.",
    optWrapEditors: "Long input lines will wrap inside the editor boxes.",
    optWrapLines: "Long lines in the comparison result will wrap.",
    optHideUnchanged: "Unchanged sections are collapsed in the comparison result.",
    optIgnoreWhitespace: "Extra spaces and tabs are ignored during comparison.",
    optIgnoreCase: "Uppercase and lowercase differences are ignored.",
    optIgnoreBlankLines: "Empty lines are ignored during comparison.",
    optIgnoreQuotesDashes: "Differences in quotes and dashes are ignored.",
    optDetectMoved: "Moved lines are detected and marked in the result.",
    optHighlightMatchingInputLine: "Ctrl+click a Side-by-Side line or input line to jump to its matching line.",
  };

  function savePrefs() {
    try {
      const prefs = {
        theme: document.documentElement.getAttribute("data-theme") || "light",
        font: fontSelect.value,
        rtl: isRtl,
        view: currentView,
        inlinePairing,
        granularity: optGranularity.value,
        liveCompare: optLiveCompare.checked,
        syncScroll: optSyncScroll.checked,
        ignoreWhitespace: optIgnoreWhitespace.checked,
        ignoreCase: optIgnoreCase.checked,
        ignoreBlankLines: optIgnoreBlankLines.checked,
        ignoreQuotesDashes: optIgnoreQuotesDashes.checked,
        detectMoved: optDetectMoved.checked,
        hideUnchanged: optHideUnchanged.checked,
        wrapEditors: optWrapEditors.checked,
        wrapLines: optWrapLines.checked,
        highlightMatchingInputLine: optHighlightMatchingInputLine.checked,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }

  function loadPrefs() {
    let prefs = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) prefs = JSON.parse(raw);
    } catch {
      prefs = null;
    }

    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefs?.theme || (prefersDark ? "dark" : "light"));
    const font = prefs?.font || "geist";
    fontSelect.value = ["system", "arial", "heebo", "inter", "geist"].includes(font) ? font : "geist";
    applyFont(fontSelect.value);
    applyRtl(Boolean(prefs?.rtl));

    if (prefs) {
      if (prefs.view) setView(prefs.view, false);
      if (prefs.inlinePairing === "block" || prefs.inlinePairing === "row") {
        inlinePairing = prefs.inlinePairing;
      }
      if (prefs.granularity) optGranularity.value = prefs.granularity;
      if (typeof prefs.liveCompare === "boolean") optLiveCompare.checked = prefs.liveCompare;
      if (typeof prefs.syncScroll === "boolean") optSyncScroll.checked = prefs.syncScroll;
      if (typeof prefs.ignoreWhitespace === "boolean") optIgnoreWhitespace.checked = prefs.ignoreWhitespace;
      if (typeof prefs.ignoreCase === "boolean") optIgnoreCase.checked = prefs.ignoreCase;
      if (typeof prefs.ignoreBlankLines === "boolean") optIgnoreBlankLines.checked = prefs.ignoreBlankLines;
      if (typeof prefs.ignoreQuotesDashes === "boolean") optIgnoreQuotesDashes.checked = prefs.ignoreQuotesDashes;
      if (typeof prefs.detectMoved === "boolean") optDetectMoved.checked = prefs.detectMoved;
      if (typeof prefs.hideUnchanged === "boolean") optHideUnchanged.checked = prefs.hideUnchanged;
      if (typeof prefs.wrapEditors === "boolean") optWrapEditors.checked = prefs.wrapEditors;
      if (typeof prefs.wrapLines === "boolean") {
        optWrapLines.checked = prefs.wrapLines;
        diffOutput.classList.toggle("wrap", prefs.wrapLines);
      }
      if (typeof prefs.highlightMatchingInputLine === "boolean") {
        optHighlightMatchingInputLine.checked = prefs.highlightMatchingInputLine;
      }
    }
    appEl.classList.toggle("wrap-editors", optWrapEditors.checked);
    syncQuickChips();
    updateInlinePairingControl();
  }

  // --------------------------------------------------
  // Normalization Options & Active Filter Chips
  // --------------------------------------------------
  function buildOptions() {
    let customRegex = null;
    const rawPattern = optIgnoreRegex.value;
    regexError.hidden = true;
    regexError.textContent = "";
    optIgnoreRegex.classList.remove("is-invalid");

    if (rawPattern.trim() !== "") {
      try {
        customRegex = new RegExp(rawPattern, "g");
      } catch {
        regexError.textContent = "Invalid regex";
        regexError.hidden = false;
        optIgnoreRegex.classList.add("is-invalid");
        customRegex = null;
      }
    }

    return {
      granularity: optGranularity.value,
      ignoreWhitespace: optIgnoreWhitespace.checked,
      ignoreCase: optIgnoreCase.checked,
      ignoreBlankLines: optIgnoreBlankLines.checked,
      ignoreQuotesDashes: optIgnoreQuotesDashes.checked,
      detectMoved: optDetectMoved.checked,
      hideUnchanged: optHideUnchanged.checked,
      wrapLines: optWrapLines.checked,
      customRegex,
      rawPattern: rawPattern.trim(),
    };
  }

  function renderActiveFilterChips(opts) {
    // Count only "More" options on the More button badge
    const moreCount = [
      opts.ignoreQuotesDashes,
      opts.detectMoved,
      Boolean(opts.rawPattern && opts.customRegex),
      opts.granularity !== "word",
    ].filter(Boolean).length;

    optionsBadge.textContent = String(moreCount);
    optionsBadge.hidden = moreCount === 0;

    const chips = [];
    if (opts.ignoreQuotesDashes) chips.push("Quotes & dashes");
    if (opts.detectMoved) chips.push("Moved lines");
    if (opts.rawPattern && opts.customRegex) chips.push(`Regex: /${opts.rawPattern}/`);
    if (opts.granularity !== "word") chips.push(opts.granularity === "char" ? "Char highlight" : "Line only");

    activeFilters.innerHTML = chips
      .map((label) => `<span class="filter-chip">${escapeHtml(label)}</span>`)
      .join("");
  }

  function normalizeForCompare(str, opts) {
    let out = str;
    if (opts.customRegex) {
      opts.customRegex.lastIndex = 0;
      out = out.replace(opts.customRegex, "");
    }
    if (opts.ignoreQuotesDashes) {
      out = out
        .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
        .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
        .replace(/[\u2013\u2014\u2212]/g, "-");
    }
    if (opts.ignoreWhitespace) {
      out = out.replace(/\s+/g, " ").trim();
    }
    if (opts.ignoreCase) {
      out = out.toLowerCase();
    }
    return out;
  }

  // --------------------------------------------------
  // Core Diff Engine
  // --------------------------------------------------
  function diffSequence(aKeys, bKeys) {
    const aLen = aKeys.length;
    const bLen = bKeys.length;

    let start = 0;
    while (start < aLen && start < bLen && aKeys[start] === bKeys[start]) start++;

    let aEnd = aLen;
    let bEnd = bLen;
    while (aEnd > start && bEnd > start && aKeys[aEnd - 1] === bKeys[bEnd - 1]) {
      aEnd--;
      bEnd--;
    }

    const ops = [];
    for (let i = 0; i < start; i++) ops.push({ type: "equal", ai: i, bi: i });

    const midA = aEnd - start;
    const midB = bEnd - start;

    if (midA === 0 && midB > 0) {
      for (let j = start; j < bEnd; j++) ops.push({ type: "add", bi: j });
    } else if (midB === 0 && midA > 0) {
      for (let i = start; i < aEnd; i++) ops.push({ type: "remove", ai: i });
    } else if (midA > 0 && midB > 0) {
      if (midA * midB <= MAX_LCS_CELLS) {
        const cols = midB + 1;
        const dp = new Int32Array((midA + 1) * cols);

        for (let i = midA - 1; i >= 0; i--) {
          const row = i * cols;
          const nextRow = (i + 1) * cols;
          const aVal = aKeys[start + i];
          for (let j = midB - 1; j >= 0; j--) {
            if (aVal === bKeys[start + j]) {
              dp[row + j] = dp[nextRow + j + 1] + 1;
            } else {
              const down = dp[nextRow + j];
              const right = dp[row + j + 1];
              dp[row + j] = down >= right ? down : right;
            }
          }
        }

        let i = 0;
        let j = 0;
        while (i < midA && j < midB) {
          if (aKeys[start + i] === bKeys[start + j]) {
            ops.push({ type: "equal", ai: start + i, bi: start + j });
            i++;
            j++;
          } else if (dp[(i + 1) * cols + j] >= dp[i * cols + (j + 1)]) {
            ops.push({ type: "remove", ai: start + i });
            i++;
          } else {
            ops.push({ type: "add", bi: start + j });
            j++;
          }
        }
        while (i < midA) { ops.push({ type: "remove", ai: start + i }); i++; }
        while (j < midB) { ops.push({ type: "add", bi: start + j }); j++; }
      } else {
        const midOps = anchorFallbackDiff(aKeys, bKeys, start, aEnd, bEnd);
        for (const op of midOps) ops.push(op);
      }
    }

    for (let k = 0; k < aLen - aEnd; k++) ops.push({ type: "equal", ai: aEnd + k, bi: bEnd + k });
    return ops;
  }

  function anchorFallbackDiff(aKeys, bKeys, start, aEnd, bEnd) {
    const bPos = new Map();
    for (let j = start; j < bEnd; j++) {
      const k = bKeys[j];
      if (!bPos.has(k)) bPos.set(k, []);
      bPos.get(k).push(j);
    }

    const ops = [];
    let ai = start;
    let bi = start;

    while (ai < aEnd) {
      const matches = bPos.get(aKeys[ai]);
      let nextBi = -1;
      if (matches) {
        for (const m of matches) {
          if (m >= bi) { nextBi = m; break; }
        }
      }
      if (nextBi !== -1 && nextBi - bi < 200) {
        while (bi < nextBi) { ops.push({ type: "add", bi }); bi++; }
        ops.push({ type: "equal", ai, bi });
        ai++;
        bi++;
      } else {
        ops.push({ type: "remove", ai });
        ai++;
      }
    }
    while (bi < bEnd) { ops.push({ type: "add", bi }); bi++; }
    return ops;
  }

  // --------------------------------------------------
  // Line Diff Wrapper
  // --------------------------------------------------
  function computeLineDiff(origText, modText, opts) {
    const rawOrig = splitLines(origText);
    const rawMod = splitLines(modText);

    const aItems = [];
    rawOrig.forEach((text, idx) => {
      const key = normalizeForCompare(text, opts);
      if (opts.ignoreBlankLines && key.trim() === "") return;
      aItems.push({ text, key, lineNo: idx + 1 });
    });

    const bItems = [];
    rawMod.forEach((text, idx) => {
      const key = normalizeForCompare(text, opts);
      if (opts.ignoreBlankLines && key.trim() === "") return;
      bItems.push({ text, key, lineNo: idx + 1 });
    });

    const rawOps = diffSequence(aItems.map((x) => x.key), bItems.map((x) => x.key));

    const ops = rawOps.map((op) => {
      if (op.type === "equal") {
        return {
          type: "equal",
          mappingKind: "equal",
          oldText: aItems[op.ai].text,
          newText: bItems[op.bi].text,
          oldLine: aItems[op.ai].lineNo,
          newLine: bItems[op.bi].lineNo,
          key: aItems[op.ai].key,
        };
      }
      if (op.type === "remove") {
        return {
          type: "remove",
          mappingKind: "remove",
          oldText: aItems[op.ai].text,
          oldLine: aItems[op.ai].lineNo,
          key: aItems[op.ai].key,
        };
      }
      return {
        type: "add",
        mappingKind: "add",
        newText: bItems[op.bi].text,
        newLine: bItems[op.bi].lineNo,
        key: bItems[op.bi].key,
      };
    });

    if (opts.detectMoved) {
      const removedByKey = new Map();
      const addedByKey = new Map();

      ops.forEach((op, idx) => {
        if (op.key.trim() === "") return;
        if (op.type === "remove") {
          if (!removedByKey.has(op.key)) removedByKey.set(op.key, []);
          removedByKey.get(op.key).push(idx);
        } else if (op.type === "add") {
          if (!addedByKey.has(op.key)) addedByKey.set(op.key, []);
          addedByKey.get(op.key).push(idx);
        }
      });

      for (const [key, remIndices] of removedByKey.entries()) {
        const addIndices = addedByKey.get(key);
        if (!addIndices) continue;
        const pairs = Math.min(remIndices.length, addIndices.length);
        for (let p = 0; p < pairs; p++) {
          const rOp = ops[remIndices[p]];
          const aOp = ops[addIndices[p]];
          rOp.moved = true;
          rOp.movedToLine = aOp.newLine;
          aOp.moved = true;
          aOp.movedFromLine = rOp.oldLine;
        }
      }
    }

    return ops;
  }

  // --------------------------------------------------
  // Unicode-Aware Continuous Inline Diff
  // --------------------------------------------------
  function tokenize(str, granularity) {
    if (granularity === "char") return Array.from(str);
    return str.match(/(\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]+)/gu) || [];
  }

  function buildContinuousTokenSegments(oldStr, newStr, granularity, opts) {
    const oldTokens = tokenize(oldStr, granularity);
    const newTokens = tokenize(newStr, granularity);
    const oldKeys = oldTokens.map((t) => normalizeForCompare(t, opts));
    const newKeys = newTokens.map((t) => normalizeForCompare(t, opts));
    const ops = diffSequence(oldKeys, newKeys);

    let equalChars = 0;
    for (const op of ops) {
      if (op.type === "equal") equalChars += oldTokens[op.ai].trim().length;
    }
    const maxChars = Math.max(oldStr.trim().length, newStr.trim().length, 1);

    const isShortLine = maxChars < 100;
    if (isShortLine && equalChars / maxChars < FULL_LINE_CHANGE_RATIO) {
      return [{ type: "change", oldText: oldStr, newText: newStr }];
    }

    const segments = [];
    for (const op of ops) {
      const last = segments[segments.length - 1];
      if (op.type === "equal") {
        const oTxt = oldTokens[op.ai];
        const nTxt = newTokens[op.bi];
        if (last && last.type === "equal") {
          last.oldText += oTxt;
          last.newText += nTxt;
        } else {
          segments.push({ type: "equal", oldText: oTxt, newText: nTxt });
        }
      } else if (op.type === "remove") {
        const txt = oldTokens[op.ai];
        if (last && last.type === "change") last.oldText += txt;
        else segments.push({ type: "change", oldText: txt, newText: "" });
      } else {
        const txt = newTokens[op.bi];
        if (last && last.type === "change") last.newText += txt;
        else segments.push({ type: "change", oldText: "", newText: txt });
      }
    }

    const merged = [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const prev = merged[merged.length - 1];
      const next = segments[i + 1];

      if (
        seg.type === "equal" &&
        seg.oldText.trim() === "" &&
        prev &&
        prev.type === "change" &&
        next &&
        next.type === "change"
      ) {
        prev.oldText += seg.oldText + next.oldText;
        prev.newText += seg.newText + next.newText;
        i++;
      } else {
        merged.push({ ...seg });
      }
    }

    return merged;
  }

  function computeInlineDiff(oldStr, newStr, opts) {
    if (
      opts.granularity === "line" ||
      oldStr === newStr ||
      oldStr.length > MAX_INLINE_CHARS ||
      newStr.length > MAX_INLINE_CHARS
    ) {
      return { oldHtml: escapeHtml(oldStr), newHtml: escapeHtml(newStr) };
    }

    const segments = buildContinuousTokenSegments(oldStr, newStr, opts.granularity, opts);
    let oldHtml = "";
    let newHtml = "";

    for (const seg of segments) {
      if (seg.type === "equal") {
        oldHtml += escapeHtml(seg.oldText);
        newHtml += escapeHtml(seg.newText);
      } else {
        if (seg.oldText) oldHtml += `<mark class="tok-rem">${escapeHtml(seg.oldText)}</mark>`;
        if (seg.newText) newHtml += `<mark class="tok-add">${escapeHtml(seg.newText)}</mark>`;
      }
    }

    return { oldHtml, newHtml };
  }

  // --------------------------------------------------
  // Grouping into Hunks / Rows
  // --------------------------------------------------
  function buildSplitRows(ops, opts) {
    const rows = [];
    let i = 0;
    let hunkId = 0;

    while (i < ops.length) {
      if (ops[i].type === "equal") {
        rows.push({ kind: "equal", left: ops[i], right: ops[i] });
        i++;
      } else {
        const removes = [];
        const adds = [];
        while (i < ops.length && ops[i].type !== "equal") {
          if (ops[i].type === "remove") removes.push(ops[i]);
          else adds.push(ops[i]);
          i++;
        }

        const pairCount = Math.max(removes.length, adds.length);
        for (let k = 0; k < pairCount; k++) {
          const left = removes[k] || null;
          const right = adds[k] || null;
          let leftHtml = left ? escapeHtml(left.oldText) : "";
          let rightHtml = right ? escapeHtml(right.newText) : "";

          if (left && right && !left.moved && !right.moved) {
            const inline = computeInlineDiff(left.oldText, right.newText, opts);
            leftHtml = inline.oldHtml;
            rightHtml = inline.newHtml;
          }

          rows.push({
            kind: "change",
            hunkId,
            isHunkStart: k === 0,
            isHunkEnd: k === pairCount - 1,
            left,
            right,
            leftHtml,
            rightHtml,
          });
        }
        hunkId++;
      }
    }

    return { rows, hunkCount: hunkId };
  }

  function buildUnifiedRows(ops, opts) {
    const rows = [];
    let i = 0;
    let hunkId = 0;

    while (i < ops.length) {
      if (ops[i].type === "equal") {
        rows.push({ kind: "equal", op: ops[i], html: escapeHtml(ops[i].newText) });
        i++;
      } else {
        const removes = [];
        const adds = [];
        while (i < ops.length && ops[i].type !== "equal") {
          if (ops[i].type === "remove") removes.push(ops[i]);
          else adds.push(ops[i]);
          i++;
        }

        const inlinePairs = Math.min(removes.length, adds.length);
        const remHtmls = removes.map((r) => escapeHtml(r.oldText));
        const addHtmls = adds.map((a) => escapeHtml(a.newText));

        for (let p = 0; p < inlinePairs; p++) {
          if (!removes[p].moved && !adds[p].moved) {
            const inline = computeInlineDiff(removes[p].oldText, adds[p].newText, opts);
            remHtmls[p] = inline.oldHtml;
            addHtmls[p] = inline.newHtml;
          }
        }

        const pairedRows = [];
        const pairCount = Math.max(removes.length, adds.length);
        if (inlinePairing === "row") {
          for (let p = 0; p < pairCount; p++) {
            if (removes[p]) pairedRows.push({ op: removes[p], html: remHtmls[p] });
            if (adds[p]) pairedRows.push({ op: adds[p], html: addHtmls[p] });
          }
        } else {
          removes.forEach((op, idx) => pairedRows.push({ op, html: remHtmls[idx] }));
          adds.forEach((op, idx) => pairedRows.push({ op, html: addHtmls[idx] }));
        }
        pairedRows.forEach((row, pos) => {
          rows.push({
            kind: "change",
            hunkId,
            isHunkStart: pos === 0,
            isHunkEnd: pos === pairedRows.length - 1,
            op: row.op,
            html: row.html,
          });
        });
        hunkId++;
      }
    }

    return { rows, hunkCount: hunkId };
  }

  function foldRows(rows, enabled) {
    if (!enabled) return rows.map((r) => ({ type: "row", data: r }));

    const isChange = rows.map((r) => r.kind === "change");
    if (!isChange.some(Boolean)) return rows.map((r) => ({ type: "row", data: r }));

    const keep = new Array(rows.length).fill(false);
    for (let i = 0; i < rows.length; i++) {
      if (isChange[i]) {
        const from = Math.max(0, i - CONTEXT_LINES);
        const to = Math.min(rows.length - 1, i + CONTEXT_LINES);
        for (let k = from; k <= to; k++) keep[k] = true;
      }
    }

    const result = [];
    let i = 0;
    while (i < rows.length) {
      if (keep[i]) {
        result.push({ type: "row", data: rows[i] });
        i++;
      } else {
        const start = i;
        while (i < rows.length && !keep[i]) i++;
        const foldKey = `fold-${start}-${i}`;
        if (expandedFolds.has(foldKey) || i - start <= 2) {
          for (let k = start; k < i; k++) result.push({ type: "row", data: rows[k] });
        } else {
          result.push({ type: "fold", key: foldKey, count: i - start });
        }
      }
    }
    return result;
  }

  // --------------------------------------------------
  // Stats Computation
  // --------------------------------------------------
  function computeSummary(ops) {
    let added = 0;
    let removed = 0;
    let moved = 0;
    let equal = 0;

    for (const op of ops) {
      if (op.type === "equal") equal++;
      else if (op.moved) { if (op.type === "add") moved++; }
      else if (op.type === "add") added++;
      else if (op.type === "remove") removed++;
    }

    const total = equal * 2 + added + removed + moved * 2;
    const similarity = total === 0 ? 100 : Math.round(((equal * 2 + moved * 2) / total) * 100);
    return { added, removed, moved, equal, similarity };
  }

  function renderSummary(ops, origEmpty, modEmpty) {
    if (origEmpty && modEmpty) {
      summaryStats.innerHTML = `<span class="badge badge-neutral">Waiting for input</span>`;
      return;
    }

    const s = computeSummary(ops);
    const parts = [];

    if (s.added === 0 && s.removed === 0 && s.moved === 0) {
      parts.push(`<span class="badge badge-add">No differences</span>`);
    } else {
      if (s.removed > 0) parts.push(`<span class="badge badge-rem">−${s.removed}</span>`);
      if (s.added > 0) parts.push(`<span class="badge badge-add">+${s.added}</span>`);
      if (s.moved > 0) parts.push(`<span class="badge badge-move">↕ ${s.moved}</span>`);
    }
    parts.push(`<span class="badge badge-neutral">${s.equal} unchanged</span>`);
    parts.push(`<span class="badge badge-same">${s.similarity}% match</span>`);

    summaryStats.innerHTML = parts.join("");
  }

  // --------------------------------------------------
  // Renderers
  // --------------------------------------------------
  function renderSplitView(ops, opts) {
    const { rows, hunkCount } = buildSplitRows(ops, opts);
    lastHunkCount = hunkCount;
    const folded = foldRows(rows, opts.hideUnchanged);

    const wrapClass = opts.wrapLines ? "" : " no-wrap";
    const leftTitle = originalFilename.hidden ? "Original" : escapeHtml(originalFilename.textContent);
    const rightTitle = modifiedFilename.hidden ? "Modified" : escapeHtml(modifiedFilename.textContent);

    const html = [
      `<table class="diff-table${wrapClass}">`,
      `<colgroup>`,
      `<col style="width:48px" /><col style="width:24px" /><col />`,
      `<col style="width:48px" /><col style="width:24px" /><col />`,
      `</colgroup>`,
      `<thead class="split-head"><tr>`,
      `<th colspan="3">${leftTitle}</th>`,
      `<th colspan="3" class="split-divider">${rightTitle}</th>`,
      `</tr></thead><tbody>`,
    ];

    for (const item of folded) {
      if (item.type === "fold") {
        html.push(
          `<tr class="fold-row"><td colspan="6"><button type="button" class="fold-btn" data-fold="${item.key}">⋯ Show ${item.count} unchanged ${item.count === 1 ? "line" : "lines"}</button></td></tr>`
        );
        continue;
      }

      const r = item.data;
      if (r.kind === "equal") {
        html.push(
          `<tr class="diff-row">`,
          `<td class="ln">${r.left.oldLine}</td><td class="marker">&nbsp;</td><td class="diff-code cell-equal" data-input-side="original" data-input-line="${r.left.oldLine}" data-mapping-kind="${r.left.mappingKind}">${escapeHtml(r.left.oldText) || "&nbsp;"}</td>`,
          `<td class="ln split-divider">${r.right.newLine}</td><td class="marker">&nbsp;</td><td class="diff-code cell-equal" data-input-side="modified" data-input-line="${r.right.newLine}" data-mapping-kind="${r.right.mappingKind}">${escapeHtml(r.right.newText) || "&nbsp;"}</td>`,
          `</tr>`
        );
      } else {
        const rowCls = ["diff-row"];
        if (r.isHunkStart) rowCls.push("hunk-start");
        if (r.isHunkEnd) rowCls.push("hunk-end");
        const hunkAttr = r.isHunkStart ? ` data-hunk="${r.hunkId}"` : ` data-hunk-part="${r.hunkId}"`;

        let leftCells;
        if (!r.left) {
          leftCells = `<td class="ln cell-empty">&nbsp;</td><td class="marker cell-empty">&nbsp;</td><td class="diff-code cell-empty">&nbsp;</td>`;
        } else {
          const moved = !!r.left.moved;
          const cls = moved ? "cell-move" : "cell-rem";
          const mark = moved ? "↕" : "−";
          const tag = moved ? `<span class="move-tag">moved → L${r.left.movedToLine}</span>` : "";
          leftCells = `<td class="ln ${moved ? "ln-move" : "ln-rem"}">${r.left.oldLine}</td><td class="marker ${moved ? "marker-move" : "marker-rem"} ${cls}">${mark}</td><td class="diff-code ${cls}" data-input-side="original" data-input-line="${r.left.oldLine}" data-mapping-kind="${r.left.mappingKind}">${r.leftHtml || "&nbsp;"}${tag}</td>`;
        }

        let rightCells;
        if (!r.right) {
          rightCells = `<td class="ln cell-empty split-divider">&nbsp;</td><td class="marker cell-empty">&nbsp;</td><td class="diff-code cell-empty">&nbsp;</td>`;
        } else {
          const moved = !!r.right.moved;
          const cls = moved ? "cell-move" : "cell-add";
          const mark = moved ? "↕" : "+";
          const tag = moved ? `<span class="move-tag">moved ← L${r.right.movedFromLine}</span>` : "";
          rightCells = `<td class="ln split-divider ${moved ? "ln-move" : "ln-add"}">${r.right.newLine}</td><td class="marker ${moved ? "marker-move" : "marker-add"} ${cls}">${mark}</td><td class="diff-code ${cls}" data-input-side="modified" data-input-line="${r.right.newLine}" data-mapping-kind="${r.right.mappingKind}">${r.rightHtml || "&nbsp;"}${tag}</td>`;
        }

        html.push(`<tr class="${rowCls.join(" ")}"${hunkAttr}>${leftCells}${rightCells}</tr>`);
      }
    }

    html.push(`</tbody></table>`);
    diffOutput.innerHTML = html.join("");
  }

  function renderUnifiedView(ops, opts) {
    const { rows, hunkCount } = buildUnifiedRows(ops, opts);
    lastHunkCount = hunkCount;
    const folded = foldRows(rows, opts.hideUnchanged);
    const wrapClass = opts.wrapLines ? "" : " no-wrap";

    const html = [
      `<table class="diff-table unified-table${wrapClass}">`,
      `<colgroup>`,
      `<col style="width:48px" /><col style="width:48px" /><col style="width:24px" /><col />`,
      `</colgroup><tbody>`,
    ];

    for (const item of folded) {
      if (item.type === "fold") {
        html.push(
          `<tr class="fold-row"><td colspan="4"><button type="button" class="fold-btn" data-fold="${item.key}">⋯ Show ${item.count} unchanged ${item.count === 1 ? "line" : "lines"}</button></td></tr>`
        );
        continue;
      }

      const r = item.data;
      if (r.kind === "equal") {
        html.push(
          `<tr class="diff-row">`,
          `<td class="ln">${r.op.oldLine}</td>`,
          `<td class="ln">${r.op.newLine}</td>`,
          `<td class="marker">&nbsp;</td>`,
          `<td class="diff-code cell-equal">${r.html || "&nbsp;"}</td>`,
          `</tr>`
        );
      } else {
        const op = r.op;
        const isRem = op.type === "remove";
        const moved = !!op.moved;
        const rowCls = ["diff-row", moved ? "hunk-move" : isRem ? "hunk-rem" : "hunk-add"];
        if (r.isHunkStart) rowCls.push("hunk-start");
        if (r.isHunkEnd) rowCls.push("hunk-end");
        const hunkAttr = r.isHunkStart ? ` data-hunk="${r.hunkId}"` : ` data-hunk-part="${r.hunkId}"`;

        const cellCls = moved ? "cell-move" : isRem ? "cell-rem" : "cell-add";
        const lnCls = moved ? "ln-move" : isRem ? "ln-rem" : "ln-add";
        const markCls = moved ? "marker-move" : isRem ? "marker-rem" : "marker-add";
        const mark = moved ? "↕" : isRem ? "−" : "+";
        const tag = moved
          ? `<span class="move-tag">${isRem ? `moved → L${op.movedToLine}` : `moved ← L${op.movedFromLine}`}</span>`
          : "";

        html.push(
          `<tr class="${rowCls.join(" ")}"${hunkAttr}>`,
          `<td class="ln ${isRem ? lnCls : cellCls}">${isRem ? op.oldLine : "&nbsp;"}</td>`,
          `<td class="ln ${!isRem ? lnCls : cellCls}">${!isRem ? op.newLine : "&nbsp;"}</td>`,
          `<td class="marker ${markCls} ${cellCls}">${mark}</td>`,
          `<td class="diff-code ${cellCls}">${r.html || "&nbsp;"}${tag}</td>`,
          `</tr>`
        );
      }
    }

    html.push(`</tbody></table>`);
    diffOutput.innerHTML = html.join("");
  }

  function renderRedlineView(ops, opts) {
    const { rows, hunkCount } = buildSplitRows(ops, opts);
    lastHunkCount = hunkCount;
    const folded = foldRows(rows, opts.hideUnchanged);

    const parts = [`<div class="redline-view">`];

    for (const item of folded) {
      if (item.type === "fold") {
        parts.push(
          `<div class="redline-fold"><button type="button" class="fold-btn" data-fold="${item.key}">⋯ Show ${item.count} unchanged ${item.count === 1 ? "line" : "lines"}</button></div>`
        );
        continue;
      }

      const r = item.data;
      if (r.kind === "equal") {
        const ln = r.right.newLine;
        parts.push(
          `<div class="redline-row">`,
          `<span class="redline-ln">${ln}</span>`,
          `<div class="redline-content">${escapeHtml(r.right.newText) || "&nbsp;"}</div>`,
          `</div>`
        );
      } else {
        const hunkAttr = r.isHunkStart ? ` data-hunk="${r.hunkId}"` : ` data-hunk-part="${r.hunkId}"`;
        if (r.left && r.right) {
          const gran = opts.granularity === "line" ? "word" : opts.granularity;
          const segments = buildContinuousTokenSegments(r.left.oldText, r.right.newText, gran, opts);
          let line = "";
          for (const seg of segments) {
            if (seg.type === "equal") {
              line += escapeHtml(seg.newText);
            } else {
              if (seg.oldText) line += `<span class="redline-del">${escapeHtml(seg.oldText)}</span>`;
              if (seg.newText) line += `<span class="redline-ins">${escapeHtml(seg.newText)}</span>`;
            }
          }
          parts.push(
            `<div class="redline-row rl-mod"${hunkAttr}>`,
            `<span class="redline-ln">${r.right.newLine}</span>`,
            `<div class="redline-content">${line || "&nbsp;"}</div>`,
            `</div>`
          );
        } else if (r.left) {
          parts.push(
            `<div class="redline-row rl-del"${hunkAttr}>`,
            `<span class="redline-ln">−${r.left.oldLine}</span>`,
            `<div class="redline-content"><span class="redline-del">${escapeHtml(r.left.oldText) || "&nbsp;"}</span></div>`,
            `</div>`
          );
        } else if (r.right) {
          parts.push(
            `<div class="redline-row rl-ins"${hunkAttr}>`,
            `<span class="redline-ln">+${r.right.newLine}</span>`,
            `<div class="redline-content"><span class="redline-ins">${escapeHtml(r.right.newText) || "&nbsp;"}</span></div>`,
            `</div>`
          );
        }
      }
    }

    parts.push(`</div>`);
    diffOutput.innerHTML = parts.join("");
  }

  function renderListView(origText, modText, opts) {
    lastHunkCount = 0;

    const toFreqMap = (text) => {
      const map = new Map();
      const lines = splitLines(text);
      for (const raw of lines) {
        const key = normalizeForCompare(raw, opts);
        if (opts.ignoreBlankLines && key.trim() === "") continue;
        if (!map.has(key)) map.set(key, { display: raw, count: 1 });
        else map.get(key).count++;
      }
      return map;
    };

    const aMap = toFreqMap(origText);
    const bMap = toFreqMap(modText);

    const onlyA = [];
    const onlyB = [];
    const inBoth = [];

    for (const [key, info] of aMap.entries()) {
      if (bMap.has(key)) {
        inBoth.push({ display: bMap.get(key).display, count: info.count, otherCount: bMap.get(key).count });
      } else {
        onlyA.push(info);
      }
    }
    for (const [key, info] of bMap.entries()) {
      if (!aMap.has(key)) onlyB.push(info);
    }

    const renderCol = (title, cls, items, showBothCounts = false) => {
      const body =
        items.length === 0
          ? `<div class="list-empty">None</div>`
          : `<ul class="list-items">${items
              .map((item) => {
                let badge = "";
                if (showBothCounts && (item.count > 1 || item.otherCount > 1)) {
                  badge = `<span class="list-count">${item.count} / ${item.otherCount}</span>`;
                } else if (!showBothCounts && item.count > 1) {
                  badge = `<span class="list-count">×${item.count}</span>`;
                }
                return `<li><span>${escapeHtml(item.display) || "<em>(blank)</em>"}</span>${badge}</li>`;
              })
              .join("")}</ul>`;

      return `<div class="list-col"><div class="list-col-head ${cls}"><span>${title}</span><span>${items.length}</span></div>${body}</div>`;
    };

    summaryStats.innerHTML = [
      `<span class="badge badge-rem">${onlyA.length} only in Original</span>`,
      `<span class="badge badge-add">${onlyB.length} only in Modified</span>`,
      `<span class="badge badge-neutral">${inBoth.length} in both</span>`,
    ].join("");

    diffOutput.innerHTML =
      `<div class="list-view">` +
      renderCol("Only in Original", "rem", onlyA) +
      renderCol("Only in Modified", "add", onlyB) +
      renderCol("In Both", "both", inBoth, true) +
      `</div>`;
  }

  // --------------------------------------------------
  // Navigation
  // --------------------------------------------------
  function updateNav() {
    if (lastHunkCount === 0 || currentView === "list") {
      navCounter.textContent = "0 / 0";
      btnPrevDiff.disabled = true;
      btnNextDiff.disabled = true;
      return;
    }

    btnPrevDiff.disabled = false;
    btnNextDiff.disabled = false;
    const displayIdx = activeHunkIndex >= 0 ? activeHunkIndex + 1 : 0;
    navCounter.textContent = `${displayIdx} / ${lastHunkCount}`;
  }

  function jumpToHunk(index) {
    if (lastHunkCount === 0 || currentView === "list") return;
    activeHunkIndex = ((index % lastHunkCount) + lastHunkCount) % lastHunkCount;

    diffOutput.querySelectorAll(".is-active").forEach((n) => n.classList.remove("is-active"));
    const target = diffOutput.querySelector(`[data-hunk="${activeHunkIndex}"]`);
    diffOutput
      .querySelectorAll(`[data-hunk="${activeHunkIndex}"], [data-hunk-part="${activeHunkIndex}"]`)
      .forEach((n) => n.classList.add("is-active"));

    if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
    updateNav();
  }

  // --------------------------------------------------
  // Main Compare Orchestrator
  // --------------------------------------------------
  function runCompare(resetFolds = false) {
    clearInputLineHighlight();
    if (resetFolds) expandedFolds.clear();

    const origText = inputOriginal.value;
    const modText = inputModified.value;
    const opts = buildOptions();

    renderActiveFilterChips(opts);
    diffOutput.classList.toggle("wrap", opts.wrapLines);

    if (origText === "" && modText === "") {
      lastDiffOps = [];
      lastHunkCount = 0;
      activeHunkIndex = -1;
      renderSummary([], true, true);
      diffOutput.innerHTML = `
        <div class="empty-state">
          <p class="empty-title">Paste text into both boxes to compare</p>
          <p class="empty-sub">Click <strong>Sample</strong> for an example, drop files onto either editor, or toggle <strong>RTL</strong> for Hebrew text.</p>
        </div>`;
      updateNav();
      return;
    }

    if (currentView === "list") {
      lastDiffOps = computeLineDiff(origText, modText, opts);
      renderListView(origText, modText, opts);
      updateNav();
      return;
    }

    const ops = computeLineDiff(origText, modText, opts);
    lastDiffOps = ops;
    renderSummary(ops, false, false);

    const hasChanges = ops.some((op) => op.type !== "equal");
    if (!hasChanges) {
      lastHunkCount = 0;
      activeHunkIndex = -1;
      diffOutput.innerHTML = `
        <div class="empty-state identical">
          <p class="empty-title">✓ No differences found</p>
          <p class="empty-sub">The two texts match with the current comparison options.</p>
        </div>`;
      updateNav();
      return;
    }

    if (currentView === "split") renderSplitView(ops, opts);
    else if (currentView === "unified") renderUnifiedView(ops, opts);
    else renderRedlineView(ops, opts);

    if (activeHunkIndex >= lastHunkCount) activeHunkIndex = -1;
    updateNav();
  }

  function scheduleCompare() {
    if (!optLiveCompare.checked) return;
    clearTimeout(compareTimer);
    compareTimer = setTimeout(() => runCompare(false), 120);
  }

  function setView(view, shouldRender = true) {
    clearInputLineHighlight();
    currentView = view;
    viewButtons.forEach((btn) => {
      const isMatch = btn.dataset.view === view;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });
    updateInlinePairingControl();
    navControls.style.visibility = view === "list" ? "hidden" : "visible";
    savePrefs();
    if (shouldRender) runCompare(false);
  }

  function updateInlinePairingControl() {
    btnToggleInlinePairing.hidden = currentView !== "unified";
    inlinePairingLabel.textContent = inlinePairing === "row" ? "Block-paired" : "Row-paired";
    btnToggleInlinePairing.title =
      inlinePairing === "row" ? "Switch inline diff to block-paired display" : "Switch inline diff to row-paired display";
    btnToggleInlinePairing.setAttribute("aria-label", btnToggleInlinePairing.title);
  }

  function setInlinePairing(pairing) {
    inlinePairing = pairing;
    updateInlinePairingControl();
    savePrefs();
    runCompare(false);
  }

  // --------------------------------------------------
  // Unified .diff Generator
  // --------------------------------------------------
  function buildUnifiedPatch() {
    const leftName = originalFilename.hidden ? "original.txt" : originalFilename.textContent;
    const rightName = modifiedFilename.hidden ? "modified.txt" : modifiedFilename.textContent;
    const ops = lastDiffOps;

    if (!ops.some((op) => op.type !== "equal")) {
      return `--- ${leftName}\n+++ ${rightName}\n(No differences)\n`;
    }

    const lines = [`--- ${leftName}`, `+++ ${rightName}`];
    const isChange = ops.map((op) => op.type !== "equal");
    const keep = new Array(ops.length).fill(false);

    for (let i = 0; i < ops.length; i++) {
      if (isChange[i]) {
        for (let k = Math.max(0, i - CONTEXT_LINES); k <= Math.min(ops.length - 1, i + CONTEXT_LINES); k++) {
          keep[k] = true;
        }
      }
    }

    let i = 0;
    while (i < ops.length) {
      if (!keep[i]) { i++; continue; }
      const start = i;
      while (i < ops.length && keep[i]) i++;
      const chunk = ops.slice(start, i);

      let oldStart = 0, newStart = 0, oldCount = 0, newCount = 0;
      for (const op of chunk) {
        if (op.type === "equal") {
          if (!oldStart) oldStart = op.oldLine;
          if (!newStart) newStart = op.newLine;
          oldCount++; newCount++;
        } else if (op.type === "remove") {
          if (!oldStart) oldStart = op.oldLine;
          oldCount++;
        } else {
          if (!newStart) newStart = op.newLine;
          newCount++;
        }
      }

      if (!oldStart) oldStart = 1;
      if (!newStart) newStart = 1;
      lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`);

      for (const op of chunk) {
        if (op.type === "equal") lines.push(` ${op.oldText}`);
        else if (op.type === "remove") lines.push(`-${op.oldText}`);
        else lines.push(`+${op.newText}`);
      }
    }

    return lines.join("\n") + "\n";
  }

  // --------------------------------------------------
  // File Loading & Drag-and-Drop
  // --------------------------------------------------
  function loadFile(file, textarea, gutter, statsEl, filenameBadge) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      saveUndoSnapshot();
      textarea.value = typeof reader.result === "string" ? reader.result : "";
      filenameBadge.textContent = file.name;
      filenameBadge.hidden = false;
      updateEditorMeta(textarea, gutter, statsEl);
      updateSpecialBreaksUI();
      runCompare(true);
      showToast(`Loaded ${file.name}`);
    };
    reader.onerror = () => showToast(`Failed to read ${file.name}`);
    reader.readAsText(file);
  }

  function setupDropZone(card, textarea, gutter, statsEl, filenameBadge) {
    let dragCounter = 0;
    card.addEventListener("dragenter", (e) => {
      e.preventDefault();
      dragCounter++;
      card.classList.add("drag-over");
    });
    card.addEventListener("dragover", (e) => e.preventDefault());
    card.addEventListener("dragleave", () => {
      dragCounter--;
      if (dragCounter <= 0) { dragCounter = 0; card.classList.remove("drag-over"); }
    });
    card.addEventListener("drop", (e) => {
      e.preventDefault();
      dragCounter = 0;
      card.classList.remove("drag-over");
      const file = e.dataTransfer?.files?.[0];
      if (file) loadFile(file, textarea, gutter, statsEl, filenameBadge);
    });
  }

  // --------------------------------------------------
  // Format JSON & Copy Helpers
  // --------------------------------------------------
  function formatJsonIn(textarea, gutter, statsEl, label) {
    const raw = textarea.value.trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      saveUndoSnapshot();
      textarea.value = JSON.stringify(parsed, null, 2);
      updateEditorMeta(textarea, gutter, statsEl);
      runCompare(true);
      showToast(`Formatted ${label} JSON`);
    } catch {
      showToast(`${label} text is not valid JSON`);
    }
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
      showToast(successMsg);
    }
  }

  // --------------------------------------------------
  // Sample Loading + Confirmation Modal
  // --------------------------------------------------
  function applySample() {
    saveUndoSnapshot();

    if (isRtl) {
      inputOriginal.value = [
        "בדיקת אוטומציה ראשונית למערכת ההזמנות",
        "שלב 1: התחברות לחשבון משתמש רגיל",
        "שלב 2: הוספת מוצר אחד לעגלת הקניות",
        "שלב 3: מעבר לעמוד התשלום ובדיקת המחיר",
        "תוצאה צפויה: ההודעה נשלחת בהצלחה",
        "סטטוס: ממתין לאישור צוות QA",
      ].join("\n");

      inputModified.value = [
        "בדיקת אוטומציה מעודכנת למערכת ההזמנות החדשה",
        "שלב 1: התחברות לחשבון משתמש רגיל",
        "שלב 2: הוספת שני מוצרים והפעלת קוד קופון",
        "שלב 3: מעבר לעמוד התשלום ובדיקת המחיר הסופי",
        "שלב 4: שמירת קבלה במערכת הדוחות",
        "תוצאה צפויה: ההודעה נשלחת בהצלחה",
        "סטטוס: אושר על ידי צוות האוטומציה",
      ].join("\n");
    } else {
      inputOriginal.value = [
        "// Test Automation Runner Config",
        "const config = {",
        '  baseUrl: "https://staging.example.com",',
        "  timeoutMs: 5000,",
        "  retries: 1,",
        "  headless: true,",
        '  browser: "chromium",',
        '  logLevel: "info",',
        "};",
        "",
        "function runSuite(tests) {",
        "  console.log('Starting test suite: ' + tests.length);",
        "  for (const test of tests) {",
        "    executeTest(test, config);",
        "  }",
        '  console.log("Suite completed.");',
        "}",
      ].join("\n");

      inputModified.value = [
        "// Test Automation Runner Config (v2)",
        "const config = {",
        '  baseUrl: "https://app.example.com",',
        "  timeoutMs: 10000,",
        "  retries: 2,",
        "  headless: true,",
        '  browser: "chromium",',
        "  parallelWorkers: 4,",
        '  logLevel: "debug",',
        "};",
        "",
        "async function runSuite(tests) {",
        '  console.log(`Starting test suite: ${tests.length}`);',
        "  const results = await Promise.all(",
        "    tests.map((test) => executeTest(test, config))",
        "  );",
        '  console.log("Suite completed.");',
        "  return results;",
        "}",
      ].join("\n");
    }

    originalFilename.hidden = true;
    modifiedFilename.hidden = true;
    updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    updateEditorMeta(inputModified, gutterModified, statsModified);
    updateSpecialBreaksUI();
    activeHunkIndex = -1;
    runCompare(true);
    showToast("Sample loaded", undoStack.length > 0);
  }

  function openConfirmModal() {
    confirmModal.hidden = false;
    btnConfirmCancel.focus();
  }

  function closeConfirmModal() {
    confirmModal.hidden = true;
  }

  function handleSampleClick() {
    const hasText = inputOriginal.value.trim() !== "" || inputModified.value.trim() !== "";
    if (hasText) {
      openConfirmModal();
    } else {
      applySample();
    }
  }

  btnConfirmCancel.addEventListener("click", closeConfirmModal);
  btnConfirmProceed.addEventListener("click", () => {
    closeConfirmModal();
    applySample();
  });
  confirmModal.addEventListener("click", (e) => {
    if (e.target === confirmModal) closeConfirmModal();
  });

  // --------------------------------------------------
  // Options Popover Toggle
  // --------------------------------------------------
  function setOptionsOpen(open) {
    optionsPanel.hidden = !open;
    btnOptions.setAttribute("aria-expanded", String(open));
  }

  btnOptions.addEventListener("click", (e) => {
    e.stopPropagation();
    setOptionsOpen(optionsPanel.hidden);
  });

  document.addEventListener("click", (e) => {
    if (!optionsPanel.hidden && !optionsWrap.contains(e.target)) setOptionsOpen(false);
  });

  // --------------------------------------------------
  // Event Wiring
  // --------------------------------------------------
  function syncEditorScroll(source, sourceGutter, target, targetGutter) {
    sourceGutter.scrollTop = source.scrollTop;
    if (!optSyncScroll.checked || isSyncingScroll) return;
    isSyncingScroll = true;
    target.scrollTop = source.scrollTop;
    target.scrollLeft = source.scrollLeft;
    targetGutter.scrollTop = source.scrollTop;
    requestAnimationFrame(() => { isSyncingScroll = false; });
  }

  inputOriginal.addEventListener("input", () => {
    beginTypingHistory(typingBaseline);
    updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    updateSpecialBreaksUI();
    scheduleCompare();
  });

  inputModified.addEventListener("input", () => {
    beginTypingHistory(typingBaseline);
    updateEditorMeta(inputModified, gutterModified, statsModified);
    updateSpecialBreaksUI();
    scheduleCompare();
  });

  inputOriginal.addEventListener("scroll", () =>
    syncEditorScroll(inputOriginal, gutterOriginal, inputModified, gutterModified)
  );
  inputModified.addEventListener("scroll", () =>
    syncEditorScroll(inputModified, gutterModified, inputOriginal, gutterOriginal)
  );

  [inputOriginal, inputModified].forEach((textarea) => {
    textarea.addEventListener("click", (e) => {
      if (!e.ctrlKey || currentView !== "split" || !optHighlightMatchingInputLine.checked) return;

      const side = textarea === inputOriginal ? "original" : "modified";
      const beforeCaret = textarea.value.slice(0, textarea.selectionStart);
      const lineNo = beforeCaret.split("\n").length;
      const cell = revealDiffInputLine(side, lineNo);
      if (!cell) {
        showToast("No matching comparison line");
        return;
      }
      highlightDiffInputLine(cell);
    });
  });

  [inputOriginal, inputModified].forEach((ta) => {
    ta.addEventListener("beforeinput", () => {
      if (!typingSessionActive) typingBaseline = getEditorSnapshot();
    });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        if (!typingSessionActive) typingBaseline = getEditorSnapshot();
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        ta.setRangeText("  ", start, end, "end");
        ta.dispatchEvent(new Event("input"));
      }
    });
  });

  diffOutput.addEventListener("click", (e) => {
    const inputLineCell = e.target.closest("[data-input-side][data-input-line]");
    if (inputLineCell && currentView === "split" && optHighlightMatchingInputLine.checked && e.ctrlKey) {
      const side = inputLineCell.dataset.inputSide;
      const lineNo = Number(inputLineCell.dataset.inputLine);
      const sourceTextarea = side === "original" ? inputOriginal : inputModified;
      const sourceLines = normalizeLineEndings(sourceTextarea.value).split("\n");
      const lineText = sourceLines[lineNo - 1];
      const originalLines = normalizeLineEndings(inputOriginal.value).split("\n");
      const modifiedLines = normalizeLineEndings(inputModified.value).split("\n");
      const originalCount = originalLines.filter((line) => line === lineText).length;
      const modifiedCount = modifiedLines.filter((line) => line === lineText).length;
      const hasDuplicateMatch = originalCount > 1 || modifiedCount > 1;

      let targetTextarea = sourceTextarea;
      let targetLineNo = lineNo;
      if (hasDuplicateMatch) {
        targetTextarea = inputOriginal;
        targetLineNo = originalLines.findIndex((line) => line === lineText) + 1;
      }

      const activeLine =
        activeInputLineHighlight &&
        activeInputLineHighlight.textarea === targetTextarea &&
        activeInputLineHighlight.lineNo === targetLineNo;

      if (activeLine) {
        clearInputLineHighlight();
        return;
      }

      if (targetLineNo < 1 || lineText === undefined) {
        showToast("No matching input line");
        return;
      }

      selectInputLine(targetTextarea, targetLineNo);
      return;
    }

    const foldBtn = e.target.closest(".fold-btn[data-fold]");
    if (!foldBtn) return;
    expandedFolds.add(foldBtn.dataset.fold);
    runCompare(false);
  });

  el("fileOriginal").addEventListener("change", (e) => {
    loadFile(e.target.files[0], inputOriginal, gutterOriginal, statsOriginal, originalFilename);
    e.target.value = "";
  });
  el("fileModified").addEventListener("change", (e) => {
    loadFile(e.target.files[0], inputModified, gutterModified, statsModified, modifiedFilename);
    e.target.value = "";
  });

  setupDropZone(
    document.querySelector('.editor-card[data-side="original"]'),
    inputOriginal, gutterOriginal, statsOriginal, originalFilename
  );
  setupDropZone(
    document.querySelector('.editor-card[data-side="modified"]'),
    inputModified, gutterModified, statsModified, modifiedFilename
  );

  el("btnFormatOriginal").addEventListener("click", () =>
    formatJsonIn(inputOriginal, gutterOriginal, statsOriginal, "Original")
  );
  el("btnFormatModified").addEventListener("click", () =>
    formatJsonIn(inputModified, gutterModified, statsModified, "Modified")
  );
  el("btnCopyOriginal").addEventListener("click", () =>
    copyText(inputOriginal.value, "Original text copied")
  );
  el("btnCopyModified").addEventListener("click", () =>
    copyText(inputModified.value, "Modified text copied")
  );
  btnFixBreaksOriginal.addEventListener("click", () => applyConvertSpecialBreaks("original"));
  btnFixBreaksModified.addEventListener("click", () => applyConvertSpecialBreaks("modified"));
  btnFixAllBreaks.addEventListener("click", () => applyConvertSpecialBreaks("both"));
  chipConvertBreaks.addEventListener("click", () => applyConvertSpecialBreaks("both"));
  btnDismissBreaks.addEventListener("click", () => {
    breaksBannerDismissed = true;
    specialBreaksBanner.hidden = true;
  });

  el("btnClearOriginal").addEventListener("click", () => {
    saveUndoSnapshot();
    inputOriginal.value = "";
    originalFilename.hidden = true;
    updateEditorMeta(inputOriginal, gutterOriginal, statsOriginal);
    updateSpecialBreaksUI();
    runCompare(true);
    showToast("Original cleared", undoStack.length > 0);
  });
  el("btnClearModified").addEventListener("click", () => {
    saveUndoSnapshot();
    inputModified.value = "";
    modifiedFilename.hidden = true;
    updateEditorMeta(inputModified, gutterModified, statsModified);
    updateSpecialBreaksUI();
    runCompare(true);
    showToast("Modified cleared", undoStack.length > 0);
  });

  btnCompare.addEventListener("click", () => {
    runCompare(false);
    resultsSection.focus({ preventScroll: true });
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  btnSample.addEventListener("click", handleSampleClick);
  btnUndo.addEventListener("click", restoreUndoSnapshot);
  btnRedo.addEventListener("click", restoreRedoSnapshot);
  toastUndo.addEventListener("click", () => {
    restoreUndoSnapshot();
    clearTimeout(toastTimer);
  });

  btnRtl.addEventListener("click", () => {
    applyRtl(!isRtl);
    refreshAllGutters();
    savePrefs();
    showToast(isRtl ? "RTL enabled (Hebrew / Arabic)" : "LTR enabled");
  });

  fontSelect.addEventListener("change", () => {
    applyFont(fontSelect.value);
    refreshAllGutters();
    savePrefs();
  });

  btnSwap.addEventListener("click", () => {
    saveUndoSnapshot();
    const tmpText = inputOriginal.value;
    inputOriginal.value = inputModified.value;
    inputModified.value = tmpText;

    const tmpName = originalFilename.textContent;
    const tmpHidden = originalFilename.hidden;
    originalFilename.textContent = modifiedFilename.textContent;
    originalFilename.hidden = modifiedFilename.hidden;
    modifiedFilename.textContent = tmpName;
    modifiedFilename.hidden = tmpHidden;

    refreshAllGutters();
    updateSpecialBreaksUI();
    runCompare(true);
    showToast("Swapped Original and Modified");
  });

  btnClear.addEventListener("click", () => {
    const hadText = inputOriginal.value !== "" || inputModified.value !== "";
    if (hadText) saveUndoSnapshot();
    inputOriginal.value = "";
    inputModified.value = "";
    originalFilename.hidden = true;
    modifiedFilename.hidden = true;
    refreshAllGutters();
    updateSpecialBreaksUI();
    runCompare(true);
    if (hadText) showToast("Cleared both editors", true);
  });

  btnRemoveEmptyLines.addEventListener("click", () => {
    const removeEmptyLines = (text) =>
      normalizeLineEndings(text)
        .split("\n")
        .filter((line) => line.trim() !== "")
        .join("\n");
    const original = removeEmptyLines(inputOriginal.value);
    const modified = removeEmptyLines(inputModified.value);
    if (original === inputOriginal.value && modified === inputModified.value) {
      showToast("No empty lines found");
      return;
    }

    saveUndoSnapshot();
    inputOriginal.value = original;
    inputModified.value = modified;
    refreshAllGutters();
    updateSpecialBreaksUI();
    runCompare(true);
    showToast("Empty lines removed", true);
  });

  btnTheme.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
    savePrefs();
  });

  btnToggleEditors.addEventListener("click", () => {
    const collapsed = editorsSection.classList.toggle("collapsed");
    toggleEditorsLabel.textContent = collapsed ? "Show inputs" : "Hide inputs";
    toggleEditorsIcon.innerHTML = collapsed
      ? `<polyline points="6 9 12 15 18 9"></polyline>`
      : `<polyline points="18 15 12 9 6 15"></polyline>`;
    if (!collapsed) requestAnimationFrame(refreshAllGutters);
  });

  // Quick option chips toggle their paired checkboxes
  const bindChip = (chip, checkbox) => {
    chip.addEventListener("click", () => {
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event("change"));
    });
  };
  bindChip(chipHideUnchanged, optHideUnchanged);
  bindChip(chipIgnoreBlankLines, optIgnoreBlankLines);
  bindChip(chipIgnoreWhitespace, optIgnoreWhitespace);
  bindChip(chipIgnoreCase, optIgnoreCase);
  bindChip(chipWrapEditors, optWrapEditors);
  bindChip(chipWrapLines, optWrapLines);

  btnCopyDiff.addEventListener("click", () => {
    copyText(buildUnifiedPatch(), "Unified .diff copied");
    setOptionsOpen(false);
  });

  btnDownloadDiff.addEventListener("click", () => {
    const patch = buildUnifiedPatch();
    const blob = new Blob([patch], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "comparison.diff";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setOptionsOpen(false);
    showToast("Downloaded comparison.diff");
  });

  btnPrint.addEventListener("click", () => {
    setOptionsOpen(false);
    window.print();
  });

  btnPrevDiff.addEventListener("click", () =>
    jumpToHunk(activeHunkIndex <= 0 ? lastHunkCount - 1 : activeHunkIndex - 1)
  );
  btnNextDiff.addEventListener("click", () => jumpToHunk(activeHunkIndex + 1));

  viewButtons.forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  btnToggleInlinePairing.addEventListener("click", () =>
    setInlinePairing(inlinePairing === "row" ? "block" : "row")
  );

  [
    optGranularity,
    optIgnoreWhitespace,
    optIgnoreCase,
    optIgnoreBlankLines,
    optIgnoreQuotesDashes,
    optDetectMoved,
    optHideUnchanged,
    optWrapEditors,
    optWrapLines,
    optHighlightMatchingInputLine,
    optLiveCompare,
    optSyncScroll,
  ].forEach((control) => {
    control.addEventListener("change", () => {
      syncQuickChips();
      savePrefs();
      if (control.type === "checkbox" && control.checked && optionHints[control.id]) {
        showToast(optionHints[control.id]);
      }
      if (control === optHighlightMatchingInputLine && !control.checked) {
        clearInputLineHighlight();
      }
      if (control === optWrapEditors) {
        applyWrapEditors(optWrapEditors.checked);
        return;
      }
      if (control === optHideUnchanged) expandedFolds.clear();
      if (control === optSyncScroll || control === optLiveCompare) return;
      runCompare(false);
    });
  });

  optGranularity.addEventListener("change", () => {
    showToast("Inline differences are highlighted using the selected granularity.");
  });

  optIgnoreRegex.addEventListener("input", () => {
    clearTimeout(compareTimer);
    compareTimer = setTimeout(() => runCompare(false), 180);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      clearInputLineHighlight();
      if (!confirmModal.hidden) closeConfirmModal();
      else if (!optionsPanel.hidden) setOptionsOpen(false);
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      btnCompare.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.shiftKey) {
      e.preventDefault();
      restoreRedoSnapshot();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      restoreUndoSnapshot();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      restoreRedoSnapshot();
    } else if (e.altKey && e.key === "ArrowDown") {
      e.preventDefault();
      jumpToHunk(activeHunkIndex + 1);
    } else if (e.altKey && e.key === "ArrowUp") {
      e.preventDefault();
      jumpToHunk(activeHunkIndex <= 0 ? lastHunkCount - 1 : activeHunkIndex - 1);
    }
  });

  // Re-sync wrapped line-number gutters when editors resize
  if (typeof ResizeObserver !== "undefined") {
    let resizeRaf = null;
    const ro = new ResizeObserver(() => {
      if (!optWrapEditors.checked) return;
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(refreshAllGutters);
    });
    ro.observe(inputOriginal);
    ro.observe(inputModified);

    const editorHeights = new Map([
      [editorBodyOriginal, editorBodyOriginal.getBoundingClientRect().height],
      [editorBodyModified, editorBodyModified.getBoundingClientRect().height],
    ]);
    let syncingEditorHeights = false;
    const editorResizeObserver = new ResizeObserver((entries) => {
      if (syncingEditorHeights) {
        entries.forEach((entry) => editorHeights.set(entry.target, entry.contentRect.height));
        return;
      }

      const changedEntry = entries.find((entry) => {
        const previousHeight = editorHeights.get(entry.target);
        return previousHeight !== undefined &&
          Math.abs(entry.contentRect.height - previousHeight) > 1;
      });

      if (!changedEntry) {
        entries.forEach((entry) => editorHeights.set(entry.target, entry.contentRect.height));
        return;
      }

      const targetHeight = changedEntry.contentRect.height;
      syncingEditorHeights = true;
      editorBodyOriginal.style.height = `${targetHeight}px`;
      editorBodyModified.style.height = `${targetHeight}px`;
      editorHeights.set(editorBodyOriginal, targetHeight);
      editorHeights.set(editorBodyModified, targetHeight);
      requestAnimationFrame(() => {
        syncingEditorHeights = false;
      });
    });
    editorResizeObserver.observe(editorBodyOriginal);
    editorResizeObserver.observe(editorBodyModified);
  }

  // --------------------------------------------------
  // Initialize
  // --------------------------------------------------
  loadPrefs();
  refreshAllGutters();
  updateSpecialBreaksUI();
  updateHistoryButtons();
  runCompare(true);
})();
