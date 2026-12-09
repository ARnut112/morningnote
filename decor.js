// ระบบพร็อพตกแต่ง — วางของลงในฉาก ลากย้าย ย่อ/ขยาย พลิก และลบได้
// ใช้ตัวแปรจาก app.js: trash, showStatus, isOverTrash
(() => {
  const STORAGE = "morningnote.props.v1";
  const BASE_SCALE = 0.55;
  const MIN_SCALE = 0.3;
  const MAX_SCALE = 1.6;
  const MIN_VISIBLE = 24;
  const DRAG_START = 6;

  const catalog = new Map(PROP_CATALOG.map((d) => [d.id, d]));
  const scene = document.querySelector("#board");
  const layer = document.querySelector("#props");
  const toggle = document.querySelector("#toggle-decor");
  const dock = document.querySelector("#prop-dock");
  const tabsEl = document.querySelector("#dock-tabs");
  const itemsEl = document.querySelector("#dock-items");
  const closeBtn = document.querySelector("#dock-close");
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  let props = load();
  let topZ = props.reduce((highest, p) => Math.max(highest, p.z), 0);
  let selectedId = null;
  let activeCategory = "all";
  let justDragged = false;

  function isValid(p) {
    return (
      p !== null &&
      typeof p === "object" &&
      typeof p.id === "string" &&
      catalog.has(p.type) &&
      [p.x, p.y, p.s, p.z].every(Number.isFinite)
    );
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw === null) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValid).map((p) => ({
        id: p.id,
        type: p.type,
        x: p.x,
        y: p.y,
        s: clamp(p.s, MIN_SCALE, MAX_SCALE),
        z: Math.max(1, Math.floor(p.z)),
        flip: p.flip === true,
      }));
    } catch (error) {
      console.error("Could not load props.", error);
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(props));
    } catch (error) {
      console.error("Could not save props.", error);
      showStatus("บันทึกพร็อพไม่สำเร็จ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์");
    }
  }

  function sizeOf(p) {
    const def = catalog.get(p.type);
    return { w: Math.round(def.w * p.s), h: Math.round(def.h * p.s) };
  }

  function clampProp(p) {
    const { w, h } = sizeOf(p);
    const visibleWidth = Math.min(MIN_VISIBLE, Math.max(8, Math.round(w * 0.25)));
    const visibleHeight = Math.min(MIN_VISIBLE, Math.max(8, Math.round(h * 0.25)));
    p.x = clamp(p.x, visibleWidth - w, scene.clientWidth - visibleWidth);
    p.y = clamp(p.y, visibleHeight - h, scene.clientHeight - visibleHeight);
  }

  function apply(p, el) {
    const { w, h } = sizeOf(p);
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.zIndex = String(p.z);
    el.classList.toggle("is-flipped", p.flip);
    el.classList.toggle("tools-below", p.y < 48);
  }

  function elementFor(id) {
    return layer.querySelector(`[data-prop-id="${CSS.escape(id)}"]`);
  }

  function createElement(p) {
    const def = catalog.get(p.type);
    const el = document.createElement("div");
    el.className = "prop";
    el.dataset.propId = p.id;
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", `${def.name} — เลือกด้วย Enter ย้ายด้วยปุ่มลูกศร ลบด้วย Delete`);

    const img = new Image();
    img.src = `${PROP_ASSET_PATH}/${def.id}.png`;
    img.alt = "";
    img.draggable = false;

    const tools = document.createElement("div");
    tools.className = "prop-tools";
    tools.setAttribute("role", "toolbar");
    tools.setAttribute("aria-label", `จัดการ${def.name}`);
    tools.innerHTML =
      '<button type="button" data-action="flip" title="พลิกซ้าย-ขวา" aria-label="พลิกซ้าย-ขวา">⇋</button>' +
      '<button type="button" data-action="smaller" title="ย่อ" aria-label="ย่อ">−</button>' +
      '<button type="button" data-action="larger" title="ขยาย" aria-label="ขยาย">+</button>' +
      '<button type="button" data-action="delete" class="is-danger" title="ลบ" aria-label="ลบพร็อพ">×</button>';

    el.append(img, tools);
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
    const p = { id: crypto.randomUUID(), type, x: 0, y: 0, s: def.scale ?? BASE_SCALE, flip: false, z: ++topZ };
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
    props.push(p);
    save();

    const el = createElement(p);
    el.classList.add("is-new");
    el.addEventListener("animationend", () => el.classList.remove("is-new"), { once: true });
    layer.append(el);
    select(p.id);
    return { p, el };
  }

  function removeProp(id) {
    props = props.filter((p) => p.id !== id);
    elementFor(id)?.remove();
    if (selectedId === id) selectedId = null;
    save();
  }

  function rescale(p, factor) {
    const el = elementFor(p.id);
    const before = sizeOf(p);
    p.s = clamp(Math.round(p.s * factor * 1000) / 1000, MIN_SCALE, MAX_SCALE);
    const after = sizeOf(p);
    // ขยาย/ย่อรอบจุดกึ่งกลาง ไม่ให้ชิ้นงานกระโดด
    p.x += (before.w - after.w) / 2;
    p.y += (before.h - after.h) / 2;
    clampProp(p);
    if (el) apply(p, el);
    save();
  }

  function flip(p) {
    p.flip = !p.flip;
    const el = elementFor(p.id);
    if (el) apply(p, el);
    save();
  }

  function beginDrag(p, el, event, offsetX, offsetY, onFinish) {
    const rect = scene.getBoundingClientRect();
    p.z = ++topZ;
    el.style.zIndex = String(p.z);
    el.classList.add("is-dragging");

    function move(e) {
      if (e.pointerId !== event.pointerId) return;
      p.x = e.clientX - rect.left - offsetX;
      p.y = e.clientY - rect.top - offsetY;
      clampProp(p);
      apply(p, el);
      trash.classList.toggle("is-active", isOverTrash(e.clientX, e.clientY));
    }

    function finish(e) {
      if (e.pointerId !== event.pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      el.classList.remove("is-dragging");
      trash.classList.remove("is-active");

      if (e.type !== "pointercancel" && isOverTrash(e.clientX, e.clientY)) {
        removeProp(p.id);
        showStatus("ไม่ชอบหรออ เอาออกทะมายย");
        onFinish?.();
        return;
      }
      save();
      onFinish?.();
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }

  // --- ปฏิสัมพันธ์กับพร็อพในฉาก ---
  layer.addEventListener("pointerdown", (event) => {
    const el = event.target.closest(".prop");
    if (!el || event.target.closest(".prop-tools") || event.button !== 0) return;
    const p = find(el.dataset.propId);
    if (!p) return;

    event.preventDefault();
    el.focus({ preventScroll: true });
    select(p.id);
    const rect = scene.getBoundingClientRect();
    beginDrag(p, el, event, event.clientX - rect.left - p.x, event.clientY - rect.top - p.y);
  });

  layer.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    const el = event.target.closest(".prop");
    if (!button || !el) return;
    const p = find(el.dataset.propId);
    if (!p) return;

    switch (button.dataset.action) {
      case "flip": flip(p); break;
      case "smaller": rescale(p, 0.8); break;
      case "larger": rescale(p, 1.25); break;
      case "delete":
        removeProp(p.id);
        showStatus("ไม่ชอบหรออ เอาออกทะมายย");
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
      p.x += moves[event.key][0];
      p.y += moves[event.key][1];
      clampProp(p);
      apply(p, el);
      save();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      removeProp(p.id);
      showStatus("ไม่ชอบหรออ เอาออกทะมายย");
    } else if (event.key === "+" || event.key === "=") {
      rescale(p, 1.25);
    } else if (event.key === "-") {
      rescale(p, 0.8);
    } else if (event.key.toLowerCase() === "f") {
      flip(p);
    } else if (event.key === "Enter" || event.key === " ") {
      select(p.id);
    } else {
      return;
    }
    event.preventDefault();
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

  function renderItems() {
    const list = PROP_CATALOG.filter((d) => activeCategory === "all" || d.cat === activeCategory);
    itemsEl.replaceChildren(
      ...list.map((def) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dock-item";
        button.dataset.type = def.id;
        button.title = `วาง${def.name}`;

        const img = new Image();
        img.src = `${PROP_ASSET_PATH}/${def.id}.png`;
        img.alt = "";
        img.draggable = false;
        img.loading = "lazy";

        const label = document.createElement("span");
        label.textContent = def.name;
        button.append(img, label);
        return button;
      }),
    );
    itemsEl.scrollLeft = 0;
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
    if (justDragged) {
      justDragged = false;
      return;
    }
    addProp(item.dataset.type);
    setDockOpen(false);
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
      justDragged = true;
      window.addEventListener("pointerup", () => setTimeout(() => (justDragged = false), 0), { once: true });
      beginDrag(p, el, e, w / 2, h / 2, () => setDockOpen(false));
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

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!dock.hidden) setDockOpen(false);
    else select(null);
  });

  window.addEventListener("resize", () => {
    props.forEach((p) => {
      clampProp(p);
      const el = elementFor(p.id);
      if (el) apply(p, el);
    });
    save();
  });

  renderTabs();
  renderItems();
  renderProps();
})();
