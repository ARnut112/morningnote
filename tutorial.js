(() => {
  const TUTORIAL_SEEN_KEY = "morningnote.tutorial-seen.v1";

  const STEPS = [
    {
      target: null,
      eyebrow: "WELCOME TO MORNINGNOTE",
      title: "ยินดีต้อนรับสู่ Morningnote ✳",
      body: "พื้นที่โต๊ะทำงานเล็ก ๆ สำหรับจดโน้ต ตกแต่งพร็อพ และจัดบรรยากาศในแบบของคุณ ข้อมูลทั้งหมดจะถูกเก็บไว้ในเบราว์เซอร์เครื่องนี้อัตโนมัติ",
      tip: "ใช้เวลาเรียนรู้สั้น ๆ ไม่ถึง 1 นาที",
    },
    {
      target: "#open-workspace-menu",
      eyebrow: "WORKSPACE MENU",
      title: "เมนูโต๊ะทำงาน",
      body: "แตะมุมนี้เพื่อเปลี่ยนบรรยากาศ (ช่วงเย็น, กลางคืน, ฝนตก, คืนซอมบี้), ค้นหาโน้ต, ถ่ายภาพโต๊ะ, สำรอง/กู้คืนไฟล์ข้อมูล หรือเปิดดูวิธีใช้งานอีกครั้งได้ทุกเมื่อ",
      placement: "bottom",
    },
    {
      target: "#toggle-decor",
      eyebrow: "PROP DOCK",
      title: "เพิ่มพร็อพตกแต่งโต๊ะ",
      body: "กดปุ่ม + เพื่อเปิดคลังพร็อพ เลือกหยิบเครื่องเขียน กระดาษ ของบนโต๊ะ เครื่องดื่ม และของตกแต่งน่ารัก ๆ มาวางบนฉากได้ตามใจเลย",
      placement: "top",
    },
    {
      target: "#wall-surface",
      eyebrow: "ARRANGE & ORGANIZE",
      title: "จัดวาง ลากย้าย และย่อ/ขยาย",
      body: "ลากพร็อพหรือโน้ตไปวางตรงไหนก็ได้บนผนังและโต๊ะทำงาน คลิกเลือกพร็อพเพื่อย่อ/ขยาย พลิกกลับด้าน หรือดับเบิลคลิกเพื่อนำออกได้",
      placement: "bottom",
    },
    {
      target: null,
      eyebrow: "INTERACTIVE PROPS",
      title: "พร็อพพิเศษที่โต้ตอบได้จริง",
      body: "ลองหยิบพร็อพเหล่านี้มาวาง แล้วกดใช้งานดูสิ:",
      features: [
        { icon: "📝", name: "กระดาษโน้ต / หัวใจ / หน้ายิ้ม", desc: "เขียนบันทึกแล้วปักย่อไว้บนผนัง" },
        { icon: "⏱️", name: "นาฬิกาดิจิทัล", desc: "เปิดโหมดโฟกัสจับเวลา 25 นาที" },
        { icon: "📅", name: "ปฏิทินตั้งโต๊ะ", desc: "จดนัดหมายและวันสำคัญประจำวัน" },
        { icon: "🖥️", name: "จอคอมพิวเตอร์", desc: "วางลิงก์ YouTube เพื่อเล่นบนจอ" },
        { icon: "🖼️", name: "กรอบรูป", desc: "อัปโหลดรูปและแปลงเป็น Pixel Art" },
      ],
    },
    {
      target: null,
      eyebrow: "ALL SET!",
      title: "พร้อมเริ่มจัดโต๊ะทำงานแล้ว!",
      body: "ทุกอย่างพร้อมแล้ว ลองเพิ่มพร็อพชิ้นแรกหรือจดโน้ตใบแรกได้เลย หากอยากทบทวนอีกครั้ง กดปุ่ม \"วิธีใช้งาน\" ในเมนูโต๊ะทำงานได้ตลอดเวลา",
      tip: "เคล็ดลับ: แนะนำให้ดาวน์โหลดไฟล์สำรองเป็นระยะหากต้องการย้ายเครื่อง",
    },
  ];

  let active = false;
  let currentIndex = 0;
  let returnFocusEl = null;
  let overlay = null;
  let spotlight = null;
  let card = null;
  let eyebrowEl = null;
  let titleEl = null;
  let bodyEl = null;
  let extraEl = null;
  let progressEl = null;
  let stepCountEl = null;
  let backBtn = null;
  let skipBtn = null;
  let nextBtn = null;

  function hasSeenTutorial() {
    try {
      return localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markTutorialSeen() {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
    } catch {
      // Ignore storage errors (private mode / full quota).
    }
  }

  function ensureElements() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.className = "tutorial-overlay";
    overlay.id = "tutorial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "tutorial-title");
    overlay.hidden = true;

    spotlight = document.createElement("div");
    spotlight.className = "tutorial-spotlight";
    spotlight.setAttribute("aria-hidden", "true");

    card = document.createElement("div");
    card.className = "tutorial-card";
    card.innerHTML = `
      <div class="tutorial-card-head">
        <span class="tutorial-pin" aria-hidden="true"></span>
        <div class="tutorial-head-copy">
          <p class="tutorial-eyebrow" id="tutorial-eyebrow"></p>
          <h2 class="tutorial-title" id="tutorial-title"></h2>
        </div>
        <button class="tutorial-close" id="tutorial-close" type="button" aria-label="ปิดคู่มือ">×</button>
      </div>
      <p class="tutorial-body" id="tutorial-body"></p>
      <div class="tutorial-extra" id="tutorial-extra"></div>
      <div class="tutorial-footer">
        <div class="tutorial-progress-wrap">
          <div class="tutorial-dots" id="tutorial-dots" aria-hidden="true"></div>
          <span class="tutorial-step-count" id="tutorial-step-count"></span>
        </div>
        <div class="tutorial-actions">
          <button class="tutorial-btn tutorial-btn-ghost" id="tutorial-skip" type="button">ข้าม</button>
          <button class="tutorial-btn tutorial-btn-secondary" id="tutorial-back" type="button">ย้อนกลับ</button>
          <button class="tutorial-btn tutorial-btn-primary" id="tutorial-next" type="button">ถัดไป</button>
        </div>
      </div>
    `;

    overlay.append(spotlight, card);
    document.body.appendChild(overlay);

    eyebrowEl = card.querySelector("#tutorial-eyebrow");
    titleEl = card.querySelector("#tutorial-title");
    bodyEl = card.querySelector("#tutorial-body");
    extraEl = card.querySelector("#tutorial-extra");
    progressEl = card.querySelector("#tutorial-dots");
    stepCountEl = card.querySelector("#tutorial-step-count");
    backBtn = card.querySelector("#tutorial-back");
    skipBtn = card.querySelector("#tutorial-skip");
    nextBtn = card.querySelector("#tutorial-next");

    card.querySelector("#tutorial-close").addEventListener("click", () => finish(true));
    skipBtn.addEventListener("click", () => finish(true));
    backBtn.addEventListener("click", () => goTo(currentIndex - 1));
    nextBtn.addEventListener("click", () => {
      if (currentIndex >= STEPS.length - 1) {
        finish(true);
      } else {
        goTo(currentIndex + 1);
      }
    });

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay || event.target === spotlight) {
        if (currentIndex < STEPS.length - 1) {
          goTo(currentIndex + 1);
        } else {
          finish(true);
        }
      }
    });
  }

  function isElementVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== "hidden";
  }

  function positionStep(step) {
    const targetEl = step.target ? document.querySelector(step.target) : null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 16;

    if (!isElementVisible(targetEl)) {
      spotlight.classList.add("is-hidden");
      overlay.classList.add("is-centered");
      card.style.left = "";
      card.style.top = "";
      card.style.transform = "";
      return;
    }

    const rect = targetEl.getBoundingClientRect();
    const pad = 8;
    const spotLeft = Math.max(4, rect.left - pad);
    const spotTop = Math.max(4, rect.top - pad);
    const spotWidth = Math.min(vw - 8 - spotLeft, rect.width + pad * 2);
    const spotHeight = Math.min(vh - 8 - spotTop, rect.height + pad * 2);

    spotlight.classList.remove("is-hidden");
    overlay.classList.remove("is-centered");
    spotlight.style.left = `${spotLeft}px`;
    spotlight.style.top = `${spotTop}px`;
    spotlight.style.width = `${Math.max(24, spotWidth)}px`;
    spotlight.style.height = `${Math.max(24, spotHeight)}px`;

    // Measure card size after content update.
    card.style.transform = "none";
    const cardRect = card.getBoundingClientRect();
    const gap = 16;

    let left = spotLeft + spotWidth / 2 - cardRect.width / 2;
    let top;

    const spaceBelow = vh - (spotTop + spotHeight) - margin;
    const spaceAbove = spotTop - margin;
    const preferTop = step.placement === "top";

    if (preferTop && spaceAbove >= cardRect.height + gap) {
      top = spotTop - cardRect.height - gap;
    } else if (!preferTop && spaceBelow >= cardRect.height + gap) {
      top = spotTop + spotHeight + gap;
    } else if (spaceBelow >= spaceAbove && spaceBelow >= cardRect.height * 0.6) {
      top = spotTop + spotHeight + gap;
    } else if (spaceAbove >= cardRect.height * 0.6) {
      top = spotTop - cardRect.height - gap;
    } else {
      top = (vh - cardRect.height) / 2;
    }

    left = Math.max(margin, Math.min(left, vw - cardRect.width - margin));
    top = Math.max(margin, Math.min(top, vh - cardRect.height - margin));

    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function renderStep() {
    const step = STEPS[currentIndex];
    eyebrowEl.textContent = step.eyebrow;
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body;

    extraEl.innerHTML = "";
    if (Array.isArray(step.features) && step.features.length > 0) {
      const list = document.createElement("ul");
      list.className = "tutorial-feature-list";
      for (const item of step.features) {
        const li = document.createElement("li");
        const icon = document.createElement("span");
        icon.className = "tutorial-feature-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.icon;
        const copy = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = item.name;
        const span = document.createElement("span");
        span.textContent = item.desc;
        copy.append(strong, span);
        li.append(icon, copy);
        list.appendChild(li);
      }
      extraEl.appendChild(list);
      extraEl.hidden = false;
    } else if (step.tip) {
      const tip = document.createElement("p");
      tip.className = "tutorial-tip";
      tip.textContent = step.tip;
      extraEl.appendChild(tip);
      extraEl.hidden = false;
    } else {
      extraEl.hidden = true;
    }

    progressEl.innerHTML = "";
    STEPS.forEach((_, idx) => {
      const dot = document.createElement("span");
      dot.className = "tutorial-dot";
      if (idx === currentIndex) dot.classList.add("is-active");
      else if (idx < currentIndex) dot.classList.add("is-done");
      progressEl.appendChild(dot);
    });
    stepCountEl.textContent = `${currentIndex + 1} / ${STEPS.length}`;

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === STEPS.length - 1;
    backBtn.hidden = isFirst;
    skipBtn.hidden = isLast;
    nextBtn.textContent = isLast ? "เริ่มใช้งานเลย!" : "ถัดไป";

    requestAnimationFrame(() => positionStep(step));
  }

  function goTo(index) {
    if (index < 0 || index >= STEPS.length) return;
    currentIndex = index;
    renderStep();
  }

  function handleKeydown(event) {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      finish(true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (currentIndex < STEPS.length - 1) goTo(currentIndex + 1);
      else finish(true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (currentIndex > 0) goTo(currentIndex - 1);
    }
  }

  function handleViewportChange() {
    if (!active) return;
    positionStep(STEPS[currentIndex]);
  }

  function start() {
    const menuDialog = document.querySelector("#workspace-menu-dialog");
    if (menuDialog?.open) {
      menuDialog.close();
    }

    ensureElements();
    returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    active = true;
    currentIndex = 0;
    overlay.hidden = false;
    document.body.classList.add("tutorial-active");
    renderStep();
    nextBtn.focus({ preventScroll: true });

    window.addEventListener("keydown", handleKeydown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
  }

  function finish(saveSeen = true) {
    if (!active) return;
    active = false;
    if (saveSeen) markTutorialSeen();
    overlay.hidden = true;
    overlay.classList.remove("is-centered");
    document.body.classList.remove("tutorial-active");
    window.removeEventListener("keydown", handleKeydown);
    window.removeEventListener("resize", handleViewportChange);
    window.removeEventListener("scroll", handleViewportChange, true);

    if (returnFocusEl?.isConnected) {
      returnFocusEl.focus({ preventScroll: true });
    }
    returnFocusEl = null;
  }

  function reset() {
    try {
      localStorage.removeItem(TUTORIAL_SEEN_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  function init() {
    const openTutorialBtn = document.querySelector("#open-tutorial");
    if (openTutorialBtn) {
      openTutorialBtn.addEventListener("click", () => {
        start();
      });
    }

    // Show tutorial automatically on first visit when no dialog is open
    // and the device is not showing the portrait orientation prompt.
    if (!hasSeenTutorial()) {
      const hasOpenDialog = document.querySelector("dialog[open]");
      const isPortraitPrompt = window.matchMedia(
        "(max-width: 950px) and (orientation: portrait) and (pointer: coarse)",
      ).matches;
      if (!hasOpenDialog && !isPortraitPrompt) {
        window.setTimeout(() => {
          if (!document.querySelector("dialog[open]") && !hasSeenTutorial()) {
            start();
          }
        }, 650);
      }
    }
  }

  window.MorningnoteTutorial = { start, close: () => finish(false), reset };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
