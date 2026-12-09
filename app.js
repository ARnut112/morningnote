const STORAGE_KEY = "morningnote.notes.v1";
const NOTE_WIDTH = 82;
const NOTE_HEIGHT = 92;
const EDGE_PADDING = 8;
const NOTE_STYLES = [
  { id: "sun", name: "พระอาทิตย์", icon: "☀", color: "#ffe58f" },
  { id: "flower", name: "ดอกไม้", icon: "✿", color: "#ffc9bd" },
  { id: "sparkle", name: "ประกายดาว", icon: "✦", color: "#d8d0ff" },
  { id: "heart", name: "หัวใจ", icon: "♥", color: "#ffd0dd" },
  { id: "leaf", name: "ใบไม้", icon: "❧", color: "#cce8c3" },
  { id: "coffee", name: "กาแฟ", icon: "☕", color: "#e9c7a6" },
  { id: "cloud", name: "เมฆ", icon: "☁", color: "#c9e6f4" },
  { id: "music", name: "โน้ตดนตรี", icon: "♫", color: "#f5d1ef" },
];

const board = document.querySelector("#wall-surface");
const notesContainer = document.querySelector("#notes");
const addNoteButton = document.querySelector("#add-note");
const trash = document.querySelector("#trash");
const statusMessage = document.querySelector("#status-message");
const noteCount = document.querySelector("#note-count");
const emptyState = document.querySelector("#empty-state");
const noteDialog = document.querySelector("#note-dialog");
const noteEditorText = document.querySelector("#note-editor-text");
const noteEditorPaper = document.querySelector(".note-editor-paper");
const noteStyleOptions = document.querySelector("#note-style-options");
const randomNoteStyleButton = document.querySelector("#random-note-style");

let notes = loadNotes();
let topZIndex = notes.reduce((highest, note) => Math.max(highest, note.zIndex), 0);
let statusTimer;
let activeNoteId = null;
let isCreatingNote = false;
let draftStyleId = null;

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
  } catch (error) {
    console.error("Could not save notes.", error);
    showStatus("บันทึกโน้ตไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
  }
}

function showStatus(message) {
  window.clearTimeout(statusTimer);
  statusMessage.textContent = message;
  statusTimer = window.setTimeout(() => {
    statusMessage.textContent = "";
  }, 3500);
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
  emptyState.hidden = notes.length !== 0;
}

function createNoteElement(note) {
  const element = document.createElement("article");
  element.className = "note";
  element.dataset.noteId = note.id;
  element.style.left = `${note.x}px`;
  element.style.top = `${note.y}px`;
  element.style.zIndex = String(note.zIndex);
  element.style.setProperty("--note-color", getNoteStyle(note.styleId).color);

  const grip = document.createElement("div");
  grip.className = "note-grip";
  grip.setAttribute("aria-label", "ลากเพื่อย้ายโน้ต");
  grip.innerHTML = '<span class="grip-dots" aria-hidden="true">⠿</span><span class="grip-hint">ลากย้าย</span>';

  const openButton = document.createElement("button");
  openButton.className = "note-open-button";
  openButton.type = "button";
  openButton.setAttribute(
    "aria-label",
    note.content.trim() ? `เปิดโน้ต: ${note.content.trim().slice(0, 60)}` : "เปิดโน้ตเปล่า",
  );
  openButton.addEventListener("click", () => openNoteEditor(note.id));

  const icon = document.createElement("span");
  icon.className = "note-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = getNoteStyle(note.styleId).icon;

  const preview = document.createElement("span");
  preview.className = "note-preview-line";
  preview.textContent = note.content.trim().split(/\r?\n/, 1)[0].slice(0, 14) || "โน้ต";
  openButton.append(icon, preview);

  grip.addEventListener("pointerdown", (event) => startDragging(event, note, element, grip));
  element.append(grip, openButton);
  return element;
}

function startDragging(event, note, element, grip) {
  if (event.button !== 0 || event.target.closest("button")) return;

  event.preventDefault();
  const boardRect = board.getBoundingClientRect();
  const pointerOffsetX = event.clientX - boardRect.left - note.x;
  const pointerOffsetY = event.clientY - boardRect.top - note.y;
  element.classList.add("is-dragging");

  note.zIndex = ++topZIndex;
  element.style.zIndex = String(note.zIndex);
  grip.setPointerCapture(event.pointerId);

  function moveNote(moveEvent) {
    if (moveEvent.pointerId !== event.pointerId) return;
    note.x = moveEvent.clientX - boardRect.left - pointerOffsetX;
    note.y = moveEvent.clientY - boardRect.top - pointerOffsetY;
    clampNote(note, element);
    element.style.left = `${note.x}px`;
    element.style.top = `${note.y}px`;

    const overTrash = isOverTrash(moveEvent.clientX, moveEvent.clientY);
    trash.classList.toggle("is-active", overTrash);
  }

  function finishDragging(upEvent) {
    if (upEvent.pointerId !== event.pointerId) return;
    window.removeEventListener("pointermove", moveNote);
    window.removeEventListener("pointerup", finishDragging);
    window.removeEventListener("pointercancel", finishDragging);
    element.classList.remove("is-dragging");
    trash.classList.remove("is-active");

    if (upEvent.type !== "pointercancel" && isOverTrash(upEvent.clientX, upEvent.clientY)) {
      deleteNote(note.id);
      showStatus("จบไปแล้วอีก 1 งาน เก่งมาก");
      return;
    }

    if (upEvent.type === "pointercancel") {
      clampNote(note, element);
      element.style.left = `${note.x}px`;
      element.style.top = `${note.y}px`;
    }
    saveNotes();
  }

  window.addEventListener("pointermove", moveNote);
  window.addEventListener("pointerup", finishDragging);
  window.addEventListener("pointercancel", finishDragging);
}

function isOverTrash(clientX, clientY) {
  const trashRect = trash.getBoundingClientRect();
  return (
    clientX >= trashRect.left &&
    clientX <= trashRect.right &&
    clientY >= trashRect.top &&
    clientY <= trashRect.bottom
  );
}

function deleteNote(noteId) {
  notes = notes.filter((note) => note.id !== noteId);
  saveNotes();
  renderNotes();
  normalizeNotePositions();
}

function normalizeNotePositions() {
  notes.forEach((note) => {
    const element = notesContainer.querySelector(`[data-note-id="${CSS.escape(note.id)}"]`);
    if (element) {
      clampNote(note, element);
      element.style.left = `${note.x}px`;
      element.style.top = `${note.y}px`;
    }
  });
  saveNotes();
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
      button.textContent = style.icon;
      button.setAttribute("aria-label", `ใช้ไอคอน${style.name}`);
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
  noteEditorText.value = note.content;
  renderNoteStyleOptions();
  updateNoteStyle(draftStyleId);
  noteDialog.showModal();
  noteEditorText.focus();
}

function closeNoteEditor(saved) {
  if (activeNoteId === null) return;

  const editedNote = notes.find((note) => note.id === activeNoteId);
  const wasCreating = isCreatingNote;
  if (saved && editedNote) {
    editedNote.content = noteEditorText.value;
    editedNote.styleId = draftStyleId;
  } else if (wasCreating) {
    notes = notes.filter((note) => note.id !== activeNoteId);
  }

  activeNoteId = null;
  isCreatingNote = false;
  noteDialog.close();
  saveNotes();
  renderNotes();

  if (saved && editedNote) {
    notesContainer
      .querySelector(`[data-note-id="${CSS.escape(editedNote.id)}"] .note-open-button`)
      ?.focus({ preventScroll: true });
  } else {
    addNoteButton.focus({ preventScroll: true });
  }
}

function createNote() {
  const position = getNotePosition(notes.length);
  const note = {
    id: crypto.randomUUID(),
    content: "",
    styleId: NOTE_STYLES[Math.floor(Math.random() * NOTE_STYLES.length)].id,
    ...position,
    zIndex: ++topZIndex,
  };

  notes.push(note);
  openNoteEditor(note.id, true);
}

addNoteButton.addEventListener("click", createNote);
document.querySelector("#save-note").addEventListener("click", () => closeNoteEditor(true));
document.querySelector("#close-note").addEventListener("click", () => closeNoteEditor(true));
document.querySelector("#cancel-note").addEventListener("click", () => closeNoteEditor(false));
randomNoteStyleButton.addEventListener("click", () => {
  const otherStyles = NOTE_STYLES.filter((style) => style.id !== draftStyleId);
  const style = otherStyles[Math.floor(Math.random() * otherStyles.length)];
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

renderNotes();
