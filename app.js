const STORAGE_KEY = "morningnote.notes.v1";
const PROPS_STORAGE_KEY = "morningnote.props.v1";
const BRAND_COPY_HIDDEN_KEY = "morningnote.brand-copy-hidden.v1";
const WORKSPACE_LOCKED_KEY = "morningnote.layout-locked.v1";
const SCENE_MODE_STORAGE_KEY = "morningnote.scene-mode.v1";
const AMBIENT_SOUND_ENABLED_KEY = "morningnote.ambient-sound-enabled.v1";
const AMBIENT_SOUND_VOLUME_KEY = "morningnote.ambient-sound-volume.v1";
const WORKSPACE_BACKUP_FORMAT = "morningnote-workspace";
const WORKSPACE_BACKUP_VERSION = 1;
const MAX_WORKSPACE_BACKUP_BYTES = 10 * 1024 * 1024;
const FOCUS_TIMER_STORAGE_KEY = "morningnote.focus-timer.v1";
const FOCUS_SOUND_STORAGE_KEY = "morningnote.focus-sound.v1";
const CALENDAR_EVENTS_STORAGE_KEY = "morningnote.calendar-events.v1";
const MAX_PHOTO_DATA_URL_LENGTH = 500_000;
const FOCUS_TIMER_DURATION_MS = 25 * 60 * 1000;
const EDGE_PADDING = 8;
const NOTE_DRAG_START = 6;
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
const lockWorkspaceLayoutToggle = document.querySelector("#lock-workspace-layout");
const ambientSoundToggle = document.querySelector("#ambient-sound-toggle");
const ambientSoundVolumeInput = document.querySelector("#ambient-sound-volume");
const ambientSoundVolumeValue = document.querySelector("#ambient-sound-volume-value");
const ambientSoundLabel = document.querySelector("#ambient-sound-label");
const workspacePresetGrid = document.querySelector("#workspace-preset-grid");
const workspacePresetsSection = document.querySelector("#workspace-presets-section");
const presetConfirmation = document.querySelector("#preset-confirmation");
const presetConfirmationMessage = document.querySelector("#preset-confirmation-message");
const openStarterPresetsButton = document.querySelector("#open-starter-presets");
const workspaceMenuStatus = document.querySelector("#workspace-menu-status");
const restoreBackupInput = document.querySelector("#workspace-backup-file");
const restoreConfirmation = document.querySelector("#restore-confirmation");
const restoreConfirmationMessage = document.querySelector("#restore-confirmation-message");
const clearConfirmation = document.querySelector("#clear-confirmation");
const captureWorkspaceButton = document.querySelector("#capture-workspace");
const noteDialog = document.querySelector("#note-dialog");
const focusTimerDialog = document.querySelector("#focus-timer-dialog");
const focusTimerPresets = document.querySelector("#focus-timer-presets");
const focusTimerDisplay = document.querySelector("#focus-timer-display");
const focusTimerMessage = document.querySelector("#focus-timer-message");
const focusTimerSoundToggle = document.querySelector("#focus-timer-sound");
const focusTimerToggle = document.querySelector("#toggle-focus-timer");
const focusTimerReset = document.querySelector("#reset-focus-timer");
const videoDialog = document.querySelector("#video-dialog");
const videoForm = document.querySelector("#video-form");
const videoUrlInput = document.querySelector("#video-url");
const videoPlayerHint = document.querySelector("#video-player-hint");
const clearVideoButton = document.querySelector("#clear-video");
const calendarDialog = document.querySelector("#calendar-dialog");
const calendarMonthLabel = document.querySelector("#calendar-month-label");
const calendarGrid = document.querySelector("#calendar-grid");
const calendarSelectedLabel = document.querySelector("#calendar-selected-label");
const calendarEventList = document.querySelector("#calendar-event-list");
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
const noteSearchTabs = document.querySelector("#note-search-tabs");
const noteSearchInput = document.querySelector("#note-search-input");
const noteSearchHint = document.querySelector("#note-search-hint");
const noteSearchResults = document.querySelector("#note-search-results");
const noteEditorTitle = document.querySelector("#note-editor-title");
const noteEditorText = document.querySelector("#note-editor-text");
const noteChecklistList = document.querySelector("#note-checklist-list");
const noteChecklistInput = document.querySelector("#note-checklist-input");
const noteChecklistProgress = document.querySelector("#note-checklist-progress");
const addNoteChecklistButton = document.querySelector("#add-note-checklist");
const archiveNoteButton = document.querySelector("#archive-note");
const deleteNoteButton = document.querySelector("#delete-note");
const noteSaveHint = document.querySelector("#note-save-hint");
const noteEditorPaper = document.querySelector("#note-editor .note-editor-paper");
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
let draftChecklist = [];
let noteSearchFilter = "active";
let noteJustDraggedUntil = 0;
let editorReturnFocus = null;
let videoReturnFocus = null;
let calendarReturnFocus = null;
let photoFrameReturnFocus = null;
let focusTimerReturnFocus = null;
let focusTimerExpiredOnLoad = false;
let focusTimer;
let focusAudioContext = null;
let calendarEvents = loadCalendarEvents();
let calendarViewYear = new Date().getFullYear();
let calendarViewMonth = new Date().getMonth();
let calendarSelectedDateKey = getDateKey(new Date());
let draftPhotoDataUrl = "";
let draftPhotoSourceImage = null;
let deferredInstallPrompt = null;
let workspaceMenuReturnFocus = null;
let pendingWorkspaceBackup = null;
let pendingDeskPresetId = null;

const AMBIENT_SCENE_LABELS = {
  sunset: "เสียงลมอุ่นและบรรยากาศห้องทำงานช่วงเย็น",
  night: "เสียงลมกลางคืนและจิ้งหรีดแผ่ว ๆ",
  rainy: "เสียงฝนตกโปรยปรายนอกหน้าต่าง",
  zombie: "เสียงลมเย็นชวนขนลุกยามค่ำคืน",
};

const DESK_PRESETS = {
  focus: {
    name: "สายโฟกัส",
    props: [
      { type: "plant-small", nx: 0.14, ny: 0.72, ns: 0.00072 },
      { type: "clock", nx: 0.27, ny: 0.78, ns: 0.00074 },
      { type: "monitor", nx: 0.50, ny: 0.68, ns: 0.00095 },
      { type: "keyboard", nx: 0.49, ny: 0.88, ns: 0.00078 },
      { type: "mouse", nx: 0.65, ny: 0.89, ns: 0.00072 },
      { type: "calendar", nx: 0.73, ny: 0.73, ns: 0.00105 },
      { type: "paper-note", nx: 0.83, ny: 0.86, ns: 0.00075 },
      { type: "coffee-cup", nx: 0.90, ny: 0.79, ns: 0.00075 },
    ],
    notes: [
      {
        title: "เป้าหมายวันนี้",
        content: "เลือกงานสำคัญที่สุด 1–3 อย่าง แล้วเปิดนาฬิกาจับเวลาโฟกัสเลย!",
        styleId: "paper-note",
        nx: 0.16,
        ny: 0.24,
        checklist: [
          { text: "เริ่มรอบโฟกัส 25 นาทีแรก", done: false },
          { text: "เช็กนัดหมายในปฏิทินตั้งโต๊ะ", done: false },
          { text: "พักสายตาและดื่มน้ำระหว่างวัน", done: false },
        ],
      },
    ],
  },
  cat: {
    name: "ทาสแมว",
    props: [
      { type: "plant-green", nx: 0.11, ny: 0.65, ns: 0.00048 },
      { type: "lucky-cat", nx: 0.24, ny: 0.76, ns: 0.00086 },
      { type: "notebook", nx: 0.37, ny: 0.86, ns: 0.00072 },
      { type: "pen-pink", nx: 0.45, ny: 0.88, ns: 0.00066 },
      { type: "sleeping-cat", nx: 0.56, ny: 0.83, ns: 0.00090 },
      { type: "mug", nx: 0.71, ny: 0.81, ns: 0.00076 },
      { type: "photo-frame", nx: 0.82, ny: 0.72, ns: 0.00084 },
      { type: "sticky-heart", nx: 0.91, ny: 0.86, ns: 0.00086 },
    ],
    notes: [
      {
        title: "ดูแลน้องแมว & ตัวเอง",
        content: "แตะกรอบรูปเพื่อใส่รูปน้องแมวแบบ Pixel Art ได้ด้วยนะ!",
        styleId: "heart",
        nx: 0.78,
        ny: 0.24,
        checklist: [
          { text: "เติมน้ำและอาหารให้น้อง", done: false },
          { text: "ยืดเส้นยืดสาย พักสายตา", done: false },
        ],
      },
    ],
  },
  minimal: {
    name: "มินิมอล",
    props: [
      { type: "plant-small", nx: 0.16, ny: 0.76, ns: 0.00076 },
      { type: "clock", nx: 0.30, ny: 0.80, ns: 0.00076 },
      { type: "notepad", nx: 0.50, ny: 0.85, ns: 0.00074 },
      { type: "pen-black", nx: 0.59, ny: 0.86, ns: 0.00066 },
      { type: "calendar", nx: 0.72, ny: 0.76, ns: 0.00102 },
      { type: "sticky-smile", nx: 0.82, ny: 0.87, ns: 0.00088 },
      { type: "iced-drink", nx: 0.89, ny: 0.78, ns: 0.00074 },
    ],
    notes: [
      {
        title: "สิ่งที่ต้องทำวันนี้",
        content: "ค่อย ๆ ทำทีละอย่าง วันนี้จะต้องเป็นวันที่ดี",
        styleId: "smile",
        nx: 0.50,
        ny: 0.25,
        checklist: [
          { text: "จดเรื่องสำคัญที่ต้องทำ", done: false },
          { text: "เก็บโน้ตที่เสร็จแล้วเข้าคลัง", done: false },
        ],
      },
    ],
  },
};

function isLayoutLocked() {
  return document.body.classList.contains("is-layout-locked");
}

function applyLayoutLocked(locked) {
  document.body.classList.toggle("is-layout-locked", locked);
  if (lockWorkspaceLayoutToggle) lockWorkspaceLayoutToggle.checked = locked;
}

function initializeLayoutLocked() {
  try {
    applyLayoutLocked(localStorage.getItem(WORKSPACE_LOCKED_KEY) === "true");
  } catch (error) {
    console.error("Could not load layout lock preference.", error);
    applyLayoutLocked(false);
  }
}

const ambientSound = (() => {
  let ctx = null;
  let noiseBuffer = null;
  let masterGain = null;
  let activeNodes = [];
  let activeTimers = [];
  let enabled = false;
  let volume = 0.45;
  let currentScene = "sunset";
  let pendingUnlock = false;

  function ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (!masterGain) {
      masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.connect(ctx.destination);
    }
    if (!noiseBuffer) {
      const length = ctx.sampleRate * 3;
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
      }
    }
    return ctx;
  }

  function clearNodes() {
    activeTimers.forEach((id) => window.clearTimeout(id));
    activeTimers = [];
    activeNodes.forEach((node) => {
      try {
        node.stop?.();
      } catch {
        // Ignore already-stopped nodes.
      }
      try {
        node.disconnect?.();
      } catch {
        // Ignore disconnect errors.
      }
    });
    activeNodes = [];
  }

  function createNoiseLoop(audioCtx) {
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    src.start();
    activeNodes.push(src);
    return src;
  }

  function scheduleRepeat(minMs, maxMs, callback) {
    const delay = minMs + Math.random() * (maxMs - minMs);
    const id = window.setTimeout(() => {
      if (!enabled || !ctx || ctx.state !== "running") return;
      callback();
      scheduleRepeat(minMs, maxMs, callback);
    }, delay);
    activeTimers.push(id);
  }

  function buildSceneGraph(sceneMode) {
    clearNodes();
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;

    const sceneGain = audioCtx.createGain();
    sceneGain.gain.setValueAtTime(1, audioCtx.currentTime);
    sceneGain.connect(masterGain);
    activeNodes.push(sceneGain);

    const noise = createNoiseLoop(audioCtx);

    if (sceneMode === "rainy") {
      const band = audioCtx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 740;
      band.Q.value = 0.65;

      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 1900;

      const bedGain = audioCtx.createGain();
      bedGain.gain.value = 0.68;

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 0.12;
      lfo.connect(lfoGain);
      lfoGain.connect(bedGain.gain);
      lfo.start();

      noise.connect(band);
      band.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(sceneGain);
      activeNodes.push(band, lowpass, bedGain, lfo, lfoGain);

      scheduleRepeat(380, 1300, () => {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const dropGain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1100 + Math.random() * 900, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);
        dropGain.gain.setValueAtTime(0.0001, now);
        dropGain.gain.exponentialRampToValueAtTime(0.045, now + 0.008);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        osc.connect(dropGain);
        dropGain.connect(sceneGain);
        osc.start(now);
        osc.stop(now + 0.08);
      });
    } else if (sceneMode === "night") {
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 250;
      const bedGain = audioCtx.createGain();
      bedGain.gain.value = 0.42;
      noise.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(sceneGain);
      activeNodes.push(lowpass, bedGain);

      scheduleRepeat(2400, 4800, () => {
        const now = audioCtx.currentTime;
        for (let pulse = 0; pulse < 2; pulse += 1) {
          const start = now + pulse * 0.14;
          const osc = audioCtx.createOscillator();
          const chirpGain = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(4150 + Math.random() * 180, start);
          chirpGain.gain.setValueAtTime(0.0001, start);
          chirpGain.gain.exponentialRampToValueAtTime(0.018, start + 0.02);
          chirpGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
          osc.connect(chirpGain);
          chirpGain.connect(sceneGain);
          osc.start(start);
          osc.stop(start + 0.1);
        }
      });
    } else if (sceneMode === "zombie") {
      const windFilter = audioCtx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 340;
      windFilter.Q.value = 3.2;

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 135;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      lfo.start();

      const windGain = audioCtx.createGain();
      windGain.gain.value = 0.55;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(sceneGain);

      const drone = audioCtx.createOscillator();
      const droneGain = audioCtx.createGain();
      drone.type = "sine";
      drone.frequency.value = 62;
      droneGain.gain.value = 0.06;
      drone.connect(droneGain);
      droneGain.connect(sceneGain);
      drone.start();

      activeNodes.push(windFilter, lfo, lfoGain, windGain, drone, droneGain);
    } else {
      // sunset: warm soft room breeze
      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 360;
      lowpass.Q.value = 0.6;

      const bedGain = audioCtx.createGain();
      bedGain.gain.value = 0.50;

      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      lfo.frequency.value = 0.13;
      lfoGain.gain.value = 0.09;
      lfo.connect(lfoGain);
      lfoGain.connect(bedGain.gain);
      lfo.start();

      noise.connect(lowpass);
      lowpass.connect(bedGain);
      bedGain.connect(sceneGain);
      activeNodes.push(lowpass, bedGain, lfo, lfoGain);
    }
  }

  function applyGain() {
    if (!ctx || !masterGain) return;
    const target = enabled ? Math.max(0.0001, volume * 0.45) : 0.0001;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
  }

  function disarmUnlock() {
    if (!pendingUnlock) return;
    pendingUnlock = false;
    window.removeEventListener("pointerdown", unlockOnGesture);
    window.removeEventListener("keydown", unlockOnGesture);
  }

  function unlockOnGesture() {
    disarmUnlock();
    if (!enabled) return;
    start(currentScene);
  }

  function armUnlock() {
    if (pendingUnlock) return;
    pendingUnlock = true;
    window.addEventListener("pointerdown", unlockOnGesture, { once: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });
  }

  function start(sceneMode) {
    currentScene = sceneMode || currentScene;
    const audioCtx = ensureContext();
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().then(() => {
        if (enabled) {
          buildSceneGraph(currentScene);
          applyGain();
        }
      }).catch(() => armUnlock());
      return;
    }
    buildSceneGraph(currentScene);
    applyGain();
  }

  function stop() {
    disarmUnlock();
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      window.setTimeout(() => {
        if (!enabled) clearNodes();
      }, 450);
    } else {
      clearNodes();
    }
  }

  return {
    setEnabled(nextEnabled, fromUserGesture = false) {
      enabled = Boolean(nextEnabled);
      if (enabled) {
        if (fromUserGesture) start(currentScene);
        else armUnlock();
      } else {
        stop();
      }
    },
    setVolume(nextVolume) {
      volume = clamp01(nextVolume);
      applyGain();
    },
    setScene(sceneMode) {
      currentScene = sceneMode || "sunset";
      if (ambientSoundLabel) {
        ambientSoundLabel.textContent = AMBIENT_SCENE_LABELS[currentScene] ?? AMBIENT_SCENE_LABELS.sunset;
      }
      if (enabled && ctx && ctx.state === "running") {
        buildSceneGraph(currentScene);
        applyGain();
      }
    },
  };
})();

function initializeAmbientSound() {
  let savedEnabled = false;
  let savedVolume = 45;
  try {
    savedEnabled = localStorage.getItem(AMBIENT_SOUND_ENABLED_KEY) === "true";
    const parsedVol = Number(localStorage.getItem(AMBIENT_SOUND_VOLUME_KEY));
    if (Number.isFinite(parsedVol) && parsedVol >= 0 && parsedVol <= 100) {
      savedVolume = Math.round(parsedVol);
    }
  } catch {
    // Ignore storage errors.
  }

  if (ambientSoundToggle) ambientSoundToggle.checked = savedEnabled;
  if (ambientSoundVolumeInput) ambientSoundVolumeInput.value = String(savedVolume);
  if (ambientSoundVolumeValue) ambientSoundVolumeValue.textContent = `${savedVolume}%`;
  ambientSound.setVolume(savedVolume / 100);
  ambientSound.setScene(document.body.dataset.scene || "sunset");
  if (savedEnabled) ambientSound.setEnabled(true, false);
}

function buildDeskPresetData(presetId) {
  const preset = DESK_PRESETS[presetId];
  if (!preset) return null;

  const { width: boardW, height: boardH } = getBoardSize();
  const sceneW = Math.max(320, scene.clientWidth || window.innerWidth || 1280);
  const sceneH = Math.max(240, scene.clientHeight || window.innerHeight || 720);

  const presetNotes = preset.notes.map((item, idx) => {
    const availW = Math.max(0, (boardW || sceneW) - NOTE_WIDTH - EDGE_PADDING * 2);
    const availH = Math.max(0, (boardH || sceneH * 0.55) - NOTE_HEIGHT - EDGE_PADDING * 2);
    return {
      id: crypto.randomUUID(),
      title: item.title,
      content: item.content,
      styleId: item.styleId,
      x: Math.round(EDGE_PADDING + item.nx * availW),
      y: Math.round(EDGE_PADDING + item.ny * availH),
      nx: item.nx,
      ny: item.ny,
      zIndex: idx + 1,
      checklist: normalizeChecklist(item.checklist),
      archived: false,
    };
  });

  const presetProps = preset.props.map((item, idx) => {
    const def = PROP_CATALOG.find((entry) => entry.id === item.type);
    const scale = Math.min(5, Math.max(0.05, Math.round(item.ns * sceneH * 1000) / 1000));
    const w = def ? Math.round(def.w * scale) : 60;
    const h = def ? Math.round(def.h * scale) : 60;
    return {
      id: crypto.randomUUID(),
      type: item.type,
      x: Math.round(item.nx * sceneW - w / 2),
      y: Math.round(item.ny * sceneH - h / 2),
      nx: item.nx,
      ny: item.ny,
      ns: item.ns,
      s: scale,
      z: idx + 1,
      flip: item.flip === true,
      locked: false,
      videoUrl: "",
      videoId: "",
      photoDataUrl: "",
      photoPixelate: true,
      photoCaption: "",
    };
  });

  return { name: preset.name, notes: presetNotes, props: presetProps };
}

function applyDeskPreset(presetId) {
  const data = buildDeskPresetData(presetId);
  if (!data) return;
  if (!replaceWorkspaceData(data.notes, data.props)) return;
  resetWorkspaceMenuConfirmations();
  closeWorkspaceMenu();
  showStatus(`จัดโต๊ะแบบ "${data.name}" เรียบร้อยแล้ว`);
}

function requestDeskPreset(presetId) {
  const preset = DESK_PRESETS[presetId];
  if (!preset) return;

  let currentPropsCount = 0;
  try {
    currentPropsCount = getCurrentProps().length;
  } catch {
    currentPropsCount = propsLayer.childElementCount;
  }
  const activeNotesCount = notes.filter((note) => !note.archived).length;
  if (activeNotesCount === 0 && currentPropsCount === 0) {
    applyDeskPreset(presetId);
    return;
  }

  pendingDeskPresetId = presetId;
  pendingWorkspaceBackup = null;
  restoreConfirmation.hidden = true;
  clearConfirmation.hidden = true;
  presetConfirmationMessage.textContent =
    `แทนที่โน้ตและพร็อพบนโต๊ะด้วยแบบ "${preset.name}" ใช่ไหม? (นัดหมายปฏิทินจะยังอยู่ครบ)`;
  presetConfirmation.hidden = false;
  setWorkspaceMenuStatus("");
  document.querySelector("#confirm-desk-preset")?.focus();
}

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

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function normalizeChecklist(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === "object" && typeof item.text === "string" && item.text.trim())
    .slice(0, 50)
    .map((item) => ({
      id: typeof item.id === "string" && item.id.trim() ? item.id : crypto.randomUUID(),
      text: item.text.trim().slice(0, 80),
      done: item.done === true,
    }));
}

function normalizeCalendarDayItems(value) {
  if (typeof value === "string") {
    const trimmed = value.trim().slice(0, 80);
    return trimmed ? [{ id: crypto.randomUUID(), text: trimmed, done: false }] : [];
  }
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === "object" && typeof item.text === "string" && item.text.trim())
    .slice(0, 30)
    .map((item) => ({
      id: typeof item.id === "string" && item.id.trim() ? item.id : crypto.randomUUID(),
      text: item.text.trim().slice(0, 80),
      done: item.done === true,
    }));
}

function loadCalendarEvents() {
  try {
    const raw = localStorage.getItem(CALENDAR_EVENTS_STORAGE_KEY);
    if (raw === null) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const items = normalizeCalendarDayItems(value);
      if (items.length > 0) clean[key] = items;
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
  const todayItems = calendarEvents[todayKey] ?? [];
  const pendingItems = todayItems.filter((item) => !item.done);
  const eventDates = Object.keys(calendarEvents).filter(
    (key) => Array.isArray(calendarEvents[key]) && calendarEvents[key].length > 0,
  );
  let todayText = "";
  if (pendingItems.length > 0) {
    const preview = pendingItems.slice(0, 2).map((item) => `• ${item.text}`);
    if (pendingItems.length > 2) preview.push(`และอีก ${pendingItems.length - 2} รายการ`);
    todayText = preview.join("\n");
  } else if (todayItems.length > 0) {
    todayText = "ทำนัดหมายวันนี้ครบแล้ว ✓";
  }

  document.dispatchEvent(
    new CustomEvent("morningnote:calendar-events-updated", {
      detail: {
        hasTodayEvent: todayItems.length > 0,
        hasPendingTodayEvent: pendingItems.length > 0,
        todayText,
        eventDates,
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
    if (url.pathname === "/watch" || url.pathname === "/watch/") {
      videoId = url.searchParams.get("v");
    } else {
      videoId = url.pathname.match(/^\/(?:embed|live|shorts)\/([^/]+)/)?.[1] ?? null;
    }
  }

  return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
}

function openVideoPlayer(event) {
  const { propId, videoUrl } = event.detail ?? {};
  if (typeof propId !== "string" || videoDialog.open) return;

  activeVideoPropId = propId;
  videoReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  videoUrlInput.value = typeof videoUrl === "string" ? videoUrl : "";
  clearVideoButton.hidden = !videoUrlInput.value.trim();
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
  const hasVisibleNotes = notes.some((note) => !note.archived);
  emptyState.hidden = hasVisibleNotes || propsLayer.childElementCount > 0;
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
    note.id.trim() !== "" &&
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
      nx: Number.isFinite(note.nx) ? clamp01(note.nx) : null,
      ny: Number.isFinite(note.ny) ? clamp01(note.ny) : null,
      zIndex: Math.max(1, Math.floor(note.zIndex)),
      checklist: normalizeChecklist(note.checklist),
      archived: note.archived === true,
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
  ambientSound.setScene(mode);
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
      nx: Number.isFinite(note.nx) ? clamp01(note.nx) : null,
      ny: Number.isFinite(note.ny) ? clamp01(note.ny) : null,
      zIndex: Math.max(1, Math.floor(note.zIndex)),
      checklist: normalizeChecklist(note.checklist),
      archived: note.archived === true,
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
      nx: Number.isFinite(prop.nx) ? prop.nx : null,
      ny: Number.isFinite(prop.ny) ? prop.ny : null,
      ns: Number.isFinite(prop.ns) && prop.ns > 0 ? prop.ns : null,
      s: Math.min(5, Math.max(0.05, prop.s)),
      z: Math.max(1, Math.floor(prop.z)),
      flip: prop.flip === true,
      locked: prop.locked === true,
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
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const items = normalizeCalendarDayItems(value);
      if (items.length > 0) normalizedEvents[key] = items;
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
  if (workspaceMenuDialog.open) return;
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
  if (presetConfirmation) presetConfirmation.hidden = true;
  restoreBackupInput.value = "";
  pendingWorkspaceBackup = null;
  pendingDeskPresetId = null;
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

function idleFocusTimer(durationMs = FOCUS_TIMER_DURATION_MS, mode = "focus") {
  return { status: "idle", remainingMs: durationMs, endsAt: 0, durationMs, mode };
}

function initializeFocusSoundPreference() {
  try {
    focusTimerSoundToggle.checked = localStorage.getItem(FOCUS_SOUND_STORAGE_KEY) !== "false";
  } catch {
    focusTimerSoundToggle.checked = true;
  }
}

function primeFocusAudio() {
  if (!focusTimerSoundToggle.checked) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!focusAudioContext) focusAudioContext = new AudioCtx();
    if (focusAudioContext.state === "suspended") focusAudioContext.resume().catch(() => {});
  } catch {
    // Ignore audio initialization failures.
  }
}

function playFocusCompleteChime() {
  if (!focusTimerSoundToggle.checked) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!focusAudioContext) focusAudioContext = new AudioCtx();
    if (focusAudioContext.state === "suspended") focusAudioContext.resume().catch(() => {});
    const ctx = focusAudioContext;
    const now = ctx.currentTime;
    const notesHz = [523.25, 659.25, 783.99];
    notesHz.forEach((freq, idx) => {
      const start = now + idx * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.5);
    });
  } catch {
    // Ignore playback failures when audio is blocked by browser policy.
  }
}

function loadFocusTimer() {
  try {
    const raw = localStorage.getItem(FOCUS_TIMER_STORAGE_KEY);
    if (raw === null) return idleFocusTimer();

    const saved = JSON.parse(raw);
    const durationMs =
      Number.isFinite(saved?.durationMs) &&
      saved.durationMs >= 60_000 &&
      saved.durationMs <= 120 * 60_000
        ? saved.durationMs
        : FOCUS_TIMER_DURATION_MS;
    const mode = saved?.mode === "break" ? "break" : "focus";

    if (
      saved?.status === "running" &&
      Number.isFinite(saved.endsAt) &&
      saved.endsAt > 0
    ) {
      const remainingMs = Math.max(0, saved.endsAt - Date.now());
      if (remainingMs === 0) {
        focusTimerExpiredOnLoad = true;
        return { status: "completed", remainingMs: 0, endsAt: 0, durationMs, mode };
      }
      return { status: "running", remainingMs, endsAt: saved.endsAt, durationMs, mode };
    }

    if (
      saved?.status === "paused" &&
      Number.isFinite(saved.remainingMs) &&
      saved.remainingMs > 0 &&
      saved.remainingMs <= durationMs
    ) {
      return { status: "paused", remainingMs: saved.remainingMs, endsAt: 0, durationMs, mode };
    }

    if (saved?.status === "completed") {
      return { status: "completed", remainingMs: 0, endsAt: 0, durationMs, mode };
    }

    if (saved?.status === "idle") return idleFocusTimer(durationMs, mode);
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
  const minutes = Math.round((focusTimer.durationMs ?? FOCUS_TIMER_DURATION_MS) / 60_000);
  const isBreak = focusTimer.mode === "break";
  focusTimerDisplay.textContent = display;
  focusTimerToggle.textContent =
    focusTimer.status === "running"
      ? "พักชั่วคราว"
      : focusTimer.status === "paused"
        ? "เริ่มต่อ"
        : focusTimer.status === "completed"
          ? "เริ่มใหม่"
          : isBreak
            ? "เริ่มพัก"
            : "เริ่มโฟกัส";
  focusTimerReset.disabled = focusTimer.status === "idle";
  focusTimerMessage.textContent =
    focusTimer.status === "running"
      ? isBreak
        ? "กำลังพักสายตา ผ่อนคลายสักครู่นะ"
        : "กำลังโฟกัส ทำทีละอย่างนะ"
      : focusTimer.status === "paused"
        ? "พักตัวจับเวลาไว้ชั่วคราว"
        : focusTimer.status === "completed"
          ? isBreak
            ? "ครบเวลาพักแล้ว กลับมาลุยต่อกัน!"
            : "ครบเวลาแล้ว พักสายตาสักครู่"
          : isBreak
            ? `พักสายตา ${minutes} นาที ยืดเส้นยืดสายกันนะ`
            : `ตั้งใจทำงาน ${minutes} นาที แล้วพักสายตาสักหน่อย`;

  focusTimerPresets?.querySelectorAll(".focus-preset-btn").forEach((button) => {
    const isActive =
      Number(button.dataset.minutes) === minutes &&
      (button.dataset.mode || "focus") === focusTimer.mode;
    button.setAttribute("aria-pressed", String(isActive));
  });

  document.dispatchEvent(
    new CustomEvent("morningnote:focus-timer-display", {
      detail: {
        display: focusTimer.status === "idle" ? null : display,
      },
    }),
  );
}

function selectFocusPreset(minutes, mode = "focus") {
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) return;
  focusTimer = idleFocusTimer(minutes * 60 * 1000, mode === "break" ? "break" : "focus");
  persistFocusTimer();
  renderFocusTimer();
}

function openFocusTimer(event) {
  const { propId } = event.detail ?? {};
  if (typeof propId !== "string" || focusTimerDialog.open) return;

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
    primeFocusAudio();
    const durationMs = focusTimer.durationMs ?? FOCUS_TIMER_DURATION_MS;
    const remainingMs = focusTimer.status === "paused" ? focusTimer.remainingMs : durationMs;
    focusTimer.status = "running";
    focusTimer.remainingMs = remainingMs;
    focusTimer.endsAt = Date.now() + remainingMs;
  }

  persistFocusTimer();
  renderFocusTimer();
}

function completeFocusTimer() {
  const isBreak = focusTimer.mode === "break";
  focusTimer.status = "completed";
  focusTimer.remainingMs = 0;
  focusTimer.endsAt = 0;
  playFocusCompleteChime();
  if (persistFocusTimer()) {
    showStatus(isBreak ? "ครบเวลาพักแล้ว กลับมาลุยต่อกัน!" : "โฟกัสครบแล้ว พักสายตาสักครู่นะ");
  }
  renderFocusTimer();
}

function resetFocusTimer() {
  focusTimer = idleFocusTimer(
    focusTimer.durationMs ?? FOCUS_TIMER_DURATION_MS,
    focusTimer.mode ?? "focus",
  );
  persistFocusTimer();
  renderFocusTimer();
}

function updateFocusTimer() {
  if (focusTimer.status !== "running") return;
  if (focusTimerRemainingMs() === 0) {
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

function getNoteAvailableRange(element) {
  const { width, height } = getBoardSize();
  const elemW = element?.offsetWidth || NOTE_WIDTH;
  const elemH = element?.offsetHeight || NOTE_HEIGHT;
  return {
    width,
    height,
    availW: Math.max(0, width - elemW - EDGE_PADDING * 2),
    availH: Math.max(0, height - elemH - EDGE_PADDING * 2),
  };
}

function syncNoteNormalizedPosition(note, element) {
  const { width, height, availW, availH } = getNoteAvailableRange(element);
  if (width <= 0 || height <= 0) return;
  note.nx = availW > 0 ? clamp01((note.x - EDGE_PADDING) / availW) : 0;
  note.ny = availH > 0 ? clamp01((note.y - EDGE_PADDING) / availH) : 0;
}

function clampNote(note, element) {
  const { width, height, availW, availH } = getNoteAvailableRange(element);
  if (width <= 0 || height <= 0) return;
  note.x = Math.min(EDGE_PADDING + availW, Math.max(EDGE_PADDING, note.x));
  note.y = Math.min(EDGE_PADDING + availH, Math.max(EDGE_PADDING, note.y));
}

function applyNoteResponsivePosition(note, element) {
  const { width, height, availW, availH } = getNoteAvailableRange(element);
  if (width <= 0 || height <= 0) return;
  if (Number.isFinite(note.nx) && Number.isFinite(note.ny)) {
    note.x = Math.round(EDGE_PADDING + clamp01(note.nx) * availW);
    note.y = Math.round(EDGE_PADDING + clamp01(note.ny) * availH);
  } else {
    clampNote(note, element);
    syncNoteNormalizedPosition(note, element);
  }
}

function renderNotes() {
  const activeNotes = notes.filter((note) => !note.archived);
  notesContainer.replaceChildren(...activeNotes.map(createNoteElement));
  updateEmptyState();
}

function getNoteTitle(note) {
  const title = note.title.trim();
  if (title) return title;
  const firstLine = note.content.trim().split(/\r?\n/, 1)[0].trim();
  if (firstLine) return firstLine;
  const firstCheck = note.checklist?.[0]?.text?.trim();
  return firstCheck || "ไม่มีหัวข้อ";
}

function getNoteChecklistSummary(note) {
  const items = Array.isArray(note.checklist) ? note.checklist : [];
  if (items.length === 0) return "";
  const doneCount = items.filter((item) => item.done).length;
  return `${doneCount}/${items.length}`;
}

function getNoteBubbleText(note) {
  const title = getNoteTitle(note);
  const progress = getNoteChecklistSummary(note);
  return progress ? `${title} (${progress})` : title;
}

function updateNoteSearchTabs() {
  const activeCount = notes.filter((note) => !note.archived).length;
  const archivedCount = notes.filter((note) => note.archived).length;
  noteSearchTabs?.querySelectorAll(".note-search-tab").forEach((tab) => {
    const isActive = tab.dataset.filter === noteSearchFilter;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    if (tab.dataset.filter === "active") tab.textContent = `บนบอร์ด (${activeCount})`;
    else tab.textContent = `เก็บในคลัง (${archivedCount})`;
  });
}

function renderNoteSearchResults() {
  updateNoteSearchTabs();
  const query = noteSearchInput.value.trim().toLocaleLowerCase();
  const isArchivedTab = noteSearchFilter === "archived";
  const pool = notes.filter((note) => Boolean(note.archived) === isArchivedTab);
  noteSearchResults.replaceChildren();

  const matches = query
    ? pool.filter((note) => {
        const checklistText = (note.checklist ?? []).map((item) => item.text).join("\n");
        return `${note.title}\n${note.content}\n${checklistText}`
          .toLocaleLowerCase()
          .includes(query);
      })
    : pool;

  if (!query) {
    noteSearchHint.textContent = pool.length
      ? isArchivedTab
        ? `โน้ตในคลังทั้งหมด ${pool.length} รายการ`
        : `โน้ตบนบอร์ดทั้งหมด ${pool.length} รายการ`
      : isArchivedTab
        ? "ยังไม่มีโน้ตที่เก็บเข้าคลัง"
        : "ยังไม่มีโน้ตบนบอร์ด";
  } else {
    noteSearchHint.textContent = matches.length
      ? `พบ ${matches.length} รายการ`
      : "ไม่พบโน้ตที่ตรงกับคำค้น";
  }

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
      title.textContent = getNoteBubbleText(note);
      const excerpt = document.createElement("span");
      const content = note.content.trim().replace(/\s+/g, " ");
      const checklistPreview = (note.checklist ?? [])
        .map((c) => `${c.done ? "✓" : "○"} ${c.text}`)
        .join(" · ");
      const previewSource = content || checklistPreview;
      const contentMatch = query ? previewSource.toLocaleLowerCase().indexOf(query) : -1;
      const excerptStart = contentMatch > 40 ? contentMatch - 40 : 0;
      const excerptEnd = Math.min(previewSource.length, excerptStart + 110);
      excerpt.textContent = previewSource
        ? `${excerptStart > 0 ? "…" : ""}${previewSource.slice(excerptStart, excerptEnd)}${excerptEnd < previewSource.length ? "…" : ""}`
        : "เปิดโน้ตนี้เพื่อดูรายละเอียด";

      button.append(title, excerpt);
      item.append(button);

      if (note.archived) {
        const restoreBtn = document.createElement("button");
        restoreBtn.type = "button";
        restoreBtn.className = "note-search-restore-button";
        restoreBtn.dataset.restoreNoteId = note.id;
        restoreBtn.textContent = "นำกลับ";
        restoreBtn.setAttribute("aria-label", `นำโน้ต ${getNoteTitle(note)} กลับขึ้นบอร์ด`);
        item.append(restoreBtn);
      }
      return item;
    }),
  );
}

function openNoteSearch(filter = "active") {
  if (noteSearchDialog.open) return;
  noteSearchFilter = filter === "archived" ? "archived" : "active";
  noteSearchInput.value = "";
  renderNoteSearchResults();
  noteSearchDialog.showModal();
  noteSearchInput.focus();
}

function focusSearchResult(note) {
  if (note.archived) {
    openNoteEditor(note.id, false);
    return;
  }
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
  titleBubble.textContent = getNoteBubbleText(note);
  titleBubble.setAttribute("aria-hidden", "true");
  element.addEventListener("pointerenter", () => element.classList.add("is-title-hovered"));
  element.addEventListener("pointerleave", () => element.classList.remove("is-title-hovered"));
  element.addEventListener("focusin", () => element.classList.add("is-title-focused"));
  element.addEventListener("focusout", () => element.classList.remove("is-title-focused"));

  const grip = document.createElement("div");
  grip.className = "note-grip";
  grip.setAttribute("aria-hidden", "true");
  grip.title = "ลากเพื่อย้ายโน้ต";

  const openButton = document.createElement("button");
  openButton.className = "note-open-button";
  openButton.type = "button";
  openButton.setAttribute(
    "aria-label",
    `เปิดโน้ต: ${getNoteBubbleText(note)} — ลากเพื่อย้าย หรือกด Delete เพื่อลบ`,
  );
  openButton.addEventListener("click", () => {
    if (performance.now() < noteJustDraggedUntil) {
      noteJustDraggedUntil = 0;
      return;
    }
    openNoteEditor(note.id);
  });
  openButton.addEventListener("keydown", (event) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      if (isLayoutLocked()) return;
      event.preventDefault();
      deleteNote(note.id);
    }
  });

  const paper = new Image();
  paper.className = "note-prop-image";
  paper.src = `${PROP_ASSET_PATH}/${style.propId}.png`;
  paper.alt = "";
  paper.draggable = false;
  openButton.append(paper);

  element.addEventListener("pointerdown", (event) => startDragging(event, note, element));
  element.append(titleBubble, grip, openButton);
  return element;
}

function startDragging(event, note, element) {
  if (event.button !== 0 || isLayoutLocked()) return;

  const boardRect = board.getBoundingClientRect();
  const pointerOffsetX = event.clientX - boardRect.left - note.x;
  const pointerOffsetY = event.clientY - boardRect.top - note.y;
  const startX = event.clientX;
  const startY = event.clientY;
  let didDrag = false;

  function moveNote(moveEvent) {
    if (moveEvent.pointerId !== event.pointerId) return;
    if (!didDrag) {
      if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < NOTE_DRAG_START) {
        return;
      }
      didDrag = true;
      element.classList.add("is-dragging");
      board.classList.add("is-note-dragging");
      scene.classList.add("is-dragging-active");
      note.zIndex = ++topZIndex;
      element.style.zIndex = String(note.zIndex);
      try {
        element.setPointerCapture?.(event.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable.
      }
    }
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
    scene.classList.remove("is-dragging-active", "is-delete-target");

    if (!didDrag) return;
    noteJustDraggedUntil = performance.now() + 350;

    if (upEvent.type !== "pointercancel" && isUnderDesk(upEvent.clientX, upEvent.clientY)) {
      deleteNote(note.id);
      return;
    }

    clampNote(note, element);
    syncNoteNormalizedPosition(note, element);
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
    const snapshot = {
      ...deletedNote,
      checklist: (deletedNote.checklist ?? []).map((item) => ({ ...item })),
    };
    showStatus("จบไปแล้วอีก 1 งาน เก่งมาก", () => restoreNote(snapshot));
  }
}

function restoreNote(note) {
  if (notes.some((item) => item.id === note.id)) return;
  notes.push({ ...note, zIndex: ++topZIndex });
  renderNotes();
  if (normalizeNotePositions()) showStatus("กู้คืนโน้ตแล้ว");
}

function setNoteArchived(noteId, archived) {
  const target = notes.find((note) => note.id === noteId);
  if (!target) return;
  const previousArchived = Boolean(target.archived);
  if (previousArchived === archived) return;

  target.archived = archived;
  if (!archived) target.zIndex = ++topZIndex;
  renderNotes();
  normalizeNotePositions(false);
  if (saveNotes()) {
    showStatus(
      archived ? "เก็บโน้ตเข้าคลังแล้ว" : "นำโน้ตกลับขึ้นบอร์ดแล้ว",
      () => setNoteArchived(noteId, previousArchived),
    );
  }
}

function normalizeNotePositions(persist = true) {
  const { width, height } = getBoardSize();
  if (width <= 0 || height <= 0) return true;
  notes.forEach((note) => {
    if (note.archived) return;
    const element = notesContainer.querySelector(`[data-note-id="${CSS.escape(note.id)}"]`);
    if (element) {
      applyNoteResponsivePosition(note, element);
      element.style.left = `${note.x}px`;
      element.style.top = `${note.y}px`;
    }
  });
  return persist ? saveNotes() : true;
}

function renderNoteChecklist() {
  const doneCount = draftChecklist.filter((item) => item.done).length;
  noteChecklistProgress.textContent = draftChecklist.length
    ? `${doneCount}/${draftChecklist.length} เสร็จแล้ว`
    : "";

  noteChecklistList.replaceChildren(
    ...draftChecklist.map((item) => {
      const li = document.createElement("li");
      li.className = "note-checklist-item";
      if (item.done) li.classList.add("is-done");

      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = item.done;
      checkbox.dataset.checkId = item.id;

      const text = document.createElement("span");
      text.textContent = item.text;
      label.append(checkbox, text);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "note-checklist-remove";
      removeBtn.dataset.removeCheckId = item.id;
      removeBtn.setAttribute("aria-label", `ลบรายการ ${item.text}`);
      removeBtn.textContent = "×";

      li.append(label, removeBtn);
      return li;
    }),
  );
}

function addDraftChecklistItem() {
  const text = noteChecklistInput.value.trim().slice(0, 80);
  if (!text) {
    noteChecklistInput.focus();
    return;
  }
  draftChecklist.push({ id: crypto.randomUUID(), text, done: false });
  noteChecklistInput.value = "";
  renderNoteChecklist();
  noteChecklistInput.focus();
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
  if (noteDialog.open) return;
  const note = notes.find((item) => item.id === noteId);
  if (!note) return;

  activeNoteId = noteId;
  isCreatingNote = creating;
  draftStyleId = note.styleId;
  draftChecklist = (note.checklist ?? []).map((item) => ({ ...item }));
  noteEditorTitle.value = note.title;
  noteEditorText.value = note.content;
  noteChecklistInput.value = "";
  archiveNoteButton.hidden = creating;
  deleteNoteButton.hidden = creating;
  noteSaveHint.hidden = !creating;
  if (!creating) {
    archiveNoteButton.textContent = note.archived ? "นำกลับขึ้นบอร์ด" : "เก็บเข้าคลัง";
  }
  renderNoteChecklist();
  renderNoteStyleOptions();
  updateNoteStyle(draftStyleId);
  noteDialog.showModal();
  (creating ? noteEditorTitle : noteEditorText).focus();
}

function commitDraftToNote(editedNote) {
  const pendingCheckText = noteChecklistInput.value.trim().slice(0, 80);
  if (pendingCheckText) {
    draftChecklist.push({ id: crypto.randomUUID(), text: pendingCheckText, done: false });
    noteChecklistInput.value = "";
  }
  editedNote.title = noteEditorTitle.value.trim();
  editedNote.content = noteEditorText.value;
  editedNote.styleId = draftStyleId;
  editedNote.checklist = draftChecklist.map((item) => ({ ...item }));
}

function closeNoteEditor(saved) {
  if (activeNoteId === null) return;

  const noteId = activeNoteId;
  const editedNote = notes.find((note) => note.id === activeNoteId);
  const wasCreating = isCreatingNote;
  if (saved && editedNote) {
    commitDraftToNote(editedNote);
  } else if (wasCreating) {
    notes = notes.filter((note) => note.id !== activeNoteId);
  }

  activeNoteId = null;
  isCreatingNote = false;
  draftChecklist = [];
  noteDialog.close();
  renderNotes();
  normalizeNotePositions();

  if (saved && editedNote && !editedNote.archived) {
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
  const activeCount = notes.filter((note) => !note.archived).length;
  const position = getNotePosition(activeCount);
  const sourceStyle = NOTE_STYLES.find((style) => style.propId === event.detail?.propId);
  const note = {
    id: crypto.randomUUID(),
    title: "",
    content: "",
    styleId: sourceStyle?.id ?? NOTE_STYLES[Math.floor(Math.random() * NOTE_STYLES.length)].id,
    ...position,
    nx: null,
    ny: null,
    zIndex: ++topZIndex,
    checklist: [],
    archived: false,
  };

  notes.push(note);
  openNoteEditor(note.id, true);
}

initializeBrandCopyVisibility();
initializeLayoutLocked();
initializeSceneMode();
initializeAmbientSound();
initializeFocusSoundPreference();
openWorkspaceMenuButton.addEventListener("click", openWorkspaceMenu);
openStarterPresetsButton?.addEventListener("click", () => {
  openWorkspaceMenu();
  window.requestAnimationFrame(() => {
    workspacePresetsSection?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
});
document.querySelector("#close-workspace-menu").addEventListener("click", closeWorkspaceMenu);
document.querySelectorAll("[data-scene-option]").forEach((button) => {
  button.addEventListener("click", () => setSceneMode(button.dataset.sceneOption));
});
lockWorkspaceLayoutToggle?.addEventListener("change", () => {
  const locked = lockWorkspaceLayoutToggle.checked;
  applyLayoutLocked(locked);
  try {
    if (locked) localStorage.setItem(WORKSPACE_LOCKED_KEY, "true");
    else localStorage.removeItem(WORKSPACE_LOCKED_KEY);
    setWorkspaceMenuStatus(
      locked ? "ล็อกการจัดวางทั้งโต๊ะแล้ว" : "ปลดล็อกการจัดวางแล้ว",
    );
  } catch (error) {
    console.error("Could not save layout lock preference.", error);
    setWorkspaceMenuStatus("บันทึกสถานะการล็อกโต๊ะไม่สำเร็จ");
  }
});
ambientSoundToggle?.addEventListener("change", () => {
  const enabled = ambientSoundToggle.checked;
  ambientSound.setEnabled(enabled, true);
  try {
    localStorage.setItem(AMBIENT_SOUND_ENABLED_KEY, String(enabled));
    setWorkspaceMenuStatus(
      enabled ? "เปิดเสียงบรรยากาศแล้ว" : "ปิดเสียงบรรยากาศแล้ว",
    );
  } catch {
    // Ignore storage errors.
  }
});
ambientSoundVolumeInput?.addEventListener("input", () => {
  const percent = Math.min(100, Math.max(0, Number(ambientSoundVolumeInput.value) || 0));
  if (ambientSoundVolumeValue) ambientSoundVolumeValue.textContent = `${percent}%`;
  ambientSound.setVolume(percent / 100);
  try {
    localStorage.setItem(AMBIENT_SOUND_VOLUME_KEY, String(percent));
  } catch {
    // Ignore storage errors.
  }
});
workspacePresetGrid?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-desk-preset]");
  if (!button) return;
  requestDeskPreset(button.dataset.deskPreset);
});
document.querySelector("#confirm-desk-preset")?.addEventListener("click", () => {
  if (!pendingDeskPresetId) return;
  applyDeskPreset(pendingDeskPresetId);
});
document.querySelector("#cancel-desk-preset")?.addEventListener("click", () => {
  if (presetConfirmation) presetConfirmation.hidden = true;
  pendingDeskPresetId = null;
  setWorkspaceMenuStatus("");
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
  let calendarSaved = true;
  if (pendingWorkspaceBackup.calendarEvents) {
    const previousCalendarEvents = calendarEvents;
    calendarEvents = pendingWorkspaceBackup.calendarEvents;
    calendarSaved = saveCalendarEvents();
    if (!calendarSaved) calendarEvents = previousCalendarEvents;
  }
  resetWorkspaceMenuConfirmations();
  setWorkspaceMenuStatus(
    calendarSaved
      ? "กู้คืนโต๊ะทำงานแล้ว"
      : "กู้คืนโน้ตและพร็อพแล้ว แต่บันทึกนัดหมายปฏิทินไม่สำเร็จ",
  );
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
document.querySelector("#open-tutorial")?.addEventListener("click", closeWorkspaceMenuForAction);
document.querySelector("#open-install-guide")?.addEventListener("click", closeWorkspaceMenuForAction);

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
    const dayItems = calendarEvents[key] ?? [];
    const isOutside = cellDate.getMonth() !== calendarViewMonth;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    if (isOutside) button.classList.add("is-outside");
    if (key === todayKey) button.classList.add("is-today");
    if (key === calendarSelectedDateKey) button.classList.add("is-selected");
    if (dayItems.length > 0) {
      button.classList.add("has-event");
      if (dayItems.every((item) => item.done)) button.classList.add("is-all-done");
    }
    button.dataset.dateKey = key;
    button.textContent = String(cellDate.getDate());
    button.setAttribute(
      "aria-label",
      `${cellDate.getDate()} ${THAI_MONTHS_FULL[cellDate.getMonth()]} ${cellDate.getFullYear() + 543}${dayItems.length ? ` — ${dayItems.length} รายการ` : ""}`,
    );
    button.setAttribute("aria-pressed", String(key === calendarSelectedDateKey));
    cells.push(button);
  }
  calendarGrid.replaceChildren(...cells);

  calendarSelectedLabel.textContent = formatThaiDateLabel(calendarSelectedDateKey);
  const selectedItems = calendarEvents[calendarSelectedDateKey] ?? [];
  calendarDeleteEventButton.hidden = selectedItems.length === 0;

  if (selectedItems.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "calendar-event-empty";
    emptyItem.textContent = "ยังไม่มีนัดหมายในวันนี้";
    calendarEventList.replaceChildren(emptyItem);
  } else {
    calendarEventList.replaceChildren(
      ...selectedItems.map((item) => {
        const li = document.createElement("li");
        li.className = "calendar-event-item";
        if (item.done) li.classList.add("is-done");

        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = item.done;
        checkbox.dataset.eventId = item.id;

        const text = document.createElement("span");
        text.textContent = item.text;
        label.append(checkbox, text);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "calendar-event-remove";
        removeBtn.dataset.removeEventId = item.id;
        removeBtn.setAttribute("aria-label", `ลบรายการ ${item.text}`);
        removeBtn.textContent = "×";

        li.append(label, removeBtn);
        return li;
      }),
    );
  }
}

function openCalendarDialog(event) {
  const { propId } = event.detail ?? {};
  if (typeof propId !== "string" || calendarDialog.open) return;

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
  if (typeof propId !== "string" || photoFrameDialog.open) return;

  activePhotoPropId = propId;
  photoFrameReturnFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  draftPhotoDataUrl = isValidPhotoDataUrl(photoDataUrl) ? photoDataUrl : "";
  draftPhotoSourceImage = null;
  photoFramePixelateToggle.checked = photoPixelate !== false;
  photoFrameCaptionInput.value = typeof photoCaption === "string" ? photoCaption : "";
  photoFrameFileInput.value = "";
  updatePhotoFramePreview();

  photoFrameDialog.showModal();
  document.querySelector("#choose-photo-frame-file").focus();

  if (draftPhotoDataUrl) {
    const initialDataUrl = draftPhotoDataUrl;
    try {
      const loadedImage = await loadImageElement(initialDataUrl);
      if (activePhotoPropId === propId && draftPhotoDataUrl === initialDataUrl && !draftPhotoSourceImage) {
        draftPhotoSourceImage = loadedImage;
      }
    } catch {
      if (activePhotoPropId === propId) draftPhotoSourceImage = null;
    }
  }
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
focusTimerPresets?.addEventListener("click", (event) => {
  const button = event.target.closest(".focus-preset-btn");
  if (!button) return;
  selectFocusPreset(Number(button.dataset.minutes), button.dataset.mode || "focus");
});
focusTimerSoundToggle?.addEventListener("change", () => {
  const enabled = focusTimerSoundToggle.checked;
  if (enabled) primeFocusAudio();
  try {
    localStorage.setItem(FOCUS_SOUND_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors.
  }
});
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
clearVideoButton?.addEventListener("click", () => {
  if (!activeVideoPropId) return;
  document.dispatchEvent(
    new CustomEvent("morningnote:update-prop-video", {
      detail: { propId: activeVideoPropId, videoUrl: "", videoId: "" },
    }),
  );
  videoDialog.close();
  showStatus("ปิดคลิปบนจอคอมแล้ว");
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
addNoteChecklistButton?.addEventListener("click", addDraftChecklistItem);
noteChecklistInput?.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  addDraftChecklistItem();
});
noteChecklistList?.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[type="checkbox"][data-check-id]');
  if (!checkbox) return;
  const item = draftChecklist.find((entry) => entry.id === checkbox.dataset.checkId);
  if (!item) return;
  item.done = checkbox.checked;
  renderNoteChecklist();
});
noteChecklistList?.addEventListener("click", (event) => {
  const removeBtn = event.target.closest("[data-remove-check-id]");
  if (!removeBtn) return;
  draftChecklist = draftChecklist.filter((entry) => entry.id !== removeBtn.dataset.removeCheckId);
  renderNoteChecklist();
});
archiveNoteButton?.addEventListener("click", () => {
  if (activeNoteId === null || isCreatingNote) return;
  const noteId = activeNoteId;
  const editedNote = notes.find((note) => note.id === noteId);
  if (!editedNote) return;
  commitDraftToNote(editedNote);
  const nextArchived = !editedNote.archived;
  activeNoteId = null;
  isCreatingNote = false;
  draftChecklist = [];
  noteDialog.close();
  setNoteArchived(noteId, nextArchived);
  editorReturnFocus = null;
});
deleteNoteButton?.addEventListener("click", () => {
  if (activeNoteId === null || isCreatingNote) return;
  const noteId = activeNoteId;
  activeNoteId = null;
  isCreatingNote = false;
  draftChecklist = [];
  noteDialog.close();
  deleteNote(noteId);
  editorReturnFocus = null;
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
window.addEventListener("resize", () => {
  if (notes.length > 0) normalizeNotePositions();
});

noteSearchButton.addEventListener("click", () => openNoteSearch("active"));
document.querySelector("#close-note-search").addEventListener("click", () => noteSearchDialog.close());
noteSearchTabs?.addEventListener("click", (event) => {
  const tab = event.target.closest(".note-search-tab");
  if (!tab) return;
  noteSearchFilter = tab.dataset.filter === "archived" ? "archived" : "active";
  renderNoteSearchResults();
});
noteSearchInput.addEventListener("input", renderNoteSearchResults);
noteSearchResults.addEventListener("click", (event) => {
  const restoreBtn = event.target.closest("[data-restore-note-id]");
  if (restoreBtn) {
    const noteId = restoreBtn.dataset.restoreNoteId;
    setNoteArchived(noteId, false);
    renderNoteSearchResults();
    return;
  }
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
calendarEventList?.addEventListener("change", (event) => {
  const checkbox = event.target.closest('input[type="checkbox"][data-event-id]');
  if (!checkbox) return;
  const items = calendarEvents[calendarSelectedDateKey];
  if (!Array.isArray(items)) return;
  const item = items.find((entry) => entry.id === checkbox.dataset.eventId);
  if (!item) return;
  item.done = checkbox.checked;
  if (saveCalendarEvents()) renderCalendarDialog();
});
calendarEventList?.addEventListener("click", (event) => {
  const removeBtn = event.target.closest("[data-remove-event-id]");
  if (!removeBtn) return;
  const items = calendarEvents[calendarSelectedDateKey];
  if (!Array.isArray(items)) return;
  const nextItems = items.filter((entry) => entry.id !== removeBtn.dataset.removeEventId);
  if (nextItems.length > 0) calendarEvents[calendarSelectedDateKey] = nextItems;
  else delete calendarEvents[calendarSelectedDateKey];
  if (saveCalendarEvents()) {
    renderCalendarDialog();
    showStatus("ลบรายการในปฏิทินแล้ว");
  }
});
calendarEventForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = calendarEventInput.value.trim().slice(0, 80);
  if (!text) {
    calendarEventInput.focus();
    return;
  }
  if (!Array.isArray(calendarEvents[calendarSelectedDateKey])) {
    calendarEvents[calendarSelectedDateKey] = [];
  }
  calendarEvents[calendarSelectedDateKey].push({
    id: crypto.randomUUID(),
    text,
    done: false,
  });
  calendarEventInput.value = "";
  if (saveCalendarEvents()) {
    renderCalendarDialog();
    calendarEventInput.focus();
    showStatus("เพิ่มนัดหมายในปฏิทินแล้ว");
  }
});
calendarDeleteEventButton.addEventListener("click", () => {
  delete calendarEvents[calendarSelectedDateKey];
  if (saveCalendarEvents()) {
    renderCalendarDialog();
    showStatus("ล้างรายการวันนั้นแล้ว");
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
  const detail = {
    propId: activePhotoPropId,
    photoDataUrl: draftPhotoDataUrl,
    photoPixelate: photoFramePixelateToggle.checked,
    photoCaption: photoFrameCaptionInput.value.trim(),
    saved: false,
  };
  document.dispatchEvent(new CustomEvent("morningnote:update-prop-photo", { detail }));
  photoFrameDialog.close();
  if (detail.saved) {
    showStatus(draftPhotoDataUrl ? "อัปเดตภาพในกรอบรูปแล้ว" : "รีเซ็ตกรอบรูปเป็นภาพเริ่มต้นแล้ว");
  }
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