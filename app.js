const STORAGE_KEY = "morningnote.notes.v1";
const PROPS_STORAGE_KEY = "morningnote.props.v1";
const BRAND_COPY_HIDDEN_KEY = "morningnote.brand-copy-hidden.v1";
const SCENE_MODE_STORAGE_KEY = "morningnote.scene-mode.v1";
const WORKSPACE_BACKUP_FORMAT = "morningnote-workspace";
const WORKSPACE_BACKUP_VERSION = 1;
const MAX_WORKSPACE_BACKUP_BYTES = 10 * 1024 * 1024;
const FOCUS_TIMER_STORAGE_KEY = "morningnote.focus-timer.v1";
const CALENDAR_EVENTS_STORAGE_KEY = "morningnote.calendar-events.v1";
const MAX_PHOTO_DATA_URL_LENGTH = 500_000;
const FOCUS_TIMER_DURATION_MS = 25 * 60 * 1000;
const EDGE_PADDING = 8;
const TITLE_BUBBLE_VISIBLE_DURATION = 3 * 60 * 1000;
const TITLE_BUBBLE_HIDDEN_DURATION = 30 * 1000;
const NOTE_STYLES = [
  { id: "paper-note", name: "กระดาษจดบันทึก", color: "#ffe4c2", propId: "paper-note" },
  { id: "heart", name: "โน้ตหัวใจ", color: "#ffd0dd", propId: "sticky-heart" },
  { id: "smile", name: "โน้ตหน้ายิ้ม", color: "#ffe58f", propId: "sticky-smile" },
];

function getNoteDimensions(style) {
  const prop = PROP_CATALOG.find((item) => item.id === style.propId);
  if (!prop) throw new Error(`Unknown note prop: ${style.propId}`);
  const scale = prop.scale ?? PROP_BASE_SCALE;
  return { width: Math.round(prop.w * scale), height: Math.round(prop.h * scale) };
}

const NOTE_WIDTH = Math.max(...NOTE_STYLES.map((style) => getNoteDimensions(style).width));
const NOTE_HEIGHT = Math.max(...NOTE_STYLES.map((style) => getNoteDimensions(style).height));

const board = document.querySelector("#wall-surface");
const scene = document.querySelector("#board");
const notesContainer = document.querySelector("#notes");
const propsLayer = document.querySelector("#props");
const statusMessage = document.querySelector("#status-message");
const emptyState = document.querySelector("#empty-state");
const workspaceMenuDialog = document.querySelector("#workspace-menu-dialog");
const openWorkspaceMenuButton = document.querySelector("#open-workspace-menu");
const brandCopy = document.querySelector("#brand-copy");
const showBrandCopyToggle = document.querySelector("#show-brand-copy");
const workspaceMenuStatus = document.querySelector("#workspace-menu-status");
const restoreBackupInput = document.querySelector("#workspace-backup-file");
const restoreConfirmation = document.querySelector("#restore-confirmation");
const restoreConfirmationMessage = document.querySelector("#restore-confirmation-message");
const clearConfirmation = document.querySelector("#clear-confirmation");
const captureWorkspaceButton = document.querySelector("#capture-workspace");
const noteDialog = document.querySelector("#note-dialog");
const focusTimerDialog = document.querySelector("#focus-timer-dialog");
const focusTimerDisplay = document.querySelector("#focus-timer-display");
const focusTimerMessage = document.querySelector("#focus-timer-message");
const focusTimerToggle = document.querySelector("#toggle-focus-timer");
const focusTimerReset = document.querySelector("#reset-focus-timer");
const videoDialog = document.querySelector("#video-dialog");
const videoForm = document.querySelector("#video-form");
const videoUrlInput = document.querySelector("#video-url");
const videoPlayerHint = document.querySelector("#video-player-hint");
const calendarDialog = document.querySelector("#calendar-dialog");
const calendarMonthLabel = document.querySelector("#calendar-month-label");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarSelectedLabel = document.querySelector("#calendar-selected-label");
const calendarEventForm = document.querySelector("#calendar-event-form");
const calendarEventInput = document.querySelector("#calendar-event-input");
const calendarDeleteEventButton = document.querySelector("#calendar-delete-event");
const photoFrameDialog = document.querySelector("#photo-frame-dialog");
const photoFramePreview = document.querySelector("#photo-frame-preview");
const photoFrameFileInput = document.querySelector("#photo-frame-file");
const photoFramePixelateToggle = document.querySelector("#photo-frame-pixelate");
const photoFrameCaptionInput = document.querySelector("#photo-frame-caption");
const photoFrameHint = document.querySelector("#photo-frame-hint");
const installPwaButton = document.querySelector("#install-pwa-button");
const noteSearchButton = document.querySelector("#search-notes");
const noteSearchDialog = document.querySelector("#note-search-dialog");
const noteSearchInput = document.querySelector("#note-search-input");
const noteSearchHint = document.querySelector("#note-search-hint");
const noteSearchResults = document.querySelector("#note-search-results");
const noteEditorTitle = document.querySelector("#note-editor-title");
const noteEditorText = document.querySelector("#note-editor-text");
const noteEditorPaper = document.querySelector(".note-editor-paper");
const noteStyleOptions = document.querySelector("#note-style-options");
const randomNoteStyleButton = document.querySelector("#random-note-style");

let notes = loadNotes();
let topZIndex = notes.reduce((highest, note) => Math.max(highest, note.zIndex), 0);
let statusTimer;
let statusTarget = null;
let activeNoteId = null;
let activeVideoPropId = null;
let activePhotoPropId = null;
let isCreatingNote = false;
let draftStyleId = null;
let editorReturnFocus = null;
let videoReturnFocus = null;
let calendarReturnFocus = null;
let photoFrameReturnFocus = null;
let focusTimerReturnFocus = null;
let focusTimerExpiredOnLoad = false;
let focusTimer;
let calendarEvents = loadCalendarEvents();
let calendarViewYear = new Date().getFullYear();
let calendarViewMonth = new Date().getMonth();
let calendarSelectedDateKey = getDateKey(new Date());
let draftPhotoDataUrl = "";
let draftPhotoSourceImage = null;
let deferredInstallPrompt = null;
let workspaceMenuReturnFocus = null;
let pendingWorkspaceBackup = null;

function isValidPhotoDataUrl(value) {
  return (
    typeof value === "string" &&
    value.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value)
  );
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadCalendarEvents() {
  try {
    const raw = localStorage.getItem(CALENDAR_EVENTS_STORAGE_KEY);
    if (raw === null) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === "string" && value.trim()) {
        clean[key] = value.trim().slice(0, 80);
      }
    }
    return clean;
  } catch (error) {
    console.error("Could not load calendar events.", error);
    return {};
  }
}

function saveCalendarEvents() {
  try {
    localStorage.setItem(CALENDAR_EVENTS_STORAGE_KEY, JSON.stringify(calendarEvents));
    dispatchCalendarEventsUpdated();
    return true;
  } catch (error) {
    console.error("Could not save calendar events.", error);
    showStatus("บันทึกนัดหมายปฏิทินไม่สำเร็จ");
    return false;
  }
}

function dispatchCalendarEventsUpdated() {
  const todayKey = getDateKey(new Date());
  const todayText = calendarEvents[todayKey] ?? "";
  document.dispatchEvent(
    new CustomEvent("morningnote:calendar-events-updated", {
      detail: {
        hasTodayEvent: Boolean(todayText),
        todayText,
      },
    }),
  );
}

function getYouTubeVideoId(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;

  const host = url.hostname.toLowerCase();
  const youtubeHosts = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
  ]);
  let videoId = null;

  if (host === "youtu.be" || host === "www.youtu.be") {
    videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (youtubeHosts.has(host)) {
    if (url.pathname === "/watch") {
      videoId = url.searchParams.get("v");
    } else {
      videoId = url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/)?.[1] ?? null;
    }
  }

  return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
}

function openVideoPlayer(event) {
  const { propId, videoUrl } = event.detail ?? {};
  if (typeof propId !== "string") return;

  activeVideoPropId = propId;
  videoReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  videoUrlInput.value = typeof videoUrl === "string" ? videoUrl : "";
  videoPlayerHint.textContent = videoUrlInput.value
    ? "ลิงก์ที่บันทึกไว้พร้อมเล่นแล้ว"
    : "รองรับลิงก์ YouTube, youtu.be และ Shorts";
  videoDialog.showModal();
  videoUrlInput.focus();
}

function closeVideoPlayer() {
  activeVideoPropId = null;
  const returnTarget = videoReturnFocus;
  videoReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
}

function updateEmptyState() {
  emptyState.hidden = notes.length > 0 || propsLayer.childElementCount > 0;
}

new MutationObserver(updateEmptyState).observe(propsLayer, { childList: true });

function getDefaultStyleId(id) {
  let hash = 0;
  for (const character of id) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return NOTE_STYLES[hash % NOTE_STYLES.length].id;
}

function getNoteStyle(styleId) {
  return NOTE_STYLES.find((style) => style.id === styleId) ?? NOTE_STYLES[0];
}

function isValidNote(note) {
  return (
    note !== null &&
    typeof note === "object" &&
    typeof note.id === "string" &&
    typeof note.content === "string" &&
    Number.isFinite(note.x) &&
    Number.isFinite(note.y) &&
    Number.isFinite(note.zIndex)
  );
}

function loadNotes() {
  try {
    const savedNotes = localStorage.getItem(STORAGE_KEY);
    if (savedNotes === null) return [];

    const parsedNotes = JSON.parse(savedNotes);
    if (!Array.isArray(parsedNotes)) throw new Error("Saved notes have an invalid format.");
    // Keep valid notes if one damaged entry was written by an older build or an interrupted save.
    return parsedNotes.filter(isValidNote).map((note) => ({
      ...note,
      title: typeof note.title === "string" ? note.title : "",
      styleId: NOTE_STYLES.some((style) => style.id === note.styleId)
        ? note.styleId
        : getDefaultStyleId(note.id),
      x: Math.max(EDGE_PADDING, note.x),
      y: Math.max(EDGE_PADDING, note.y),
      zIndex: Math.max(1, Math.floor(note.zIndex)),
    }));
  } catch (error) {
    console.error("Could not load saved notes.", error);
    return [];
  }
}

function saveNotes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch (error) {
    console.error("Could not save notes.", error);
    showStatus("บันทึกโน้ตไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
    return false;
  }
}

function showStatus(message, undoAction = null) {
  window.clearTimeout(statusTimer);
  if (statusTarget) {
    statusTarget.textContent = "";
    statusTarget.classList.remove("is-visible", "has-undo");
  }

  const catBubble = document.querySelector(
    '.prop[data-type="lucky-cat"] .prop-notification-bubble',
  );
  statusTarget = catBubble ?? statusMessage;
  statusTarget.textContent = message;
  if (statusTarget !== statusMessage) statusTarget.classList.add("is-visible");

  if (undoAction) {
    statusTarget.classList.add("has-undo");
    const undoButton = document.createElement("button");
    undoButton.type = "button";
    undoButton.className = "status-undo-button";
    undoButton.textContent = "เอากลับมา";
    undoButton.setAttribute("aria-label", "เลิกทำรายการล่าสุด");
    undoButton.addEventListener("click", () => {
      window.clearTimeout(statusTimer);
      statusTarget.textContent = "";
      statusTarget.classList.remove("is-visible", "has-undo");
      statusTarget = null;
      statusTimer = null;
      undoAction();
    });
    statusTarget.append(" ", undoButton);
  }

  const target = statusTarget;
  const timer = window.setTimeout(() => {
    if (statusTimer !== timer) return;
    target.textContent = "";
    target.classList.remove("is-visible", "has-undo");
    if (statusTarget === target) statusTarget = null;
  }, undoAction ? 7000 : 3500);
  statusTimer = timer;
}

function setWorkspaceMenuStatus(message) {
  workspaceMenuStatus.textContent = message;
}

function applyBrandCopyVisibility(visible) {
  brandCopy.hidden = !visible;
  showBrandCopyToggle.checked = visible;
}

function initializeBrandCopyVisibility() {
  try {
    applyBrandCopyVisibility(localStorage.getItem(BRAND_COPY_HIDDEN_KEY) !== "true");
  } catch (error) {
    console.error("Could not load brand display preference.", error);
    applyBrandCopyVisibility(true);
  }
}

function applySceneMode(mode) {
  document.body.dataset.scene = mode;
  document.querySelectorAll("[data-scene-option]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.sceneOption === mode));
  });
}

function initializeSceneMode() {
  try {
    const savedMode = localStorage.getItem(SCENE_MODE_STORAGE_KEY);
    applySceneMode(["sunset", "night", "rainy", "zombie"].includes(savedMode) ? savedMode : "sunset");
  } catch (error) {
    console.error("Could not load scene mode preference.", error);
    applySceneMode("sunset");
  }
}

function setSceneMode(mode) {
  if (mode !== "sunset" && mode !== "night" && mode !== "rainy" && mode !== "zombie") return;
  applySceneMode(mode);

  try {
    localStorage.setItem(SCENE_MODE_STORAGE_KEY, mode);
    setWorkspaceMenuStatus(
      mode === "night"
        ? "เปลี่ยนเป็นบรรยากาศกลางคืนแล้ว"
        : mode === "rainy"
          ? "เปลี่ยนเป็นบรรยากาศฝนตกแล้ว"
          : mode === "zombie"
            ? "เปลี่ยนเป็นบรรยากาศคืนซอมบี้แล้ว"
            : "เปลี่ยนเป็นบรรยากาศช่วงเย็นแล้ว",
    );
  } catch (error) {
    console.error("Could not save scene mode preference.", error);
    setWorkspaceMenuStatus("เปลี่ยนบรรยากาศแล้ว แต่บันทึกการตั้งค่าไม่สำเร็จ");
  }
}

function getCurrentProps() {
  const detail = { props: null };
  document.dispatchEvent(new CustomEvent("morningnote:read-props", { detail }));
  if (!Array.isArray(detail.props)) throw new Error("อ่านพร็อพบนโต๊ะไม่สำเร็จ");
  return detail.props;
}

function normalizeWorkspaceBackup(data) {
  if (
    data === null ||
    typeof data !== "object" ||
    data.format !== WORKSPACE_BACKUP_FORMAT ||
    data.version !== WORKSPACE_BACKUP_VERSION
  ) {
    throw new Error("ไฟล์นี้ไม่ใช่ข้อมูลสำรอง Morningnote ที่รองรับ");
  }
  if (!Array.isArray(data.notes) || !Array.isArray(data.props)) {
    throw new Error("ข้อมูลในไฟล์สำรองไม่ครบ");
  }

  const noteIds = new Set();
  const normalizedNotes = data.notes.map((note, index) => {
    if (!isValidNote(note) || note.id.trim() === "" || noteIds.has(note.id)) {
      throw new Error(`ข้อมูลโน้ตลำดับที่ ${index + 1} ไม่ถูกต้อง`);
    }
    noteIds.add(note.id);
    return {
      id: note.id,
      title: typeof note.title === "string" ? note.title : "",
      content: note.content,
      styleId: NOTE_STYLES.some((style) => style.id === note.styleId)
        ? note.styleId
        : getDefaultStyleId(note.id),
      x: Math.max(EDGE_PADDING, note.x),
      y: Math.max(EDGE_PADDING, note.y),
      zIndex: Math.max(1, Math.floor(note.zIndex)),
    };
  });

  const propIds = new Set();
  const normalizedProps = data.props.map((prop, index) => {
    if (
      prop === null ||
      typeof prop !== "object" ||
      typeof prop.id !== "string" ||
      prop.id.trim() === "" ||
      propIds.has(prop.id) ||
      !PROP_CATALOG.some((definition) => definition.id === prop.type) ||
      ![prop.x, prop.y, prop.s, prop.z].every(Number.isFinite) ||
      prop.s <= 0
    ) {
      throw new Error(`ข้อมูลพร็อพลำดับที่ ${index + 1} ไม่ถูกต้อง`);
    }
    propIds.add(prop.id);

    const videoId =
      prop.type === "monitor"
        ? (/^[\w-]{11}$/.test(prop.videoId ?? "")
            ? prop.videoId
            : getYouTubeVideoId(typeof prop.videoUrl === "string" ? prop.videoUrl : "") ?? "")
        : "";
    const isPhotoFrame = prop.type === "photo-frame";
    const photoDataUrl = isPhotoFrame && isValidPhotoDataUrl(prop.photoDataUrl) ? prop.photoDataUrl : "";
    return {
      id: prop.id,
      type: prop.type,
      x: prop.x,
      y: prop.y,
      s: Math.min(1.6, Math.max(0.12, prop.s)),
      z: Math.max(1, Math.floor(prop.z)),
      flip: prop.flip === true,
      videoUrl: videoId ? `https://www.youtube.com/watch?v=${videoId}` : "",
      videoId,
      photoDataUrl,
      photoPixelate: isPhotoFrame ? prop.photoPixelate !== false : true,
      photoCaption:
        isPhotoFrame && typeof prop.photoCaption === "string" ? prop.photoCaption.slice(0, 40) : "",
    };
  });

  let normalizedEvents = null;
  if (data.calendarEvents && typeof data.calendarEvents === "object" && !Array.isArray(data.calendarEvents)) {
    normalizedEvents = {};
    for (const [key, value] of Object.entries(data.calendarEvents)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && typeof value === "string" && value.trim()) {
        normalizedEvents[key] = value.trim().slice(0, 80);
      }
    }
  }

  return { notes: normalizedNotes, props: normalizedProps, calendarEvents: normalizedEvents };
}

function restoreStorageValue(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Could not restore ${key} after a failed workspace update.`, error);
    return false;
  }
}

function replaceWorkspaceData(nextNotes, nextProps) {
  let previousNotesValue;
  let previousPropsValue;
  try {
    previousNotesValue = localStorage.getItem(STORAGE_KEY);
    previousPropsValue = localStorage.getItem(PROPS_STORAGE_KEY);
  } catch (error) {
    console.error("Could not read the current workspace before replacing it.", error);
    setWorkspaceMenuStatus("อ่านข้อมูลเดิมไม่สำเร็จ จึงยังไม่ได้เปลี่ยนโต๊ะ");
    return false;
  }

  let previousProps;
  try {
    previousProps = getCurrentProps();
  } catch (error) {
    console.error("Could not read the current props before replacing the workspace.", error);
    setWorkspaceMenuStatus("อ่านพร็อพเดิมไม่สำเร็จ จึงยังไม่ได้เปลี่ยนโต๊ะ");
    return false;
  }
  const previousNotes = notes;
  const previousTopZIndex = topZIndex;

  const rollback = (error) => {
    console.error("Could not replace workspace data.", error);
    const notesRestored = restoreStorageValue(STORAGE_KEY, previousNotesValue);
    const propsRestored = restoreStorageValue(PROPS_STORAGE_KEY, previousPropsValue);
    notes = previousNotes;
    topZIndex = previousTopZIndex;
    renderNotes();
    normalizeNotePositions(false);
    const restoredPropState = { props: previousProps, success: false };
    document.dispatchEvent(
      new CustomEvent("morningnote:replace-props", { detail: restoredPropState }),
    );
    setWorkspaceMenuStatus(
      notesRestored && propsRestored && restoredPropState.success
        ? "เปลี่ยนข้อมูลไม่สำเร็จ ข้อมูลเดิมยังอยู่ครบ"
        : "เกิดข้อผิดพลาดและกู้คืนข้อมูลเดิมได้ไม่ครบ กรุณาดาวน์โหลดข้อมูลสำรองก่อนทำรายการอื่น",
    );
    return false;
  };

  try {
    notes = nextNotes;
    topZIndex = notes.reduce((highest, note) => Math.max(highest, note.zIndex), 0);
    renderNotes();
    normalizeNotePositions(false);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    localStorage.setItem(PROPS_STORAGE_KEY, JSON.stringify(nextProps));
  } catch (error) {
    return rollback(error);
  }

  const replacement = { props: nextProps, success: false };
  document.dispatchEvent(new CustomEvent("morningnote:replace-props", { detail: replacement }));
  if (!replacement.success) return rollback(new Error("Could not update the displayed props."));
  return true;
}

function downloadWorkspaceBackup() {
  try {
    const backup = {
      format: WORKSPACE_BACKUP_FORMAT,
      version: WORKSPACE_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      notes,
      props: getCurrentProps(),
      calendarEvents,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `morningnote-backup-${backup.exportedAt.slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setWorkspaceMenuStatus("ดาวน์โหลดข้อมูลสำรองแล้ว");
  } catch (error) {
    console.error("Could not create workspace backup.", error);
    setWorkspaceMenuStatus("สร้างข้อมูลสำรองไม่สำเร็จ กรุณาลองอีกครั้ง");
  }
}

function openWorkspaceMenu() {
  workspaceMenuReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  workspaceMenuDialog.showModal();
  openWorkspaceMenuButton.setAttribute("aria-expanded", "true");
  document.querySelector("#close-workspace-menu").focus();
}

function closeWorkspaceMenu() {
  workspaceMenuDialog.close();
}

function resetWorkspaceMenuConfirmations() {
  restoreConfirmation.hidden = true;
  clearConfirmation.hidden = true;
  restoreBackupInput.value = "";
  pendingWorkspaceBackup = null;
}

function closeWorkspaceMenuForAction() {
  workspaceMenuReturnFocus = null;
  closeWorkspaceMenu();
}

async function readWorkspaceBackupFile() {
  const file = restoreBackupInput.files?.[0];
  if (!file) return;
  restoreBackupInput.value = "";

  if (file.size > MAX_WORKSPACE_BACKUP_BYTES) {
    setWorkspaceMenuStatus("ไฟล์ใหญ่เกินไป (จำกัด 10 MB)");
    return;
  }

  try {
    pendingWorkspaceBackup = normalizeWorkspaceBackup(JSON.parse(await file.text()));
    const appointmentCount = Object.keys(pendingWorkspaceBackup.calendarEvents ?? {}).length;
    restoreConfirmationMessage.textContent =
      `ไฟล์ ${file.name} มี ${pendingWorkspaceBackup.notes.length} โน้ต, ${pendingWorkspaceBackup.props.length} พร็อพ และนัดหมาย ${appointmentCount} วัน การกู้คืนจะแทนที่ข้อมูลเหล่านี้ในโต๊ะปัจจุบัน`;
    restoreConfirmation.hidden = false;
    clearConfirmation.hidden = true;
    setWorkspaceMenuStatus("ตรวจสอบไฟล์สำรองแล้ว");
    document.querySelector("#confirm-workspace-restore").focus();
  } catch (error) {
    pendingWorkspaceBackup = null;
    setWorkspaceMenuStatus(
      error instanceof SyntaxError
        ? "อ่านไฟล์ JSON ไม่สำเร็จ"
        : error instanceof Error
          ? error.message
          : "อ่านไฟล์สำรองไม่สำเร็จ",
    );
  }
}

function idleFocusTimer() {
  return { status: "idle", remainingMs: FOCUS_TIMER_DURATION_MS, endsAt: 0 };
}

function loadFocusTimer() {
  try {
    const raw = localStorage.getItem(FOCUS_TIMER_STORAGE_KEY);
    if (raw === null) return idleFocusTimer();

    const saved = JSON.parse(raw);
    if (
      saved?.status === "running" &&
      Number.isFinite(saved.endsAt) &&
      saved.endsAt > 0
    ) {
      const remainingMs = Math.max(0, saved.endsAt - Date.now());
      if (remainingMs === 0) {
        focusTimerExpiredOnLoad = true;
        return { status: "completed", remainingMs: 0, endsAt: 0 };
      }
      return { status: "running", remainingMs, endsAt: saved.endsAt };
    }

    if (
      saved?.status === "paused" &&
      Number.isFinite(saved.remainingMs) &&
      saved.remainingMs > 0 &&
      saved.remainingMs <= FOCUS_TIMER_DURATION_MS
    ) {
      return { status: "paused", remainingMs: saved.remainingMs, endsAt: 0 };
    }

    if (saved?.status === "completed") {
      return { status: "completed", remainingMs: 0, endsAt: 0 };
    }

    if (saved?.status === "idle") return idleFocusTimer();
    throw new Error("Saved focus timer has an invalid format.");
  } catch (error) {
    console.error("Could not load focus timer.", error);
    return idleFocusTimer();
  }
}

function persistFocusTimer() {
  try {
    localStorage.setItem(FOCUS_TIMER_STORAGE_KEY, JSON.stringify(focusTimer));
    return true;
  } catch (error) {
    console.error("Could not save focus timer.", error);
    showStatus("บันทึกสถานะตัวจับเวลาไม่สำเร็จ");
    return false;
  }
}

function focusTimerRemainingMs() {
  return focusTimer.status === "running"
    ? Math.max(0, focusTimer.endsAt - Date.now())
    : focusTimer.remainingMs;
}

function formatFocusTimer(ms) {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function renderFocusTimer() {
  const remainingMs = focusTimerRemainingMs();
  const display = formatFocusTimer(remainingMs);
  focusTimerDisplay.textContent = display;
  focusTimerToggle.textContent =
    focusTimer.status === "running"
      ? "พักชั่วคราว"
      : focusTimer.status === "paused"
        ? "เริ่มต่อ"
        : focusTimer.status === "completed"
          ? "เริ่มใหม่"
          : "เริ่มโฟกัส";
  focusTimerReset.disabled = focusTimer.status === "idle";
  focusTimerMessage.textContent =
    focusTimer.status === "running"
      ? "กำลังโฟกัส ทำทีละอย่างนะ"
      : focusTimer.status === "paused"
        ? "พักตัวจับเวลาไว้ชั่วคราว"
        : focusTimer.status === "completed"
          ? "ครบเวลาแล้ว พักสายตาสักครู่"
          : "ตั้งใจทำงาน 25 นาที แล้วพักสายตาสักหน่อย";

  document.dispatchEvent(
    new CustomEvent("morningnote:focus-timer-display", {
      detail: {
        display: focusTimer.status === "idle" ? null : display,
      },
    }),
  );
}

function openFocusTimer(event) {
  const { propId } = event.detail ?? {};
  if (typeof propId !== "string") return;

  focusTimerReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  renderFocusTimer();
  focusTimerDialog.showModal();
  focusTimerToggle.focus();
}

function closeFocusTimer() {
  const returnTarget = focusTimerReturnFocus;
  focusTimerReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
}

function toggleFocusTimer() {
  if (focusTimer.status === "running") {
    const remainingMs = focusTimerRemainingMs();
    if (remainingMs === 0) {
      completeFocusTimer();
      return;
    }
    focusTimer.status = "paused";
    focusTimer.remainingMs = remainingMs;
    focusTimer.endsAt = 0;
  } else {
    const remainingMs =
      focusTimer.status === "paused" ? focusTimer.remainingMs : FOCUS_TIMER_DURATION_MS;
    focusTimer.status = "running";
    focusTimer.remainingMs = remainingMs;
    focusTimer.endsAt = Date.now() + remainingMs;
  }

  persistFocusTimer();
  renderFocusTimer();
}

function completeFocusTimer() {
  focusTimer.status = "completed";
  focusTimer.remainingMs = 0;
  focusTimer.endsAt = 0;
  if (persistFocusTimer()) showStatus("โฟกัสครบแล้ว พักสายตาสักครู่นะ");
  renderFocusTimer();
}

function resetFocusTimer() {
  focusTimer = idleFocusTimer();
  persistFocusTimer();
  renderFocusTimer();
}

function updateFocusTimer() {
  if (focusTimer.status === "running" && focusTimerRemainingMs() === 0) {
    completeFocusTimer();
    return;
  }
  renderFocusTimer();
}

focusTimer = loadFocusTimer();

function getNotePosition(index) {
  const { width, height } = getBoardSize();
  const maxX = Math.max(EDGE_PADDING, width - NOTE_WIDTH - EDGE_PADDING);
  const maxY = Math.max(EDGE_PADDING, height - NOTE_HEIGHT - EDGE_PADDING);
  const offset = (index % 8) * 24;

  return {
    x: Math.min(40 + offset, maxX),
    y: Math.min(62 + offset, maxY),
  };
}

function getBoardSize() {
  return { width: board.clientWidth, height: board.clientHeight };
}

function clampNote(note, element) {
  const { width, height } = getBoardSize();
  note.x = Math.min(Math.max(EDGE_PADDING, width - element.offsetWidth - EDGE_PADDING), Math.max(EDGE_PADDING, note.x));
  note.y = Math.min(Math.max(EDGE_PADDING, height - element.offsetHeight - EDGE_PADDING), Math.max(EDGE_PADDING, note.y));
}

function renderNotes() {
  notesContainer.replaceChildren(...notes.map(createNoteElement));
  updateEmptyState();
}

function getNoteTitle(note) {
  const title = note.title.trim();
  if (title) return title;
  const firstLine = note.content.trim().split(/\r?\n/, 1)[0].trim();
  return firstLine || "ไม่มีหัวข้อ";
}

function renderNoteSearchResults() {
  const query = noteSearchInput.value.trim().toLocaleLowerCase();
  noteSearchResults.replaceChildren();

  if (!query) {
    noteSearchHint.textContent = notes.length
      ? "พิมพ์คำค้นเพื่อค้นจากหัวข้อหรือรายละเอียด"
      : "ยังไม่มีโน้ตให้ค้นหา";
    return;
  }

  const matches = notes.filter((note) =>
    `${note.title}\n${note.content}`.toLocaleLowerCase().includes(query),
  );
  noteSearchHint.textContent = matches.length
    ? `พบ ${matches.length} รายการ`
    : "ไม่พบโน้ตที่ตรงกับคำค้น";

  noteSearchResults.replaceChildren(
    ...matches.map((note) => {
      const item = document.createElement("div");
      item.className = "note-search-result";
      item.setAttribute("role", "listitem");

      const button = document.createElement("button");
      button.type = "button";
      button.className = "note-search-result-button";
      button.dataset.noteId = note.id;

      const title = document.createElement("strong");
      title.textContent = getNoteTitle(note);
      const excerpt = document.createElement("span");
      const content = note.content.trim().replace(/\s+/g, " ");
      const contentMatch = content.toLocaleLowerCase().indexOf(query);
      const excerptStart = contentMatch > 40 ? contentMatch - 40 : 0;
      const excerptEnd = Math.min(content.length, excerptStart + 110);
      excerpt.textContent = content
        ? `${excerptStart > 0 ? "…" : ""}${content.slice(excerptStart, excerptEnd)}${excerptEnd < content.length ? "…" : ""}`
        : "เปิดโน้ตนี้เพื่อดูรายละเอียด";

      button.append(title, excerpt);
      item.append(button);
      return item;
    }),
  );
}

function openNoteSearch() {
  noteSearchInput.value = "";
  renderNoteSearchResults();
  noteSearchDialog.showModal();
  noteSearchInput.focus();
}

function focusSearchResult(note) {
  const element = notesContainer.querySelector(`[data-note-id="${CSS.escape(note.id)}"]`);
  if (!element) return;

  note.zIndex = ++topZIndex;
  element.style.zIndex = String(note.zIndex);
  saveNotes();
  element.classList.remove("is-search-highlighted");
  void element.offsetWidth;
  element.classList.add("is-search-highlighted");
  window.setTimeout(() => element.classList.remove("is-search-highlighted"), 1_800);
  element.querySelector(".note-open-button")?.focus({ preventScroll: true });
}

function createNoteElement(note) {
  const style = getNoteStyle(note.styleId);
  const dimensions = getNoteDimensions(style);
  const element = document.createElement("article");
  element.className = `note note--${style.id}`;
  element.dataset.noteId = note.id;
  element.style.left = `${note.x}px`;
  element.style.top = `${note.y}px`;
  element.style.width = `${dimensions.width}px`;
  element.style.height = `${dimensions.height}px`;
  element.style.zIndex = String(note.zIndex);

  const titleBubble = document.createElement("span");
  titleBubble.className = "note-title-bubble";
  titleBubble.textContent = getNoteTitle(note);
  titleBubble.setAttribute("aria-hidden", "true");
  element.addEventListener("pointerenter", () => element.classList.add("is-title-hovered"));
  element.addEventListener("pointerleave", () => element.classList.remove("is-title-hovered"));
  element.addEventListener("focusin", () => element.classList.add("is-title-focused"));
  element.addEventListener("focusout", () => element.classList.remove("is-title-focused"));

  const grip = document.createElement("div");
  grip.className = "note-grip";
  grip.setAttribute("aria-label", "ลากเพื่อย้ายโน้ต");
  grip.title = "ลากจากหมุดเพื่อย้ายโน้ต";

  const openButton = document.createElement("button");
  openButton.className = "note-open-button";
  openButton.type = "button";
  openButton.setAttribute("aria-label", `เปิดโน้ต: ${getNoteTitle(note)}`);
  openButton.addEventListener("click", () => openNoteEditor(note.id));

  const paper = new Image();
  paper.className = "note-prop-image";
  paper.src = `${PROP_ASSET_PATH}/${style.propId}.png`;
  paper.alt = "";
  paper.draggable = false;
  openButton.append(paper);

  grip.addEventListener("pointerdown", (event) => startDragging(event, note, element, grip));
  element.append(titleBubble, grip, openButton);
  return element;
}

function startDragging(event, note, element, grip) {
  if (event.button !== 0 || event.target.closest("button")) return;

  event.preventDefault();
  const boardRect = board.getBoundingClientRect();
  const pointerOffsetX = event.clientX - boardRect.left - note.x;
  const pointerOffsetY = event.clientY - boardRect.top - note.y;
  element.classList.add("is-dragging");
  board.classList.add("is-note-dragging");

  note.zIndex = ++topZIndex;
  element.style.zIndex = String(note.zIndex);
  grip.setPointerCapture(event.pointerId);

  function moveNote(moveEvent) {
    if (moveEvent.pointerId !== event.pointerId) return;
    note.x = moveEvent.clientX - boardRect.left - pointerOffsetX;
    note.y = moveEvent.clientY - boardRect.top - pointerOffsetY;
    element.style.left = `${note.x}px`;
    element.style.top = `${note.y}px`;

    scene.classList.toggle("is-delete-target", isUnderDesk(moveEvent.clientX, moveEvent.clientY));
  }

  function finishDragging(upEvent) {
    if (upEvent.pointerId !== event.pointerId) return;
    window.removeEventListener("pointermove", moveNote);
    window.removeEventListener("pointerup", finishDragging);
    window.removeEventListener("pointercancel", finishDragging);
    element.classList.remove("is-dragging");
    board.classList.remove("is-note-dragging");
    scene.classList.remove("is-delete-target");

    if (upEvent.type !== "pointercancel" && isUnderDesk(upEvent.clientX, upEvent.clientY)) {
      deleteNote(note.id);
      return;
    }

    clampNote(note, element);
    element.style.left = `${note.x}px`;
    element.style.top = `${note.y}px`;
    saveNotes();
  }

  window.addEventListener("pointermove", moveNote);
  window.addEventListener("pointerup", finishDragging);
  window.addEventListener("pointercancel", finishDragging);
}

function isUnderDesk(clientX, clientY) {
  const sceneRect = scene.getBoundingClientRect();
  const zoneHeight = Math.max(40, Math.round(sceneRect.height * 0.06));
  return (
    clientX >= sceneRect.left &&
    clientX <= sceneRect.right &&
    clientY >= sceneRect.bottom - zoneHeight &&
    clientY <= sceneRect.bottom
  );
}

function deleteNote(noteId) {
  const deletedNote = notes.find((note) => note.id === noteId);
  if (!deletedNote) return;

  notes = notes.filter((note) => note.id !== noteId);
  renderNotes();
  normalizeNotePositions(false);
  if (saveNotes()) {
    const snapshot = { ...deletedNote };
    showStatus("จบไปแล้วอีก 1 งาน เก่งมาก", () => restoreNote(snapshot));
  }
}

function restoreNote(note) {
  if (notes.some((item) => item.id === note.id)) return;
  notes.push({ ...note, zIndex: ++topZIndex });
  renderNotes();
  if (normalizeNotePositions()) showStatus("กู้คืนโน้ตแล้ว");
}

function normalizeNotePositions(persist = true) {
  notes.forEach((note) => {
    const element = notesContainer.querySelector(`[data-note-id="${CSS.escape(note.id)}"]`);
    if (element) {
      clampNote(note, element);
      element.style.left = `${note.x}px`;
      element.style.top = `${note.y}px`;
    }
  });
  return persist ? saveNotes() : true;
}

function updateNoteStyle(styleId) {
  draftStyleId = styleId;
  const style = getNoteStyle(styleId);
  noteEditorPaper.style.setProperty("--note-color", style.color);
  noteStyleOptions.querySelectorAll(".note-style-option").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.styleId === styleId));
  });
}

function renderNoteStyleOptions() {
  noteStyleOptions.replaceChildren(
    ...NOTE_STYLES.map((style) => {
      const button = document.createElement("button");
      button.className = "note-style-option";
      button.type = "button";
      button.dataset.styleId = style.id;
      button.style.setProperty("--note-color", style.color);
      button.title = style.name;
      button.setAttribute("aria-label", `ใช้${style.name}`);
      const preview = new Image();
      preview.src = `${PROP_ASSET_PATH}/${style.propId}.png`;
      preview.alt = "";
      preview.draggable = false;
      button.append(preview);
      button.addEventListener("click", () => updateNoteStyle(style.id));
      return button;
    }),
  );
}

function openNoteEditor(noteId, creating = false) {
  const note = notes.find((item) => item.id === noteId);
  if (!note) return;

  activeNoteId = noteId;
  isCreatingNote = creating;
  draftStyleId = note.styleId;
  noteEditorTitle.value = note.title;
  noteEditorText.value = note.content;
  renderNoteStyleOptions();
  updateNoteStyle(draftStyleId);
  noteDialog.showModal();
  (creating ? noteEditorTitle : noteEditorText).focus();
}

function closeNoteEditor(saved) {
  if (activeNoteId === null) return;

  const noteId = activeNoteId;
  const editedNote = notes.find((note) => note.id === activeNoteId);
  const wasCreating = isCreatingNote;
  if (saved && editedNote) {
    editedNote.title = noteEditorTitle.value.trim();
    editedNote.content = noteEditorText.value;
    editedNote.styleId = draftStyleId;
  } else if (wasCreating) {
    notes = notes.filter((note) => note.id !== activeNoteId);
  }

  activeNoteId = null;
  isCreatingNote = false;
  noteDialog.close();
  renderNotes();
  normalizeNotePositions();

  if (saved && editedNote) {
    notesContainer
      .querySelector(`[data-note-id="${CSS.escape(editedNote.id)}"] .note-open-button`)
      ?.focus({ preventScroll: true });
  } else {
    const returnTarget = editorReturnFocus?.isConnected
      ? editorReturnFocus
      : notesContainer.querySelector(`[data-note-id="${CSS.escape(noteId)}"] .note-open-button`);
    returnTarget?.focus({ preventScroll: true });
  }
  editorReturnFocus = null;
}

function createNote(event) {
  editorReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const position = getNotePosition(notes.length);
  const sourceStyle = NOTE_STYLES.find((style) => style.propId === event.detail?.propId);
  const note = {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    styleId: sourceStyle?.id ?? NOTE_STYLES[Math.floor(Math.random() * NOTE_STYLES.length)].id,
    ...position,
    zIndex: ++topZIndex,
  };

  notes.push(note);
  openNoteEditor(note.id, true);
}

initializeBrandCopyVisibility();
initializeSceneMode();
openWorkspaceMenuButton.addEventListener("click", openWorkspaceMenu);
document.querySelector("#close-workspace-menu").addEventListener("click", closeWorkspaceMenu);
document.querySelectorAll("[data-scene-option]").forEach((button) => {
  button.addEventListener("click", () => setSceneMode(button.dataset.sceneOption));
});
workspaceMenuDialog.addEventListener("close", () => {
  openWorkspaceMenuButton.setAttribute("aria-expanded", "false");
  resetWorkspaceMenuConfirmations();
  setWorkspaceMenuStatus("");
  const returnTarget = workspaceMenuReturnFocus;
  workspaceMenuReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
});
workspaceMenuDialog.addEventListener("click", (event) => {
  if (event.target === workspaceMenuDialog) closeWorkspaceMenu();
});
showBrandCopyToggle.addEventListener("change", () => {
  const visible = showBrandCopyToggle.checked;
  applyBrandCopyVisibility(visible);
  try {
    if (visible) localStorage.removeItem(BRAND_COPY_HIDDEN_KEY);
    else localStorage.setItem(BRAND_COPY_HIDDEN_KEY, "true");
    setWorkspaceMenuStatus("");
  } catch (error) {
    console.error("Could not save brand display preference.", error);
    setWorkspaceMenuStatus("บันทึกการตั้งค่าการแสดงชื่อไม่สำเร็จ");
  }
});
document.querySelector("#download-workspace-backup").addEventListener("click", downloadWorkspaceBackup);
document.querySelector("#choose-workspace-backup").addEventListener("click", () => {
  clearConfirmation.hidden = true;
  restoreBackupInput.click();
});
restoreBackupInput.addEventListener("change", readWorkspaceBackupFile);
document.querySelector("#confirm-workspace-restore").addEventListener("click", () => {
  if (!pendingWorkspaceBackup) return;
  if (!replaceWorkspaceData(pendingWorkspaceBackup.notes, pendingWorkspaceBackup.props)) return;
  if (pendingWorkspaceBackup.calendarEvents) {
    calendarEvents = pendingWorkspaceBackup.calendarEvents;
    saveCalendarEvents();
  }
  resetWorkspaceMenuConfirmations();
  setWorkspaceMenuStatus("กู้คืนโต๊ะทำงานแล้ว");
});
document.querySelector("#cancel-workspace-restore").addEventListener("click", () => {
  restoreConfirmation.hidden = true;
  pendingWorkspaceBackup = null;
  setWorkspaceMenuStatus("");
  document.querySelector("#choose-workspace-backup").focus();
});
document.querySelector("#clear-workspace").addEventListener("click", () => {
  pendingWorkspaceBackup = null;
  restoreConfirmation.hidden = true;
  clearConfirmation.hidden = false;
  setWorkspaceMenuStatus("");
  document.querySelector("#confirm-clear-workspace").focus();
});
document.querySelector("#confirm-clear-workspace").addEventListener("click", () => {
  if (!replaceWorkspaceData([], [])) return;
  clearConfirmation.hidden = true;
  setWorkspaceMenuStatus("ล้างโน้ตและพร็อพบนโต๊ะแล้ว");
});
document.querySelector("#cancel-clear-workspace").addEventListener("click", () => {
  clearConfirmation.hidden = true;
  setWorkspaceMenuStatus("");
  document.querySelector("#clear-workspace").focus();
});
noteSearchButton.addEventListener("click", closeWorkspaceMenuForAction);
captureWorkspaceButton.addEventListener("click", closeWorkspaceMenuForAction);

const THAI_MONTHS_FULL = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

function formatThaiDateLabel(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return `วันสำคัญ ${day} ${THAI_MONTHS_FULL[month - 1]} ${year + 543}`;
}

function renderCalendarDialog() {
  calendarMonthLabel.textContent = `${THAI_MONTHS_FULL[calendarViewMonth]} ${calendarViewYear + 543}`;
  const firstDayOfMonth = new Date(calendarViewYear, calendarViewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const gridStart = new Date(calendarViewYear, calendarViewMonth, 1 - startWeekday);
  const todayKey = getDateKey(new Date());

  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i,
    );
    const key = getDateKey(cellDate);
    const isOutside = cellDate.getMonth() !== calendarViewMonth;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    if (isOutside) button.classList.add("is-outside");
    if (key === todayKey) button.classList.add("is-today");
    if (key === calendarSelectedDateKey) button.classList.add("is-selected");
    if (calendarEvents[key]) button.classList.add("has-event");
    button.dataset.dateKey = key;
    button.textContent = String(cellDate.getDate());
    button.setAttribute(
      "aria-label",
      `${cellDate.getDate()} ${THAI_MONTHS_FULL[cellDate.getMonth()]} ${cellDate.getFullYear() + 543}${calendarEvents[key] ? ` — ${calendarEvents[key]}` : ""}`,
    );
    button.setAttribute("aria-pressed", String(key === calendarSelectedDateKey));
    cells.push(button);
  }
  calendarGrid.replaceChildren(...cells);

  calendarSelectedLabel.textContent = formatThaiDateLabel(calendarSelectedDateKey);
  const currentEvent = calendarEvents[calendarSelectedDateKey] ?? "";
  calendarEventInput.value = currentEvent;
  calendarDeleteEventButton.hidden = !currentEvent;
}

function openCalendarDialog(event) {
  const { propId } = event.detail ?? {};
  if (typeof propId !== "string") return;

  const now = new Date();
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedDateKey = getDateKey(now);
  calendarReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  renderCalendarDialog();
  calendarDialog.showModal();
  calendarEventInput.focus();
}

function closeCalendarDialog() {
  const returnTarget = calendarReturnFocus;
  calendarReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
}

function renderPhotoFrameDataUrl(image, pixelate) {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (!sourceWidth || !sourceHeight) return "";

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return "";

  const maxSide = pixelate ? 48 : 320;
  const scale = Math.min(1, maxSide / Math.max(sourceWidth, sourceHeight));
  canvas.width = Math.max(12, Math.round(sourceWidth * scale));
  canvas.height = Math.max(12, Math.round(sourceHeight * scale));
  context.imageSmoothingEnabled = !pixelate;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  if (pixelate) return canvas.toDataURL("image/png");
  return canvas.toDataURL("image/jpeg", 0.84);
}

function updatePhotoFramePreview() {
  const pixelate = photoFramePixelateToggle.checked;
  photoFramePreview.classList.toggle("is-smooth", !pixelate);
  if (draftPhotoSourceImage) {
    draftPhotoDataUrl = renderPhotoFrameDataUrl(draftPhotoSourceImage, pixelate);
  }
  if (draftPhotoDataUrl) {
    photoFramePreview.src = draftPhotoDataUrl;
    photoFrameHint.textContent = pixelate
      ? "โหมด Pixel Art พร้อมวางในกรอบรูป"
      : "โหมดภาพคมชัด พร้อมวางในกรอบรูป";
  } else {
    photoFramePreview.src = `${PROP_ASSET_PATH}/photo-frame.png`;
    photoFrameHint.textContent = "กำลังใช้ภาพเริ่มต้น (พระอาทิตย์ตก) — เลือกรูปจากเครื่องเพื่อเปลี่ยนได้";
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
    img.src = src;
  });
}

async function openPhotoFrameDialog(event) {
  const { propId, photoDataUrl, photoPixelate, photoCaption } = event.detail ?? {};
  if (typeof propId !== "string") return;

  activePhotoPropId = propId;
  photoFrameReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  draftPhotoDataUrl = isValidPhotoDataUrl(photoDataUrl) ? photoDataUrl : "";
  draftPhotoSourceImage = null;
  photoFramePixelateToggle.checked = photoPixelate !== false;
  photoFrameCaptionInput.value = typeof photoCaption === "string" ? photoCaption : "";
  photoFrameFileInput.value = "";
  updatePhotoFramePreview();

  if (draftPhotoDataUrl) {
    try {
      draftPhotoSourceImage = await loadImageElement(draftPhotoDataUrl);
    } catch {
      draftPhotoSourceImage = null;
    }
  }

  photoFrameDialog.showModal();
  document.querySelector("#choose-photo-frame-file").focus();
}

function closePhotoFrameDialog() {
  activePhotoPropId = null;
  draftPhotoSourceImage = null;
  const returnTarget = photoFrameReturnFocus;
  photoFrameReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus({ preventScroll: true });
}

document.addEventListener("morningnote:create-note", createNote);
document.addEventListener("morningnote:open-player", openVideoPlayer);
document.addEventListener("morningnote:open-focus-timer", openFocusTimer);
document.addEventListener("morningnote:open-calendar", openCalendarDialog);
document.addEventListener("morningnote:open-photo-frame", openPhotoFrameDialog);
document.addEventListener("morningnote:request-calendar-events", dispatchCalendarEventsUpdated);
focusTimerToggle.addEventListener("click", toggleFocusTimer);
focusTimerReset.addEventListener("click", resetFocusTimer);
focusTimerDialog.addEventListener("close", closeFocusTimer);
focusTimerDialog.addEventListener("click", (event) => {
  if (event.target === focusTimerDialog) focusTimerDialog.close();
});
document.querySelector("#close-focus-timer").addEventListener("click", () => {
  focusTimerDialog.close();
});
document.addEventListener("DOMContentLoaded", () => {
  renderFocusTimer();
  if (focusTimerExpiredOnLoad && persistFocusTimer()) {
    showStatus("โฟกัสครบแล้ว พักสายตาสักครู่นะ");
  }
});
window.setInterval(updateFocusTimer, 1000);
videoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const videoId = getYouTubeVideoId(videoUrlInput.value);
  if (!videoId) {
    videoPlayerHint.textContent = "ลิงก์ไม่ถูกต้อง กรุณาวางลิงก์ YouTube หรือ Shorts";
    videoUrlInput.focus();
    return;
  }

  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
  document.dispatchEvent(
    new CustomEvent("morningnote:update-prop-video", {
      detail: { propId: activeVideoPropId, videoUrl, videoId },
    }),
  );
  videoDialog.close();
});
document.querySelector("#close-video").addEventListener("click", () => videoDialog.close());
videoDialog.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  event.preventDefault();
  videoDialog.close();
});
videoDialog.addEventListener("close", closeVideoPlayer);
videoDialog.addEventListener("click", (event) => {
  if (event.target === videoDialog) videoDialog.close();
});
document.querySelector("#save-note").addEventListener("click", () => closeNoteEditor(true));
document.querySelector("#close-note").addEventListener("click", () => closeNoteEditor(true));
document.querySelector("#cancel-note").addEventListener("click", () => closeNoteEditor(false));
randomNoteStyleButton.addEventListener("click", () => {
  const style = NOTE_STYLES[Math.floor(Math.random() * NOTE_STYLES.length)];
  updateNoteStyle(style.id);
});
noteDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeNoteEditor(false);
});
noteDialog.addEventListener("click", (event) => {
  if (event.target === noteDialog) closeNoteEditor(false);
});
window.addEventListener("resize", normalizeNotePositions);

noteSearchButton.addEventListener("click", openNoteSearch);
document.querySelector("#close-note-search").addEventListener("click", () => noteSearchDialog.close());
noteSearchInput.addEventListener("input", renderNoteSearchResults);
noteSearchResults.addEventListener("click", (event) => {
  const button = event.target.closest(".note-search-result-button");
  if (!button) return;
  const note = notes.find((item) => item.id === button.dataset.noteId);
  if (!note) return;
  noteSearchDialog.close();
  focusSearchResult(note);
});
noteSearchDialog.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  event.preventDefault();
  noteSearchDialog.close();
});
noteSearchDialog.addEventListener("click", (event) => {
  if (event.target === noteSearchDialog) noteSearchDialog.close();
});

document.querySelector("#close-calendar").addEventListener("click", () => calendarDialog.close());
calendarDialog.addEventListener("close", closeCalendarDialog);
calendarDialog.addEventListener("click", (event) => {
  if (event.target === calendarDialog) calendarDialog.close();
});
document.querySelector("#calendar-prev-month").addEventListener("click", () => {
  if (calendarViewMonth === 0) {
    calendarViewMonth = 11;
    calendarViewYear -= 1;
  } else {
    calendarViewMonth -= 1;
  }
  renderCalendarDialog();
});
document.querySelector("#calendar-next-month").addEventListener("click", () => {
  if (calendarViewMonth === 11) {
    calendarViewMonth = 0;
    calendarViewYear += 1;
  } else {
    calendarViewMonth += 1;
  }
  renderCalendarDialog();
});
document.querySelector("#calendar-today-btn").addEventListener("click", () => {
  const now = new Date();
  calendarViewYear = now.getFullYear();
  calendarViewMonth = now.getMonth();
  calendarSelectedDateKey = getDateKey(now);
  renderCalendarDialog();
});
calendarGrid.addEventListener("click", (event) => {
  const dayButton = event.target.closest(".calendar-day");
  if (!dayButton) return;
  const key = dayButton.dataset.dateKey;
  if (!key) return;
  const [year, month] = key.split("-").map(Number);
  calendarViewYear = year;
  calendarViewMonth = month - 1;
  calendarSelectedDateKey = key;
  renderCalendarDialog();
  calendarEventInput.focus();
});
calendarEventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = calendarEventInput.value.trim();
  if (text) calendarEvents[calendarSelectedDateKey] = text;
  else delete calendarEvents[calendarSelectedDateKey];
  if (saveCalendarEvents()) {
    renderCalendarDialog();
    showStatus(text ? "บันทึกนัดหมายในปฏิทินแล้ว" : "ลบรายการวันนั้นแล้ว");
  }
});
calendarDeleteEventButton.addEventListener("click", () => {
  delete calendarEvents[calendarSelectedDateKey];
  if (saveCalendarEvents()) {
    renderCalendarDialog();
    showStatus("ลบรายการในปฏิทินแล้ว");
  }
});

document.querySelector("#close-photo-frame").addEventListener("click", () => photoFrameDialog.close());
document.querySelector("#cancel-photo-frame").addEventListener("click", () => photoFrameDialog.close());
photoFrameDialog.addEventListener("close", closePhotoFrameDialog);
photoFrameDialog.addEventListener("click", (event) => {
  if (event.target === photoFrameDialog) photoFrameDialog.close();
});
document.querySelector("#choose-photo-frame-file").addEventListener("click", () => {
  photoFrameFileInput.click();
});
photoFrameFileInput.addEventListener("change", async () => {
  const file = photoFrameFileInput.files?.[0];
  if (!file) return;
  photoFrameFileInput.value = "";
  if (file.size > 15 * 1024 * 1024) {
    photoFrameHint.textContent = "ไฟล์รูปใหญ่เกินไป (จำกัด 15 MB)";
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    draftPhotoSourceImage = await loadImageElement(objectUrl);
    updatePhotoFramePreview();
  } catch (error) {
    console.error("Could not load selected photo.", error);
    photoFrameHint.textContent = "เปิดไฟล์รูปภาพนี้ไม่สำเร็จ กรุณาลองไฟล์อื่น";
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
});
photoFramePixelateToggle.addEventListener("change", updatePhotoFramePreview);
document.querySelector("#reset-photo-frame").addEventListener("click", () => {
  draftPhotoSourceImage = null;
  draftPhotoDataUrl = "";
  photoFrameCaptionInput.value = "";
  updatePhotoFramePreview();
});
document.querySelector("#save-photo-frame").addEventListener("click", () => {
  if (!activePhotoPropId) return;
  document.dispatchEvent(
    new CustomEvent("morningnote:update-prop-photo", {
      detail: {
        propId: activePhotoPropId,
        photoDataUrl: draftPhotoDataUrl,
        photoPixelate: photoFramePixelateToggle.checked,
        photoCaption: photoFrameCaptionInput.value.trim(),
      },
    }),
  );
  photoFrameDialog.close();
  showStatus(draftPhotoDataUrl ? "อัปเดตภาพในกรอบรูปแล้ว" : "รีเซ็ตกรอบรูปเป็นภาพเริ่มต้นแล้ว");
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  if (installPwaButton) installPwaButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  if (installPwaButton) installPwaButton.hidden = true;
  showStatus("ติดตั้ง Morningnote เป็นแอปแล้ว!");
});
installPwaButton?.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installPwaButton.hidden = true;
  closeWorkspaceMenu();
});

if (
  "serviceWorker" in navigator &&
  (location.protocol === "https:" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1")
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("Service worker registration failed.", error);
    });
  });
}

function cycleNoteTitleBubbles() {
  document.body.classList.add("note-bubbles-visible");
  window.setTimeout(() => {
    document.body.classList.remove("note-bubbles-visible");
    window.setTimeout(cycleNoteTitleBubbles, TITLE_BUBBLE_HIDDEN_DURATION);
  }, TITLE_BUBBLE_VISIBLE_DURATION);
}

renderNotes();
if (notes.length > 0) normalizeNotePositions();
dispatchCalendarEventsUpdated();
cycleNoteTitleBubbles();
