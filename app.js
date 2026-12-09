const STORAGE_KEY = "morningnote.notes.v1";
const NOTE_WIDTH = 240;
const NOTE_HEIGHT = 220;
const EDGE_PADDING = 8;

const board = document.querySelector("#wall-surface");
const notesContainer = document.querySelector("#notes");
const addNoteButton = document.querySelector("#add-note");
const trash = document.querySelector("#trash");
const statusMessage = document.querySelector("#status-message");
const noteCount = document.querySelector("#note-count");
const emptyState = document.querySelector("#empty-state");

let notes = loadNotes();
let topZIndex = notes.reduce((highest, note) => Math.max(highest, note.zIndex), 0);
let statusTimer;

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
  noteCount.textContent = `${notes.length} โน้ต`;
  emptyState.hidden = notes.length !== 0;
}

function createNoteElement(note) {
  const element = document.createElement("article");
  element.className = "note";
  element.dataset.noteId = note.id;
  element.style.left = `${note.x}px`;
  element.style.top = `${note.y}px`;
  element.style.zIndex = String(note.zIndex);
  element.setAttribute("aria-label", "โน้ต");

  const grip = document.createElement("div");
  grip.className = "note-grip";
  grip.setAttribute("aria-label", "ลากเพื่อย้ายโน้ต");
  grip.innerHTML = '<span class="grip-dots" aria-hidden="true">⠿ <span>ลากเพื่อย้าย</span></span>';

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-note";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", "ลบโน้ต");
  deleteButton.title = "ลบโน้ต";
  deleteButton.textContent = "×";
  deleteButton.addEventListener("click", () => deleteNote(note.id));
  grip.append(deleteButton);

  const textarea = document.createElement("textarea");
  textarea.value = note.content;
  textarea.placeholder = "เขียนอะไรไว้ตรงนี้...";
  textarea.setAttribute("aria-label", "ข้อความในโน้ต");
  textarea.addEventListener("input", () => {
    note.content = textarea.value;
    saveNotes();
  });

  grip.addEventListener("pointerdown", (event) => startDragging(event, note, element, grip));
  element.append(grip, textarea);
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
      showStatus("ลบโน้ตแล้ว");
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

function createNote() {
  const position = getNotePosition(notes.length);
  const note = {
    id: crypto.randomUUID(),
    content: "",
    ...position,
    zIndex: ++topZIndex,
  };

  notes.push(note);
  saveNotes();
  renderNotes();

  const newTextarea = notesContainer.querySelector(
    `[data-note-id="${CSS.escape(note.id)}"] textarea`,
  );
  newTextarea?.focus();
}

addNoteButton.addEventListener("click", createNote);
window.addEventListener("resize", normalizeNotePositions);

renderNotes();
