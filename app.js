const STORAGE_KEY = "morningnote.notes.v1";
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
const noteCount = document.querySelector("#note-count");
const emptyState = document.querySelector("#empty-state");
const noteDialog = document.querySelector("#note-dialog");
const videoDialog = document.querySelector("#video-dialog");
const videoForm = document.querySelector("#video-form");
const videoUrlInput = document.querySelector("#video-url");
const videoPlayerHint = document.querySelector("#video-player-hint");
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
let isCreatingNote = false;
let draftStyleId = null;
let editorReturnFocus = null;
let videoReturnFocus = null;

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
  if (noteCount) noteCount.textContent = `${notes.length} โน้ต`;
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

document.addEventListener("morningnote:create-note", createNote);
document.addEventListener("morningnote:open-player", openVideoPlayer);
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

function cycleNoteTitleBubbles() {
  document.body.classList.add("note-bubbles-visible");
  window.setTimeout(() => {
    document.body.classList.remove("note-bubbles-visible");
    window.setTimeout(cycleNoteTitleBubbles, TITLE_BUBBLE_HIDDEN_DURATION);
  }, TITLE_BUBBLE_VISIBLE_DURATION);
}

renderNotes();
if (notes.length > 0) normalizeNotePositions();
cycleNoteTitleBubbles();
