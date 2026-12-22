// ระบบพร็อพตกแต่ง — วางของลงในฉาก ลากย้าย ย่อ/ขยาย พลิก และลบได้
// ใช้ตัวแปรจาก app.js: showStatus, isUnderDesk
(() => {
  const STORAGE = "morningnote.props.v1";
  const MIN_SCALE = 0.05;
  const MAX_SCALE = 5;
  const MIN_VISIBLE = 24;
  const DRAG_START = 6;
  const CAT_MOOD_MIN_INTERVAL = 25_000;
  const CAT_MOOD_MAX_INTERVAL = 35_000;
  const CAT_MOOD_MIN_DURATION = 3_000;
  const CAT_MOOD_MAX_DURATION = 5_000;
  const CAT_REMINDER_DURATION = 60_000;
  const CALENDAR_REMINDER_INTERVAL = 60_000;
  const CALENDAR_REMINDER_DURATION = 8_000;
  const NOTE_PROP_IDS = new Set(["sticky-yellow", "paper-note", "sticky-smile", "sticky-heart"]);
  const SYSTEM_PROP_IDS = new Set(["clock", "calendar", "photo-frame", "monitor"]);
  const THAI_MONTHS_SHORT = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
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
  const THAI_WEEKDAYS_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  const CALENDAR_WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  const MAX_PHOTO_DATA_URL_LENGTH = 500_000;
  const CAT_MOODS = [
    { text: "เมี๊ยว~~", isHeart: false },
    { text: "💖", isHeart: true },
    { text: "สู้ๆ น้าา", isHeart: false },
  ];
  const PROP_ADDED_MESSAGES = [
    (name) => `เอา ${name} มาทำอะยั๊ยหย๋อออ`,
    (name) => `เอา ${name} ออกมาด้วย เลือกได้ดี`,
    (name) => `หยิบ ${name} ออกมา ระวังทำหายน้าาา`,
    (name) => `ว้าว มี ${name} เพิ่มแล้ว มุมนี้ครบเครื่องเลย!`,
  ];
  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const isYouTubeVideoId = (value) => typeof value === "string" && /^[\w-]{11}$/.test(value);
  const isValidPhotoDataUrl = (value) =>
    typeof value === "string" &&
    value.length <= MAX_PHOTO_DATA_URL_LENGTH &&
    /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value);
  const propImageSource = (id) => {
    const definition = PROP_CATALOG.find((item) => item.id === id);
    const assetId = definition?.asset ?? id;
    return `${PROP_ASSET_PATH}/${assetId}.png${id === "monitor" ? "?v=2" : ""}`;
  };

  function getSavedVideoId(videoUrl) {
    if (typeof videoUrl !== "string") return "";
    return videoUrl.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1] ?? "";
  }

  const catalog = new Map(PROP_CATALOG.map((d) => [d.id, d]));
  const compactLandscape = window.matchMedia(
    "(orientation: landscape) and (max-width: 950px) and (max-height: 600px) and (pointer: coarse)",
  );
  const compactWorkspace = window.matchMedia(
    "(max-width: 950px) and (orientation: portrait) and (pointer: coarse), (orientation: landscape) and (max-width: 950px) and (max-height: 600px) and (pointer: coarse)",
  );
  const compactPortrait = window.matchMedia(
    "(max-width: 950px) and (orientation: portrait) and (pointer: coarse)",
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const frameCache = new Map();
  const animState = new WeakMap();

  function framesFor(def) {
    if (!frameCache.has(def.id)) {
      const count = Math.max(...def.anim.steps.map(([frame]) => frame)) + 1;
      frameCache.set(
        def.id,
        Array.from({ length: count }, (_, index) => {
          const image = new Image();
          image.src = `${PROP_ASSET_PATH}/${def.id}-f${index}.png`;
          return image;
        }),
      );
    }

    return frameCache.get(def.id);
  }

  function startAnimation(image, def) {
    image.dataset.anim = def.id;
    if (reduceMotion.matches) {
      animState.set(image, { step: -1, next: Infinity });
      return;
    }

    const frames = framesFor(def);
    const step = randomInt(0, def.anim.steps.length - 1);
    const [frame, hold] = def.anim.steps[step];
    image.src = frames[frame].src;
    animState.set(image, { step, next: performance.now() + hold });
  }

  window.setInterval(() => {
    if (document.hidden) return;

    const now = performance.now();
    layer.querySelectorAll("img[data-anim]").forEach((image) => {
      const state = animState.get(image);
      const def = catalog.get(image.dataset.anim);
      if (!state || !def?.anim) return;

      if (reduceMotion.matches) {
        if (state.step >= 0) {
          state.step = -1;
          image.src = propImageSource(def.id);
          state.next = Infinity;
        }
        return;
      }

      if (state.step < 0) {
        state.step = 0;
        const [frame, hold] = def.anim.steps[0];
        image.src = framesFor(def)[frame].src;
        state.next = now + hold;
        return;
      }

      if (now < state.next) return;

      state.step = (state.step + 1) % def.anim.steps.length;
      const [frame, hold] = def.anim.steps[state.step];
      image.src = framesFor(def)[frame].src;
      state.next = now + hold;
    });
  }, 40);

  const scene = document.querySelector("#board");
  const layer = document.querySelector("#props");
  const toggle = document.querySelector("#toggle-decor");
  const dock = document.querySelector("#prop-dock");
  const tabsEl = document.querySelector("#dock-tabs");
  const itemsEl = document.querySelector("#dock-items");
  const featuredItemsEl = document.querySelector("#featured-props");
  const standardItemsEl = document.querySelector("#standard-props");
  const captureButton = document.querySelector("#capture-workspace");
  const closeBtn = document.querySelector("#dock-close");
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const minScale = () => MIN_SCALE;
  const isLayoutLocked = () => document.body.classList.contains("is-layout-locked");
  const isPropLocked = (p) => Boolean(p?.locked) || isLayoutLocked();
  let focusTimerDisplay = null;
  let clockDisplayTimeout = 0;
  let calendarRefreshTimeout = 0;
  let calendarTodayEvent = {
    hasTodayEvent: false,
    hasPendingTodayEvent: false,
    todayText: "",
    eventDates: new Set(),
  };

  function formatClockTime(date) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
  }

  function renderCalendarDisplay(prop, now = new Date()) {
    const display = prop.querySelector(".prop-calendar-display");
    if (!display) return;
    const monthText = `${THAI_MONTHS_SHORT[now.getMonth()]} ${now.getFullYear() + 543}`;
    const fullMonthText = THAI_MONTHS_FULL[now.getMonth()];
    const weekdayText = THAI_WEEKDAYS_SHORT[now.getDay()];
    const firstWeekday = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const weekCount = Math.ceil((firstWeekday + daysInMonth) / 7);
    const monthDays = display.querySelector(".prop-calendar-dates");

    display.querySelector(".prop-calendar-month").textContent = monthText;
    display.querySelector(".prop-calendar-weekdays").replaceChildren(
      ...CALENDAR_WEEKDAYS.map((day) => {
        const label = document.createElement("span");
        label.textContent = day;
        return label;
      }),
    );
    const year = now.getFullYear();
    const monthPrefix = `${year}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    monthDays.style.setProperty("--calendar-weeks", String(weekCount));
    monthDays.replaceChildren(
      ...Array.from({ length: weekCount * 7 }, (_, index) => {
        const day = index - firstWeekday + 1;
        const cell = document.createElement("span");
        if (day > 0 && day <= daysInMonth) {
          cell.textContent = String(day);
          const dateKey = `${monthPrefix}-${String(day).padStart(2, "0")}`;
          if (day === now.getDate()) cell.classList.add("is-today");
          if (
            calendarTodayEvent.eventDates.has(dateKey) ||
            (day === now.getDate() && calendarTodayEvent.hasTodayEvent)
          ) {
            cell.classList.add("has-event");
          }
        }
        return cell;
      }),
    );
    const bubble = prop.querySelector(".prop-calendar-bubble");
    if (bubble) {
      const dateText = `วันที่ ${now.getDate()} ${fullMonthText} ${now.getFullYear() + 543}`;
      if (!calendarTodayEvent.hasPendingTodayEvent) {
        bubble.classList.remove("is-reminder", "is-visible");
      }
      bubble.textContent =
        bubble.classList.contains("is-reminder") && calendarTodayEvent.hasPendingTodayEvent
          ? `🔔 แจ้งเตือนนัดหมายวันนี้\n${calendarTodayEvent.todayText}`
          : calendarTodayEvent.hasTodayEvent
            ? `${dateText}\n${calendarTodayEvent.todayText}`
            : `${dateText}\nคุณยังไม่มีนัดหมายใดๆ`;
    }

    const name = catalog.get(prop.dataset.type).name;
    const eventSuffix = calendarTodayEvent.todayText
      ? ` — นัดหมายวันนี้: ${calendarTodayEvent.todayText}`
      : "";
    prop.setAttribute(
      "aria-label",
      `${name} — วัน${weekdayText} ${now.getDate()} ${monthText}${eventSuffix} คลิกเพื่อเปิดปฏิทิน ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
    );
  }

  function updateCalendarDisplays() {
    const now = new Date();
    layer.querySelectorAll(".prop[data-type='calendar']").forEach((prop) => {
      renderCalendarDisplay(prop, now);
    });

    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    window.clearTimeout(calendarRefreshTimeout);
    calendarRefreshTimeout = window.setTimeout(() => {
      document.dispatchEvent(new CustomEvent("morningnote:request-calendar-events"));
    }, Math.max(1000, nextMidnight - now));
  }

  function scheduleCalendarReminder(prop) {
    function remind() {
      if (!prop.isConnected) return;
      const bubble = prop.querySelector(".prop-calendar-bubble");
      if (bubble && calendarTodayEvent.hasPendingTodayEvent) {
        bubble.classList.add("is-reminder", "is-visible");
        renderCalendarDisplay(prop);
        window.setTimeout(() => {
          if (!prop.isConnected) return;
          bubble.classList.remove("is-reminder", "is-visible");
          renderCalendarDisplay(prop);
        }, CALENDAR_REMINDER_DURATION);
      }
      window.setTimeout(remind, CALENDAR_REMINDER_INTERVAL);
    }

    window.setTimeout(remind, CALENDAR_REMINDER_INTERVAL);
  }

  function updateClockDisplays() {
    const now = new Date();
    const time = focusTimerDisplay ?? formatClockTime(now);
    layer.querySelectorAll(".prop-clock-display").forEach((display) => {
      display.textContent = time;
      if (focusTimerDisplay === null) display.dateTime = now.toISOString();
      else display.removeAttribute("datetime");
      display.setAttribute(
        "aria-label",
        focusTimerDisplay === null ? `เวลาปัจจุบัน ${time}` : `ตัวจับเวลาโฟกัส ${time}`,
      );
      const prop = display.closest(".prop");
      const name = catalog.get(prop.dataset.type).name;
      prop.setAttribute(
        "aria-label",
        `${name} — ${focusTimerDisplay === null ? "เวลา" : "ตัวจับเวลาโฟกัส"} ${time} คลิกเพื่อเปิดตัวจับเวลา ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
      );
    });

    const millisecondsUntilNextMinute =
      60_000 - (now.getSeconds() * 1_000 + now.getMilliseconds());
    window.clearTimeout(clockDisplayTimeout);
    clockDisplayTimeout = window.setTimeout(updateClockDisplays, millisecondsUntilNextMinute);
  }

  function requestNoteFromProp(propId) {
    document.dispatchEvent(
      new CustomEvent("morningnote:create-note", { detail: { propId } }),
    );
  }

  function requestPlayerFromProp(prop) {
    document.dispatchEvent(
      new CustomEvent("morningnote:open-player", {
        detail: { propId: prop.id, videoUrl: prop.videoUrl },
      }),
    );
  }

  function requestFocusTimer(prop) {
    document.dispatchEvent(
      new CustomEvent("morningnote:open-focus-timer", {
        detail: { propId: prop.id },
      }),
    );
  }

  function requestCalendarFromProp(prop) {
    document.dispatchEvent(
      new CustomEvent("morningnote:open-calendar", {
        detail: { propId: prop.id },
      }),
    );
  }

  function requestPhotoFrameFromProp(prop) {
    document.dispatchEvent(
      new CustomEvent("morningnote:open-photo-frame", {
        detail: {
          propId: prop.id,
          photoDataUrl: prop.photoDataUrl ?? "",
          photoPixelate: prop.photoPixelate !== false,
          photoCaption: prop.photoCaption ?? "",
        },
      }),
    );
  }

  document.addEventListener("morningnote:focus-timer-display", (event) => {
    const { display } = event.detail ?? {};
    focusTimerDisplay = typeof display === "string" ? display : null;
    updateClockDisplays();
  });

  document.addEventListener("morningnote:calendar-events-updated", (event) => {
    const { hasTodayEvent, hasPendingTodayEvent, todayText, eventDates } = event.detail ?? {};
    calendarTodayEvent = {
      hasTodayEvent: Boolean(hasTodayEvent),
      hasPendingTodayEvent:
        hasPendingTodayEvent !== undefined ? Boolean(hasPendingTodayEvent) : Boolean(hasTodayEvent),
      todayText: typeof todayText === "string" ? todayText : "",
      eventDates: new Set(Array.isArray(eventDates) ? eventDates : []),
    };
    updateCalendarDisplays();
  });

  function getCatReminderMessage(now) {
    const time = formatClockTime(now);
    if (time === "11:30") return "ใกล้ได้พักแล้วสู้ๆ น้าา";
    if (time === "12:00") return "เที่ยงแล้ว พักงานแล้วไปกินข้าวนะ";
    if (time === "17:00") return "ตอนนี้เจ้าของเว็ปกำลังเลิกงานแล้ว 5555+";
    if (now.getMinutes() === 0) return `${time} แล้ว อย่าลืมพักสายตานะ`;
    return null;
  }

  function scheduleCatMood(el, bubble, speechState) {
    window.setTimeout(() => {
      if (!el.isConnected) return;

      if (Date.now() <= speechState.reminderUntil) {
        scheduleCatMood(el, bubble, speechState);
        return;
      }

      const mood = CAT_MOODS[randomInt(0, CAT_MOODS.length - 1)];
      bubble.textContent = mood.text;
      bubble.classList.toggle("is-heart", mood.isHeart);
      bubble.classList.add("is-visible");
      scheduleCatMood(el, bubble, speechState);

      window.setTimeout(() => {
        if (Date.now() >= speechState.reminderUntil) {
          bubble.classList.remove("is-visible");
        }
      }, randomInt(CAT_MOOD_MIN_DURATION, CAT_MOOD_MAX_DURATION));
    }, randomInt(CAT_MOOD_MIN_INTERVAL, CAT_MOOD_MAX_INTERVAL));
  }

  function scheduleCatReminders(el, bubble, speechState) {
    function checkReminder() {
      if (!el.isConnected) return;

      const now = new Date();
      const message = getCatReminderMessage(now);
      const reminderKey = [
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        formatClockTime(now),
      ].join("-");

      if (message && speechState.lastReminderKey !== reminderKey) {
        speechState.lastReminderKey = reminderKey;
        speechState.reminderUntil = Date.now() + CAT_REMINDER_DURATION;
        bubble.textContent = message;
        bubble.classList.remove("is-heart");
        bubble.classList.add("is-visible");

        window.setTimeout(() => {
          if (el.isConnected && speechState.lastReminderKey === reminderKey) {
            bubble.classList.remove("is-visible");
          }
        }, CAT_REMINDER_DURATION);
      }

      const nextHour = new Date(now);
      nextHour.setHours(now.getHours() + 1, 0, 0, 0);
      const nextBreak = new Date(now);
      nextBreak.setHours(11, 30, 0, 0);
      if (nextBreak <= now) nextBreak.setDate(nextBreak.getDate() + 1);
      const nextReminderAt = Math.min(nextHour.getTime(), nextBreak.getTime());

      window.setTimeout(checkReminder, Math.max(1, nextReminderAt - now.getTime()));
    }

    window.setTimeout(checkReminder, 0);
  }

  let props = load();
  let topZ = props.reduce((highest, p) => Math.max(highest, p.z), 0);
  let selectedId = null;
  let activeCategory = "all";
  let justDraggedUntil = 0;

  function isValid(p) {
    return (
      p !== null &&
      typeof p === "object" &&
      typeof p.id === "string" &&
      p.id.trim() !== "" &&
      catalog.has(p.type) &&
      [p.x, p.y, p.s, p.z].every(Number.isFinite) &&
      p.s > 0
    );
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw === null) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValid).map((p) => {
        const videoUrl = typeof p.videoUrl === "string" ? p.videoUrl : "";
        const videoId = isYouTubeVideoId(p.videoId) ? p.videoId : getSavedVideoId(videoUrl);
        const isPhotoFrame = p.type === "photo-frame";
        const photoDataUrl =
          isPhotoFrame && isValidPhotoDataUrl(p.photoDataUrl) ? p.photoDataUrl : "";
        return {
          id: p.id,
          type: p.type,
          x: p.x,
          y: p.y,
          nx: Number.isFinite(p.nx) ? p.nx : null,
          ny: Number.isFinite(p.ny) ? p.ny : null,
          ns: Number.isFinite(p.ns) && p.ns > 0 ? p.ns : null,
          s: clamp(p.s, minScale(), MAX_SCALE),
          z: Math.max(1, Math.floor(p.z)),
          flip: p.flip === true,
          locked: p.locked === true,
          videoUrl,
          videoId,
          photoDataUrl,
          photoPixelate: isPhotoFrame ? p.photoPixelate !== false : true,
          photoCaption:
            isPhotoFrame && typeof p.photoCaption === "string" ? p.photoCaption.slice(0, 40) : "",
        };
      });
    } catch (error) {
      console.error("Could not load props.", error);
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(props));
      return true;
    } catch (error) {
      console.error("Could not save props.", error);
      showStatus("บันทึกพร็อพไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
      return false;
    }
  }

  function sizeOf(p) {
    const def = catalog.get(p.type);
    return { w: Math.round(def.w * p.s), h: Math.round(def.h * p.s) };
  }

  function propBounds() {
    if (!compactWorkspace.matches) {
      return { left: 0, right: scene.clientWidth };
    }

    if (compactPortrait.matches) {
      return { left: 0, right: scene.clientWidth };
    }

    const artworkWidth = Math.min(scene.clientWidth, scene.clientHeight * (16 / 9));
    const left = (scene.clientWidth - artworkWidth) / 2;
    return { left, right: left + artworkWidth };
  }

  function syncSceneClipBounds() {
    if (!compactLandscape.matches) {
      scene.style.setProperty("--scene-art-inset-x", "0px");
      return;
    }
    const artworkWidth = Math.min(scene.clientWidth, scene.clientHeight * (16 / 9));
    const insetX = Math.max(0, (scene.clientWidth - artworkWidth) / 2);
    scene.style.setProperty("--scene-art-inset-x", `${insetX}px`);
  }

  function clampProp(p) {
    if (scene.clientWidth <= 0 || scene.clientHeight <= 0) return;
    const { w, h } = sizeOf(p);
    const visibleWidth = Math.min(MIN_VISIBLE, Math.max(8, Math.round(w * 0.25)));
    const visibleHeight = Math.min(MIN_VISIBLE, Math.max(8, Math.round(h * 0.25)));
    if (!compactWorkspace.matches) {
      p.x = clamp(p.x, visibleWidth - w, scene.clientWidth - visibleWidth);
      p.y = clamp(p.y, visibleHeight - h, scene.clientHeight - visibleHeight);
      return;
    }

    const bounds = propBounds();
    p.x = clamp(p.x, bounds.left + visibleWidth - w, bounds.right - visibleWidth);
    p.y = clamp(p.y, visibleHeight - h, scene.clientHeight - visibleHeight);
  }

  function syncPropNormalized(p) {
    if (scene.clientWidth <= 0 || scene.clientHeight <= 0) return;
    const bounds = propBounds();
    const boundsWidth = Math.max(1, bounds.right - bounds.left);
    const sceneHeight = scene.clientHeight;
    const { w, h } = sizeOf(p);
    p.nx = (p.x + w / 2 - bounds.left) / boundsWidth;
    p.ny = (p.y + h / 2) / sceneHeight;
    p.ns = p.s / sceneHeight;
  }

  function applyPropResponsive(p) {
    if (scene.clientWidth <= 0 || scene.clientHeight <= 0) return;
    if (Number.isFinite(p.nx) && Number.isFinite(p.ny) && Number.isFinite(p.ns) && p.ns > 0) {
      const bounds = propBounds();
      const boundsWidth = Math.max(1, bounds.right - bounds.left);
      const sceneHeight = scene.clientHeight;
      p.s = clamp(Math.round(p.ns * sceneHeight * 1000) / 1000, minScale(), MAX_SCALE);
      const { w, h } = sizeOf(p);
      p.x = Math.round(bounds.left + p.nx * boundsWidth - w / 2);
      p.y = Math.round(p.ny * sceneHeight - h / 2);
      clampProp(p);
    } else {
      clampProp(p);
      syncPropNormalized(p);
    }
  }

  function apply(p, el) {
    const { w, h } = sizeOf(p);
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.zIndex = String(p.z);
    el.classList.toggle("is-flipped", p.flip);
    el.classList.toggle("is-locked", p.locked === true);
    el.classList.toggle("tools-below", p.y < 48);
    const lockBtn = el.querySelector('[data-action="lock"]');
    if (lockBtn) {
      lockBtn.textContent = p.locked ? "🔒" : "🔓";
      lockBtn.setAttribute("aria-pressed", String(p.locked === true));
      lockBtn.title = p.locked ? "ปลดล็อกตำแหน่งพร็อพ" : "ล็อกตำแหน่งพร็อพ";
      lockBtn.setAttribute("aria-label", lockBtn.title);
    }
    el.querySelectorAll(
      '[data-action="flip"], [data-action="smaller"], [data-action="larger"], [data-action="delete"]',
    ).forEach((btn) => {
      btn.disabled = p.locked === true;
    });
    const bounds = propBounds();
    const toolsHalfWidth = 128;
    const propCenterX = p.x + w / 2;
    const minCenter = bounds.left + toolsHalfWidth;
    const maxCenter = bounds.right - toolsHalfWidth;
    const desiredCenter =
      minCenter <= maxCenter
        ? clamp(propCenterX, minCenter, maxCenter)
        : (bounds.left + bounds.right) / 2;
    el.style.setProperty("--tools-shift-x", `${Math.round(desiredCenter - propCenterX)}px`);
    const clockDisplay = el.querySelector(".prop-clock-display");
    if (clockDisplay) {
      clockDisplay.style.fontSize = `${24 * p.s}px`;
      clockDisplay.style.padding = `${4 * p.s}px ${7 * p.s}px`;
      clockDisplay.style.borderWidth = `${Math.max(1, 2 * p.s)}px`;
    }
    const calendarDisplay = el.querySelector(".prop-calendar-display");
    if (calendarDisplay) {
      calendarDisplay.style.fontSize = `${Math.max(4, 11 * p.s)}px`;
    }
  }

  function elementFor(id) {
    return layer.querySelector(`[data-prop-id="${CSS.escape(id)}"]`);
  }

  function renderMonitorPlayer(prop, el, autoplay = false) {
    if (prop.type !== "monitor") return;
    const videoId = isYouTubeVideoId(prop.videoId) ? prop.videoId : "";
    let screen = el.querySelector(".prop-monitor-screen");
    if (!videoId) {
      screen?.remove();
      return;
    }

    if (!screen) {
      screen = document.createElement("div");
      screen.className = "prop-monitor-screen";
      screen.setAttribute("role", "group");
      screen.setAttribute("aria-label", "วิดีโอบนจอคอมพิวเตอร์");
      el.insertBefore(screen, el.querySelector(".prop-tools"));
    }

    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=${autoplay ? "1" : "0"}&rel=0`;
    iframe.title = "วิดีโอบนจอคอมพิวเตอร์";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    screen.replaceChildren(iframe);
  }

  function renderPhotoFrameOverlay(prop, el) {
    if (prop.type !== "photo-frame") return;
    const def = catalog.get(prop.type);
    const dataUrl = isValidPhotoDataUrl(prop.photoDataUrl) ? prop.photoDataUrl : "";
    let screen = el.querySelector(".prop-photo-screen");

    if (!dataUrl) {
      screen?.remove();
      el.setAttribute(
        "aria-label",
        `${def.name} — คลิกหรือกด Enter เพื่อเปลี่ยนรูปภาพ ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
      );
      return;
    }

    if (!screen) {
      screen = document.createElement("div");
      screen.className = "prop-photo-screen";
      screen.setAttribute("aria-hidden", "true");
      el.insertBefore(screen, el.querySelector(".prop-tools"));
    }

    screen.classList.toggle("is-smooth", prop.photoPixelate === false);
    const photoImg = new Image();
    photoImg.src = dataUrl;
    photoImg.alt = "";
    photoImg.draggable = false;
    screen.replaceChildren(photoImg);

    const captionSuffix = prop.photoCaption ? ` (${prop.photoCaption})` : "";
    el.setAttribute(
      "aria-label",
      `${def.name}${captionSuffix} — คลิกหรือกด Enter เพื่อแก้ไขรูปภาพ ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
    );
  }

  function createElement(p) {
    const def = catalog.get(p.type);
    const el = document.createElement("div");
    el.className = "prop";
    el.dataset.propId = p.id;
    el.dataset.type = def.id;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute(
      "aria-label",
      NOTE_PROP_IDS.has(def.id)
        ? `${def.name} — คลิกเพื่อเขียนโน้ตใหม่ หรือลากเพื่อย้าย`
        : def.id === "sleeping-cat"
          ? `${def.name} — แสดงข้อความเมี๊ยว กำลังใจ หรือหัวใจเป็นระยะ เลือกด้วย Enter ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`
          : def.id === "monitor"
            ? `${def.name} — คลิกหรือกด Enter เพื่อเปิดคลิป ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`
          : def.id === "lucky-cat"
            ? `${def.name} — แสดงข้อความแจ้งเตือน เลือกด้วย Enter ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`
          : `${def.name} — เลือกด้วย Enter ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
    );

    const img = new Image();
    img.src = propImageSource(def.id);
    img.alt = "";
    img.draggable = false;
    if (def.anim) startAnimation(img, def);

    const tools = document.createElement("div");
    tools.className = "prop-tools";
    tools.setAttribute("role", "toolbar");
    tools.setAttribute("aria-label", `จัดการ${def.name}`);
    tools.innerHTML =
      (def.id === "monitor"
        ? '<button type="button" data-action="video" title="ตั้งค่าลิงก์คลิป" aria-label="ตั้งค่าลิงก์คลิป">▶</button>'
        : "") +
      (def.id === "clock"
        ? '<button type="button" data-action="timer" title="ตัวจับเวลาโฟกัส 25 นาที" aria-label="เปิดตัวจับเวลาโฟกัส">⏱</button>'
        : "") +
      (def.id === "calendar"
        ? '<button type="button" data-action="calendar" title="เปิดปฏิทินและวันสำคัญ" aria-label="เปิดปฏิทิน">📅</button>'
        : "") +
      (def.id === "photo-frame"
        ? '<button type="button" data-action="photo" title="เปลี่ยนรูปในกรอบรูป" aria-label="เปลี่ยนรูปในกรอบรูป">🖼</button>'
        : "") +
      '<button type="button" data-action="back" title="ส่งไปด้านหลัง" aria-label="ส่งไปด้านหลัง">↓</button>' +
      '<button type="button" data-action="lock" title="ล็อกตำแหน่งพร็อพ" aria-label="ล็อกตำแหน่งพร็อพ" aria-pressed="false">🔓</button>' +
      '<button type="button" data-action="flip" title="พลิกซ้าย-ขวา" aria-label="พลิกซ้าย-ขวา">⇋</button>' +
      '<button type="button" data-action="smaller" title="ย่อ" aria-label="ย่อ">−</button>' +
      '<button type="button" data-action="larger" title="ขยาย" aria-label="ขยาย">+</button>' +
      '<button type="button" data-action="delete" class="is-danger" title="ลบ" aria-label="ลบพร็อพ">×</button>';

    if (def.id === "lucky-cat") {
      const bubble = document.createElement("span");
      bubble.className = "prop-notification-bubble";
      bubble.setAttribute("role", "status");
      bubble.setAttribute("aria-live", "polite");
      bubble.setAttribute("aria-atomic", "true");
      el.append(img, bubble, tools);
    } else if (def.id === "sleeping-cat") {
      const bubble = document.createElement("span");
      bubble.className = "prop-meow-bubble";
      bubble.setAttribute("aria-hidden", "true");
      el.append(img, bubble, tools);
      const speechState = { reminderUntil: 0, lastReminderKey: "" };
      scheduleCatReminders(el, bubble, speechState);
      scheduleCatMood(el, bubble, speechState);
    } else if (def.id === "clock") {
      const now = new Date();
      const time = focusTimerDisplay ?? formatClockTime(now);
      const display = document.createElement("time");
      display.className = "prop-clock-display";
      if (focusTimerDisplay === null) display.dateTime = now.toISOString();
      display.textContent = time;
      display.setAttribute(
        "aria-label",
        focusTimerDisplay === null ? `เวลาปัจจุบัน ${time}` : `ตัวจับเวลาโฟกัส ${time}`,
      );
      el.setAttribute(
        "aria-label",
        `${def.name} — ${focusTimerDisplay === null ? "เวลา" : "ตัวจับเวลาโฟกัส"} ${time} คลิกเพื่อเปิดตัวจับเวลา ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`,
      );
      el.append(img, display, tools);
    } else if (def.id === "calendar") {
      const display = document.createElement("div");
      display.className = "prop-calendar-display";
      display.setAttribute("aria-hidden", "true");

      const monthEl = document.createElement("span");
      monthEl.className = "prop-calendar-month";
      const weekdaysEl = document.createElement("div");
      weekdaysEl.className = "prop-calendar-weekdays";
      const datesEl = document.createElement("div");
      datesEl.className = "prop-calendar-dates";
      const bubble = document.createElement("span");
      bubble.className = "prop-calendar-bubble";
      bubble.setAttribute("role", "status");
      bubble.setAttribute("aria-live", "polite");
      bubble.setAttribute("aria-atomic", "true");

      display.append(monthEl, weekdaysEl, datesEl);
      el.append(img, display, bubble, tools);
      renderCalendarDisplay(el);
      scheduleCalendarReminder(el);
    } else {
      el.append(img, tools);
    }

    renderMonitorPlayer(p, el);
    renderPhotoFrameOverlay(p, el);
    apply(p, el);
    return el;
  }

  function renderProps() {
    layer.replaceChildren(...props.map(createElement));
    select(selectedId);
  }

  function select(id) {
    selectedId = props.some((p) => p.id === id) ? id : null;
    layer.querySelectorAll(".prop.is-selected").forEach((el) => el.classList.remove("is-selected"));
    if (selectedId) elementFor(selectedId)?.classList.add("is-selected");
  }

  function find(id) {
    return props.find((p) => p.id === id);
  }

  function addProp(type, at) {
    const def = catalog.get(type);
    const p = {
      id: crypto.randomUUID(),
      type,
      x: 0,
      y: 0,
      nx: null,
      ny: null,
      ns: null,
      s: def.scale ?? PROP_BASE_SCALE,
      flip: false,
      locked: false,
      videoUrl: "",
      videoId: "",
      photoDataUrl: "",
      photoPixelate: true,
      photoCaption: "",
      z: ++topZ,
    };
    const { w, h } = sizeOf(p);
    if (at) {
      p.x = at.x - w / 2;
      p.y = at.y - h / 2;
    } else {
      const jitter = (range) => (Math.random() * 2 - 1) * range;
      p.x = scene.clientWidth / 2 - w / 2 + jitter(160);
      p.y = scene.clientHeight - h - 24 + jitter(6);
    }
    clampProp(p);
    syncPropNormalized(p);
    props.push(p);
    const saved = save();

    const el = createElement(p);
    el.classList.add("is-new");
    el.addEventListener("animationend", () => el.classList.remove("is-new"), { once: true });
    layer.append(el);
    select(p.id);
    if (saved) {
      const message = PROP_ADDED_MESSAGES[randomInt(0, PROP_ADDED_MESSAGES.length - 1)];
      showStatus(message(def.name));
    }
    return { p, el };
  }

  function removeProp(id) {
    const removedProp = find(id);
    if (!removedProp) return;
    const snapshot = { ...removedProp };
    props = props.filter((p) => p.id !== id);
    elementFor(id)?.remove();
    if (selectedId === id) selectedId = null;
    if (save()) showStatus("ไม่ชอบหย๋ออ เอาออกทะมาย", () => restoreProp(snapshot));
  }

  function restoreProp(prop) {
    if (props.some((item) => item.id === prop.id)) return;
    const restoredProp = { ...prop, z: ++topZ };
    props.push(restoredProp);
    layer.append(createElement(restoredProp));
    select(restoredProp.id);
    if (save()) showStatus("กู้คืนพร็อพแล้ว");
  }

  function rescale(p, factor) {
    const el = elementFor(p.id);
    const before = sizeOf(p);
    p.s = clamp(Math.round(p.s * factor * 1000) / 1000, minScale(), MAX_SCALE);
    const after = sizeOf(p);
    // ขยาย/ย่อรอบจุดกึ่งกลาง ไม่ให้ชิ้นงานกระโดด
    p.x += (before.w - after.w) / 2;
    p.y += (before.h - after.h) / 2;
    clampProp(p);
    syncPropNormalized(p);
    if (el) apply(p, el);
    save();
  }

  function flip(p) {
    if (isPropLocked(p)) return;
    p.flip = !p.flip;
    const el = elementFor(p.id);
    if (el) apply(p, el);
    save();
  }

  function toggleLock(p) {
    p.locked = !p.locked;
    const el = elementFor(p.id);
    if (el) apply(p, el);
    if (save()) showStatus(p.locked ? "ล็อกตำแหน่งพร็อพแล้ว" : "ปลดล็อกตำแหน่งพร็อพแล้ว");
  }

  function sendToBack(p) {
    if (props.length <= 1) return;
    const minZ = props.reduce((lowest, item) => Math.min(lowest, item.z), Infinity);
    if (minZ > 1) {
      p.z = minZ - 1;
      const el = elementFor(p.id);
      if (el) el.style.zIndex = String(p.z);
    } else {
      const others = props
        .filter((item) => item.id !== p.id)
        .sort((a, b) => a.z - b.z);
      p.z = 1;
      others.forEach((item, idx) => {
        item.z = idx + 2;
      });
      topZ = others.length + 1;
      props.forEach((item) => {
        const el = elementFor(item.id);
        if (el) el.style.zIndex = String(item.z);
      });
    }
    if (save()) showStatus("ส่งพร็อพไปด้านหลังแล้ว");
  }

  function beginDrag(p, el, event, offsetX, offsetY, onFinish, startedDragging = false) {
    const rect = scene.getBoundingClientRect();
    const zChanged = p.z !== topZ;
    if (zChanged) {
      p.z = ++topZ;
      el.style.zIndex = String(p.z);
    }
    let didDrag = startedDragging;
    if (didDrag) {
      el.classList.add("is-dragging");
      scene.classList.add("is-dragging-active");
    }
    try {
      el.setPointerCapture?.(event.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable (e.g., synthetic event or dock drag handoff).
    }

    function move(e) {
      if (e.pointerId !== event.pointerId) return;
      if (!didDrag) {
        if (Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < DRAG_START) return;
        didDrag = true;
        el.classList.add("is-dragging");
        scene.classList.add("is-dragging-active");
      }
      p.x = e.clientX - rect.left - offsetX;
      p.y = e.clientY - rect.top - offsetY;
      clampProp(p);
      apply(p, el);
      scene.classList.toggle("is-delete-target", isUnderDesk(e.clientX, e.clientY));
    }

    function finish(e) {
      if (e.pointerId !== event.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      el.classList.remove("is-dragging");
      scene.classList.remove("is-dragging-active", "is-delete-target");
      if (didDrag) justDraggedUntil = performance.now() + 350;

      if (didDrag && e.type !== "pointercancel" && isUnderDesk(e.clientX, e.clientY)) {
        removeProp(p.id);
        onFinish?.();
        return;
      }
      if (didDrag) syncPropNormalized(p);
      if (didDrag || zChanged) save();
      onFinish?.();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  layer.addEventListener("pointerdown", (event) => {
    const el = event.target.closest(".prop");
    if (!el || event.target.closest(".prop-tools, .prop-notification-bubble") || event.button !== 0) return;
    const p = find(el.dataset.propId);
    if (!p) return;

    if (isLayoutLocked()) {
      select(null);
      return;
    }

    event.preventDefault();
    el.focus({ preventScroll: true });
    select(p.id);
    if (p.locked) return;
    const rect = scene.getBoundingClientRect();
    beginDrag(p, el, event, event.clientX - rect.left - p.x, event.clientY - rect.top - p.y);
  });

  layer.addEventListener("click", (event) => {
    if (event.target.closest(".prop-notification-bubble")) return;
    const button = event.target.closest("[data-action]");
    const el = event.target.closest(".prop");
    if (!el) return;
    if (performance.now() < justDraggedUntil) {
      justDraggedUntil = 0;
      return;
    }
    const p = find(el.dataset.propId);
    if (!p) return;
    if (!button) {
      if (NOTE_PROP_IDS.has(p.type)) requestNoteFromProp(p.type);
      else if (p.type === "monitor") requestPlayerFromProp(p);
      else if (p.type === "clock") requestFocusTimer(p);
      else if (p.type === "calendar") requestCalendarFromProp(p);
      else if (p.type === "photo-frame") requestPhotoFrameFromProp(p);
      return;
    }

    switch (button.dataset.action) {
      case "back": sendToBack(p); break;
      case "lock": toggleLock(p); break;
      case "flip": if (!isPropLocked(p)) flip(p); break;
      case "smaller": if (!isPropLocked(p)) rescale(p, 0.8); break;
      case "larger": if (!isPropLocked(p)) rescale(p, 1.25); break;
      case "video": requestPlayerFromProp(p); break;
      case "timer": requestFocusTimer(p); break;
      case "calendar": requestCalendarFromProp(p); break;
      case "photo": requestPhotoFrameFromProp(p); break;
      case "delete":
        if (!isPropLocked(p)) removeProp(p.id);
        break;
    }
  });

  layer.addEventListener("keydown", (event) => {
    const el = event.target.closest(".prop");
    if (!el || event.target !== el) return;
    const p = find(el.dataset.propId);
    if (!p) return;

    const step = event.shiftKey ? 32 : 8;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };

    if (moves[event.key]) {
      if (isPropLocked(p)) return;
      p.x += moves[event.key][0];
      p.y += moves[event.key][1];
      clampProp(p);
      syncPropNormalized(p);
      apply(p, el);
      save();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      if (isPropLocked(p)) return;
      removeProp(p.id);
    } else if (event.key === "+" || event.key === "=") {
      if (isPropLocked(p)) return;
      rescale(p, 1.25);
    } else if (event.key === "-") {
      if (isPropLocked(p)) return;
      rescale(p, 0.8);
    } else if (event.key.toLowerCase() === "f") {
      if (isPropLocked(p)) return;
      flip(p);
    } else if (event.key === "Enter" || event.key === " ") {
      if (!isLayoutLocked()) select(p.id);
      if (NOTE_PROP_IDS.has(p.type)) requestNoteFromProp(p.type);
      else if (p.type === "monitor") requestPlayerFromProp(p);
      else if (p.type === "clock") requestFocusTimer(p);
      else if (p.type === "calendar") requestCalendarFromProp(p);
      else if (p.type === "photo-frame") requestPhotoFrameFromProp(p);
    } else {
      return;
    }
    event.preventDefault();
  });

  document.addEventListener("morningnote:read-props", (event) => {
    if (event.detail) event.detail.props = props.map((prop) => ({ ...prop }));
  });

  document.addEventListener("morningnote:replace-props", (event) => {
    const detail = event.detail ?? {};
    if (!Array.isArray(detail.props) || !detail.props.every(isValid)) {
      detail.success = false;
      return;
    }

    setDockOpen(false);
    props = detail.props.map((prop) => {
      const isPhotoFrame = prop.type === "photo-frame";
      return {
        ...prop,
        nx: Number.isFinite(prop.nx) ? prop.nx : null,
        ny: Number.isFinite(prop.ny) ? prop.ny : null,
        ns: Number.isFinite(prop.ns) && prop.ns > 0 ? prop.ns : null,
        s: clamp(prop.s, minScale(), MAX_SCALE),
        z: Math.max(1, Math.floor(prop.z)),
        flip: prop.flip === true,
        locked: prop.locked === true,
        videoUrl: typeof prop.videoUrl === "string" ? prop.videoUrl : "",
        videoId: isYouTubeVideoId(prop.videoId) ? prop.videoId : getSavedVideoId(prop.videoUrl),
        photoDataUrl:
          isPhotoFrame && isValidPhotoDataUrl(prop.photoDataUrl) ? prop.photoDataUrl : "",
        photoPixelate: isPhotoFrame ? prop.photoPixelate !== false : true,
        photoCaption:
          isPhotoFrame && typeof prop.photoCaption === "string" ? prop.photoCaption.slice(0, 40) : "",
      };
    });
    topZ = props.reduce((highest, prop) => Math.max(highest, prop.z), 0);
    props.forEach(applyPropResponsive);
    selectedId = null;
    renderProps();
    updateClockDisplays();
    updateCalendarDisplays();
    detail.props = props.map((prop) => ({ ...prop }));
    detail.success = save();
  });

  document.addEventListener("morningnote:update-prop-photo", (event) => {
    const detail = event.detail ?? {};
    const { propId, photoDataUrl, photoPixelate, photoCaption } = detail;
    const prop = typeof propId === "string" ? find(propId) : null;
    if (!prop || prop.type !== "photo-frame") {
      detail.saved = false;
      return;
    }
    prop.photoDataUrl = isValidPhotoDataUrl(photoDataUrl) ? photoDataUrl : "";
    prop.photoPixelate = photoPixelate !== false;
    prop.photoCaption = typeof photoCaption === "string" ? photoCaption.slice(0, 40) : "";
    const element = elementFor(prop.id);
    if (element) renderPhotoFrameOverlay(prop, element);
    detail.saved = save();
  });

  document.addEventListener("morningnote:update-prop-video", (event) => {
    const { propId, videoUrl, videoId } = event.detail ?? {};
    const prop = typeof propId === "string" ? find(propId) : null;
    if (!prop || prop.type !== "monitor" || typeof videoUrl !== "string") return;

    const isClearing = videoUrl === "" && (!videoId || videoId === "");
    if (
      !isClearing &&
      (!isYouTubeVideoId(videoId) || videoUrl !== `https://www.youtube.com/watch?v=${videoId}`)
    ) {
      return;
    }

    prop.videoUrl = isClearing ? "" : videoUrl;
    prop.videoId = isClearing ? "" : videoId;
    const element = elementFor(prop.id);
    if (element) renderMonitorPlayer(prop, element, !isClearing);
    save();
  });

  scene.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".prop")) select(null);
  });

  // --- คลังพร็อพ (dock) ---
  function renderTabs() {
    tabsEl.replaceChildren(
      ...PROP_CATEGORIES.map((category) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dock-tab";
        button.textContent = category.name;
        button.dataset.category = category.id;
        button.setAttribute("aria-pressed", String(category.id === activeCategory));
        return button;
      }),
    );
  }

  function propGroup(def) {
    if (NOTE_PROP_IDS.has(def.id)) return "writing";
    if (def.anim || SYSTEM_PROP_IDS.has(def.id)) return "featured";
    return "standard";
  }

  function createDockItem(def) {
    const button = document.createElement("button");
    const group = propGroup(def);
    button.type = "button";
    button.className = "dock-item";
    button.dataset.type = def.id;
    button.dataset.group = group;
    button.title = group === "writing" ? `วาง${def.name} — คลิกเพื่อเขียนโน้ต` : `วาง${def.name}`;

    const img = new Image();
    img.src = propImageSource(def.id);
    img.alt = "";
    img.draggable = false;
    img.loading = "lazy";

    const label = document.createElement("span");
    label.textContent = def.name;
    button.append(img, label);

    if (group === "featured") {
      button.classList.add("dock-item-featured");
      button.setAttribute("aria-label", `${def.name} — พร็อพมีระบบ`);
      const badge = document.createElement("span");
      badge.className = "dock-feature-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "★";
      button.append(badge);
    } else if (group === "writing") {
      button.classList.add("dock-item-note-source");
      button.setAttribute("aria-label", `${def.name} — พร็อพสำหรับเขียนโน้ต`);
      const badge = document.createElement("span");
      badge.className = "dock-note-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "✎";
      button.append(badge);
    }

    return button;
  }

  function renderItems() {
    const list = PROP_CATALOG.filter((d) => activeCategory === "all" || d.cat === activeCategory);
    const groups = [
      { id: "featured", title: "พร็อพมีระบบ" },
      { id: "writing", title: "พร็อพเขียนโน้ต" },
      { id: "standard", title: "พร็อพทั่วไป" },
    ];
    itemsEl.replaceChildren(
      ...groups.flatMap((group) => {
        const groupItems = list.filter((def) => propGroup(def) === group.id);
        if (groupItems.length === 0) return [];

        const section = document.createElement("section");
        section.className = `dock-group dock-group-${group.id}`;
        const heading = document.createElement("h2");
        heading.className = "dock-group-title";
        heading.textContent = group.title;
        const groupItemsEl = document.createElement("div");
        groupItemsEl.className = "dock-group-items";
        groupItemsEl.append(...groupItems.map(createDockItem));
        section.append(heading, groupItemsEl);
        return [section];
      }),
    );
    itemsEl.scrollLeft = 0;

    const featuredProps = PROP_CATALOG.filter((def) => propGroup(def) === "featured");
    const writingProps = PROP_CATALOG.filter((def) => propGroup(def) === "writing");
    featuredItemsEl.replaceChildren(
      ...[...featuredProps, ...writingProps].map(createDockItem),
    );
    standardItemsEl.replaceChildren(
      ...PROP_CATALOG.filter((def) => propGroup(def) === "standard").map(createDockItem),
    );
  }

  tabsEl.addEventListener("click", (event) => {
    const tab = event.target.closest(".dock-tab");
    if (!tab) return;
    activeCategory = tab.dataset.category;
    renderTabs();
    renderItems();
  });

  itemsEl.addEventListener("click", (event) => {
    const item = event.target.closest(".dock-item");
    if (!item) return;
    if (performance.now() < justDraggedUntil) {
      justDraggedUntil = 0;
      return;
    }
    addProp(item.dataset.type);
    setDockOpen(false);
  });

  document.querySelector(".scene-prop-rails").addEventListener("click", (event) => {
    const item = event.target.closest(".dock-item");
    if (!item) return;
    addProp(item.dataset.type);
  });

  // ลากจากคลังลงฉากได้เลย (เมาส์/ปากกา) — บนจอสัมผัสใช้การแตะเพื่อวางแทน
  itemsEl.addEventListener("pointerdown", (event) => {
    const item = event.target.closest(".dock-item");
    if (!item || event.button !== 0 || event.pointerType === "touch") return;

    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;

    function move(e) {
      if (e.pointerId !== event.pointerId) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) < DRAG_START) return;
      cleanup();
      const rect = scene.getBoundingClientRect();
      const { p, el } = addProp(item.dataset.type, { x: e.clientX - rect.left, y: e.clientY - rect.top });
      const { w, h } = sizeOf(p);
      justDraggedUntil = performance.now() + 350;
      beginDrag(p, el, e, w / 2, h / 2, () => setDockOpen(false), true);
    }

    function cleanup() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  });

  function setDockOpen(open) {
    dock.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("dock-open", open);
  }

  toggle.addEventListener("click", () => setDockOpen(dock.hidden));
  closeBtn.addEventListener("click", () => {
    setDockOpen(false);
    toggle.focus();
  });

  function backgroundImageSource(element) {
    const match = getComputedStyle(element).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
    return match?.[1] ?? null;
  }

  async function loadImage(source) {
    const image = new Image();
    image.src = source;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error(`Workspace image is empty: ${source}`);
    }
    return image;
  }

  function drawCover(context, image, width, height, zoom = 1) {
    const targetWidth = width * zoom;
    const targetHeight = height * zoom;
    const factor = Math.max(targetWidth / image.naturalWidth, targetHeight / image.naturalHeight);
    const imageWidth = image.naturalWidth * factor;
    const imageHeight = image.naturalHeight * factor;
    context.drawImage(
      image,
      (width - imageWidth) / 2,
      (height - imageHeight) / 2,
      imageWidth,
      imageHeight,
    );
  }

  function drawDomImage(context, image, boardRect, mirrored = false) {
    if (!image.complete || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const x = rect.left - boardRect.left;
    const y = rect.top - boardRect.top;
    if (!mirrored) {
      context.drawImage(image, x, y, rect.width, rect.height);
      return;
    }

    const parentRect = image.closest(".prop").getBoundingClientRect();
    const centerX = parentRect.left - boardRect.left + parentRect.width / 2;
    const centerY = parentRect.top - boardRect.top + parentRect.height / 2;
    context.save();
    context.translate(centerX, centerY);
    context.scale(-1, 1);
    context.drawImage(
      image,
      x - centerX,
      y - centerY,
      rect.width,
      rect.height,
    );
    context.restore();
  }

  function drawClockDisplay(context, display, boardRect) {
    const rect = display.getBoundingClientRect();
    const style = getComputedStyle(display);
    const x = rect.left - boardRect.left;
    const y = rect.top - boardRect.top;
    context.fillStyle = style.backgroundColor;
    context.fillRect(x, y, rect.width, rect.height);
    context.strokeStyle = style.borderTopColor;
    context.lineWidth = parseFloat(style.borderTopWidth) || 1;
    context.strokeRect(x, y, rect.width, rect.height);
    context.fillStyle = style.color;
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(display.textContent, x + rect.width / 2, y + rect.height / 2);
  }

  function drawCalendarDisplay(context, prop, display, boardRect) {
    const propRect = prop.getBoundingClientRect();
    const isFlipped = prop.classList.contains("is-flipped");
    const x = propRect.left - boardRect.left + propRect.width * (isFlipped ? 0.24 : 0.16);
    const y = propRect.top - boardRect.top + propRect.height * 0.29;
    const w = propRect.width * 0.60;
    const h = propRect.height * 0.52;
    const skewX = Math.tan(((isFlipped ? 4 : -4) * Math.PI) / 180);

    const monthEl = display.querySelector(".prop-calendar-month");
    const weekdays = display.querySelector(".prop-calendar-weekdays")?.children;
    const datesContainer = display.querySelector(".prop-calendar-dates");
    const dateCells = datesContainer?.children;
    const weekCount = Number(datesContainer?.style.getPropertyValue("--calendar-weeks"));
    if (!monthEl || !weekdays?.length || !dateCells?.length || !weekCount) return;

    context.save();
    context.globalCompositeOperation = "multiply";
    context.globalAlpha = 0.86;
    context.translate(x + w / 2, y + h / 2);
    context.transform(1, 0, skewX, 1, 0, 0);
    context.translate(-w / 2, -h / 2);

    context.textAlign = "center";
    context.textBaseline = "middle";
    const monthStyle = getComputedStyle(monthEl);
    context.fillStyle = "#73503d";
    context.font = `${monthStyle.fontWeight} ${monthStyle.fontSize} ${monthStyle.fontFamily}`;
    context.fillText(monthEl.textContent, w / 2, h * 0.08);

    const weekdayStyle = getComputedStyle(weekdays[0]);
    context.fillStyle = "#826e5f";
    context.font = `${weekdayStyle.fontWeight} ${weekdayStyle.fontSize} ${weekdayStyle.fontFamily}`;
    const cellWidth = w / 7;
    const headingY = h * 0.22;
    Array.from(weekdays).forEach((weekday, index) => {
      context.fillText(weekday.textContent, cellWidth * (index + 0.5), headingY);
    });

    const dayStyle = getComputedStyle(dateCells[0]);
    context.font = `${dayStyle.fontWeight} ${dayStyle.fontSize} ${dayStyle.fontFamily}`;
    const dayAreaTop = h * 0.34;
    const dayAreaHeight = h - dayAreaTop;
    const rowHeight = dayAreaHeight / weekCount;
    Array.from(dateCells).forEach((cell, index) => {
      if (!cell.textContent) return;
      const column = index % 7;
      const row = Math.floor(index / 7);
      const centerX = cellWidth * (column + 0.5);
      const centerY = dayAreaTop + rowHeight * (row + 0.5);
      const isToday = cell.classList.contains("is-today");
      if (isToday) {
        context.beginPath();
        context.fillStyle = "#b94e5b";
        context.arc(
          centerX,
          centerY,
          Math.max(2, Math.min(cellWidth, rowHeight) * 0.38),
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.fillStyle = isToday ? "#fff8e9" : "#544238";
      context.fillText(cell.textContent, centerX, centerY);
      if (cell.classList.contains("has-event")) {
        context.fillStyle = "#ad493f";
        context.fillRect(centerX + cellWidth * 0.22, centerY + rowHeight * 0.2, 1.5, 1.5);
      }
    });
    context.restore();
  }

  function drawPhotoFrameImage(context, prop, screen, boardRect) {
    const photoImg = screen.querySelector("img");
    if (!photoImg || !photoImg.complete || !photoImg.naturalWidth) return;
    const propRect = prop.getBoundingClientRect();
    const isFlipped = prop.classList.contains("is-flipped");
    const x = propRect.left - boardRect.left + propRect.width * (isFlipped ? 0.25 : 0.11);
    const y = propRect.top - boardRect.top + propRect.height * 0.09;
    const w = propRect.width * 0.64;
    const h = propRect.height * 0.64;
    const skewX = Math.tan(((isFlipped ? 3.5 : -3.5) * Math.PI) / 180);

    context.save();
    context.translate(x + w / 2, y + h / 2);
    context.transform(1, 0, skewX, 1, 0, 0);
    context.translate(-w / 2, -h / 2);
    context.beginPath();
    context.rect(0, 0, w, h);
    context.clip();
    context.imageSmoothingEnabled = screen.classList.contains("is-smooth");

    const factor = Math.max(w / photoImg.naturalWidth, h / photoImg.naturalHeight);
    const drawW = photoImg.naturalWidth * factor;
    const drawH = photoImg.naturalHeight * factor;
    context.drawImage(photoImg, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
    context.restore();
  }

  function loadCorsImage(source, timeoutMs = 2000) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = window.setTimeout(() => resolve(null), timeoutMs);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img.naturalWidth && img.naturalHeight ? img : null);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = source;
    });
  }

  function drawMonitorScreen(context, propEl, thumbnail, boardRect) {
    const propRect = propEl.getBoundingClientRect();
    const x = propRect.left - boardRect.left + propRect.width * 0.06;
    const y = propRect.top - boardRect.top + propRect.height * 0.08;
    const w = propRect.width * 0.88;
    const h = propRect.height * 0.58;
    if (w <= 4 || h <= 4) return;

    context.save();
    context.beginPath();
    context.rect(x, y, w, h);
    context.clip();

    if (thumbnail) {
      context.imageSmoothingEnabled = true;
      const factor = Math.max(w / thumbnail.naturalWidth, h / thumbnail.naturalHeight);
      const drawW = thumbnail.naturalWidth * factor;
      const drawH = thumbnail.naturalHeight * factor;
      context.drawImage(thumbnail, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
      context.fillStyle = "rgba(18, 22, 36, 0.22)";
      context.fillRect(x, y, w, h);
    } else {
      const grad = context.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, "#232842");
      grad.addColorStop(1, "#131626");
      context.fillStyle = grad;
      context.fillRect(x, y, w, h);
    }

    const badgeW = Math.max(18, Math.min(w * 0.34, 42));
    const badgeH = Math.max(12, badgeW * 0.68);
    const bx = x + (w - badgeW) / 2;
    const by = y + (h - badgeH) / 2;
    const r = Math.min(6, badgeH * 0.28);
    context.fillStyle = "rgba(220, 42, 42, 0.92)";
    context.beginPath();
    context.moveTo(bx + r, by);
    context.lineTo(bx + badgeW - r, by);
    context.quadraticCurveTo(bx + badgeW, by, bx + badgeW, by + r);
    context.lineTo(bx + badgeW, by + badgeH - r);
    context.quadraticCurveTo(bx + badgeW, by + badgeH, bx + badgeW - r, by + badgeH);
    context.lineTo(bx + r, by + badgeH);
    context.quadraticCurveTo(bx, by + badgeH, bx, by + badgeH - r);
    context.lineTo(bx, by + r);
    context.quadraticCurveTo(bx, by, bx + r, by);
    context.closePath();
    context.fill();

    const triSize = badgeH * 0.32;
    const cx = x + w / 2 + triSize * 0.14;
    const cy = y + h / 2;
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.moveTo(cx - triSize * 0.85, cy - triSize);
    context.lineTo(cx + triSize * 0.95, cy);
    context.lineTo(cx - triSize * 0.85, cy + triSize);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawNoteTitleBubble(context, noteEl, boardRect, canvasWidth) {
    const bubble = noteEl.querySelector(".note-title-bubble");
    const text = bubble?.textContent?.trim();
    if (!text) return;

    const noteRect = noteEl.getBoundingClientRect();
    const centerX = noteRect.left - boardRect.left + noteRect.width / 2;
    const noteTop = noteRect.top - boardRect.top;

    context.save();
    context.font = '700 10px "Courier New", "Prompt", monospace';
    const maxTextWidth = 132;
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (context.measureText(candidate).width <= maxTextWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
        if (lines.length === 1) break;
      }
    }
    if (current && lines.length < 2) lines.push(current);
    const finalLines = lines.map((line) => {
      let trimmed = line;
      while (trimmed.length > 1 && context.measureText(trimmed).width > maxTextWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      return trimmed !== line ? `${trimmed}…` : trimmed;
    });

    const lineHeight = 14;
    const padX = 8;
    const padY = 5;
    const textWidth = Math.max(...finalLines.map((line) => context.measureText(line).width));
    const boxW = Math.ceil(textWidth + padX * 2);
    const boxH = Math.ceil(finalLines.length * lineHeight + padY * 2);
    const boxX = clamp(Math.round(centerX - boxW / 2), 6, Math.max(6, canvasWidth - boxW - 6));
    const boxY = Math.max(6, Math.round(noteTop - boxH - 9));

    context.fillStyle = "#28304a";
    context.fillRect(boxX + 2, boxY + 2, boxW, boxH);
    context.fillStyle = "#fff2bd";
    context.fillRect(boxX, boxY, boxW, boxH);
    context.strokeStyle = "#28304a";
    context.lineWidth = 2;
    context.strokeRect(boxX, boxY, boxW, boxH);

    const pointerX = clamp(centerX, boxX + 10, boxX + boxW - 10);
    context.fillStyle = "#fff2bd";
    context.beginPath();
    context.moveTo(pointerX - 4, boxY + boxH - 1);
    context.lineTo(pointerX + 4, boxY + boxH - 1);
    context.lineTo(pointerX, boxY + boxH + 5);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(pointerX - 4, boxY + boxH);
    context.lineTo(pointerX, boxY + boxH + 5);
    context.lineTo(pointerX + 4, boxY + boxH);
    context.stroke();

    context.fillStyle = "#28304a";
    context.textAlign = "center";
    context.textBaseline = "middle";
    finalLines.forEach((line, idx) => {
      context.fillText(line, boxX + boxW / 2, boxY + padY + lineHeight * (idx + 0.5));
    });
    context.restore();
  }

  async function createWorkspaceCanvas() {
    const boardRect = scene.getBoundingClientRect();
    const width = Math.round(boardRect.width);
    const height = Math.round(boardRect.height);
    if (width <= 0 || height <= 0) {
      throw new Error("Workspace has no drawable area.");
    }

    const includeNoteTitles =
      document.querySelector("#capture-include-titles")?.checked !== false;

    const backgroundElement = compactLandscape.matches
      ? document.querySelector(".scene-art")
      : scene;
    const backgroundSource = backgroundImageSource(backgroundElement);
    if (!backgroundSource) throw new Error("Workspace background image is unavailable.");
    const backgroundImage = await loadImage(backgroundSource);
    const backdropSource = compactLandscape.matches
      ? backgroundImageSource(document.querySelector(".scene-backdrop"))
      : null;
    const backdropImage = backdropSource ? await loadImage(backdropSource) : null;

    const noteImages = [...scene.querySelectorAll(".note-prop-image")];
    const propsToDraw = [...layer.querySelectorAll(".prop")];
    const overlayImages = [
      ...noteImages,
      ...propsToDraw.map((prop) => prop.querySelector(":scope > img")).filter(Boolean),
      ...propsToDraw.map((prop) => prop.querySelector(".prop-photo-screen img")).filter(Boolean),
    ];
    await Promise.all(overlayImages.map((image) => image.decode()));

    const monitorThumbnails = new Map();
    await Promise.all(
      propsToDraw.map(async (propEl) => {
        if (propEl.dataset.type !== "monitor") return;
        const propData = find(propEl.dataset.propId);
        const videoId = propData && isYouTubeVideoId(propData.videoId) ? propData.videoId : "";
        if (!videoId) return;
        const thumb = await loadCorsImage(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`);
        monitorThumbnails.set(propEl.dataset.propId, thumb);
      }),
    );

    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable.");
    context.scale(scale, scale);
    context.imageSmoothingEnabled = false;
    context.fillStyle = getComputedStyle(scene).backgroundColor;
    context.fillRect(0, 0, width, height);

    if (backdropImage) {
      context.save();
      context.beginPath();
      context.rect(0, 0, width, height);
      context.clip();
      context.filter = "blur(10px) brightness(0.62)";
      drawCover(context, backdropImage, width, height, 1.04);
      context.restore();
      const artworkWidth = backgroundImage.naturalWidth * (height / backgroundImage.naturalHeight);
      context.drawImage(
        backgroundImage,
        (width - artworkWidth) / 2,
        0,
        artworkWidth,
        height,
      );
    } else {
      drawCover(context, backgroundImage, width, height);
    }

    propsToDraw
      .sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex))
      .forEach((prop) => {
        const image = prop.querySelector(":scope > img");
        if (image) drawDomImage(context, image, boardRect, prop.classList.contains("is-flipped"));
        const propData = find(prop.dataset.propId);
        if (prop.dataset.type === "monitor" && propData && isYouTubeVideoId(propData.videoId)) {
          drawMonitorScreen(context, prop, monitorThumbnails.get(prop.dataset.propId) ?? null, boardRect);
        }
        const clockDisplay = prop.querySelector(".prop-clock-display");
        if (clockDisplay) drawClockDisplay(context, clockDisplay, boardRect);
        const calendarDisplay = prop.querySelector(".prop-calendar-display");
        if (calendarDisplay) drawCalendarDisplay(context, prop, calendarDisplay, boardRect);
        const photoScreen = prop.querySelector(".prop-photo-screen");
        if (photoScreen) drawPhotoFrameImage(context, prop, photoScreen, boardRect);
      });
    const sortedNoteImages = noteImages.sort(
      (a, b) =>
        Number(a.closest(".note")?.style.zIndex || 0) -
        Number(b.closest(".note")?.style.zIndex || 0),
    );
    sortedNoteImages.forEach((image) => drawDomImage(context, image, boardRect));
    if (includeNoteTitles) {
      sortedNoteImages.forEach((image) => {
        const noteEl = image.closest(".note");
        if (noteEl) drawNoteTitleBubble(context, noteEl, boardRect, width);
      });
    }

    return canvas;
  }

  async function captureWorkspace() {
    captureButton.disabled = true;
    showStatus("กำลังบันทึกภาพโต๊ะทำงาน…");
    try {
      const canvas = await createWorkspaceCanvas();
      const imageBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not create PNG image."));
        }, "image/png");
      });
      const filename = `morningnote-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;

      const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;
      if (isTouchDevice && typeof File !== "undefined" && navigator.canShare && navigator.share) {
        const file = new File([imageBlob], filename, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file], title: "Morningnote" });
            showStatus("แชร์ภาพโต๊ะทำงานแล้ว");
            return;
          } catch (shareError) {
            if (shareError?.name === "AbortError") {
              showStatus("ยกเลิกการแชร์ภาพ");
              return;
            }
          }
        }
      }

      const link = document.createElement("a");
      link.download = filename;
      link.href = URL.createObjectURL(imageBlob);
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
      showStatus("บันทึกภาพโต๊ะทำงานแล้ว");
    } catch (error) {
      console.error("Could not capture workspace.", error);
      showStatus("บันทึกภาพไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      captureButton.disabled = false;
    }
  }

  captureButton.addEventListener("click", captureWorkspace);

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (document.querySelector("dialog[open]") || document.body.classList.contains("tutorial-active")) {
      return;
    }
    if (!dock.hidden) setDockOpen(false);
    else select(null);
  });

  window.addEventListener("resize", () => {
    syncSceneClipBounds();
    if (scene.clientWidth <= 0 || scene.clientHeight <= 0) return;
    props.forEach((p) => {
      applyPropResponsive(p);
      const el = elementFor(p.id);
      if (el) apply(p, el);
    });
    if (props.length > 0) save();
  });

  syncSceneClipBounds();
  if (props.length > 0) {
    props.forEach(applyPropResponsive);
    save();
  }
  renderTabs();
  renderItems();
  renderProps();
  updateClockDisplays();
  updateCalendarDisplays();
  document.dispatchEvent(new CustomEvent("morningnote:request-calendar-events"));
})();
