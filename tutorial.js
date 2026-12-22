(() => {
  const TUTORIAL_SEEN_KEY = "morningnote.tutorial-seen.v1";

  function isStandalone() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    const ua = navigator.userAgent || "";
    const iOSDevice = /iPad|iPhone|iPod/i.test(ua);
    const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
    return iOSDevice || iPadOS;
  }

  function isAndroid() {
    return /Android/i.test(navigator.userAgent || "");
  }

  function isMobileOrTablet() {
    return isIOS() || isAndroid() || window.matchMedia("(pointer: coarse)").matches;
  }

  function detectDefaultPlatform() {
    if (isIOS()) return "ios";
    return "android";
  }

  const INSTALL_GUIDES = {
    ios: {
      label: "iPhone / iPad",
      note: "iPhone/iPad ไม่ใช้ไฟล์ APK ให้เปิดเว็บ https:// ใน Safari แล้วเพิ่มไปยังหน้าจอโฮม",
      steps: [
        { num: "1", title: "กดปุ่มแชร์ (Share)", desc: "ไอคอนสี่เหลี่ยมมีลูกศรชี้ขึ้น บนแถบเครื่องมือ Safari", illustration: "ios-share" },
        { num: "2", title: "เลือก \"เพิ่มไปยังหน้าจอโฮม\"", desc: "หรือ \"Add to Home Screen\" ในรายการที่เด้งขึ้นมา", illustration: "ios-home-screen" },
        { num: "3", title: "กด \"เพิ่ม\" (Add)", desc: "เปิด Morningnote จากไอคอนบนหน้าจอโฮมเพื่อใช้งานเต็มจอ", illustration: "ios-add" },
      ],
    },
    android: {
      label: "Android / Chrome",
      note: "เปิดเว็บไซต์ผ่าน https:// ใน Chrome แล้วติดตั้งจากเมนูโต๊ะทำงาน เพื่อใช้งานแบบเต็มหน้าจอ",
      steps: [
        { num: "1", title: "เปิดเมนูโต๊ะทำงาน (มุมซ้ายบน)", desc: "แตะโลโก้ Morningnote ด้านบนซ้ายเพื่อเปิดเมนู", illustration: "android-menu" },
        { num: "2", title: "กด \"ติดตั้งแอป Morningnote\"", desc: "หากไม่พบปุ่ม ให้แตะเมนู ⋮ ของ Chrome แล้วเลือก \"ติดตั้งแอป\" หรือ \"เพิ่มลงหน้าจอหลัก\"", illustration: "android-install" },
        { num: "3", title: "ยืนยันการติดตั้ง", desc: "เปิด Morningnote จากหน้าจอโฮม เพื่อแสดงผลเต็มจอ", illustration: "android-confirm" },
      ],
    },
  };
  const INSTALL_ILLUSTRATIONS = {
    "ios-share": { surface: "Safari", context: "morningnote.app", target: "แชร์เว็บไซต์", icon: "↑", hint: "แตะปุ่มแชร์" },
    "ios-home-screen": { surface: "เมนูแชร์ iPhone / iPad", context: "ตัวเลือก", target: "เพิ่มไปยังหน้าจอโฮม", icon: "⌂", hint: "เลือกเมนูนี้" },
    "ios-add": { surface: "เพิ่มไปยังหน้าจอโฮม", context: "Morningnote", target: "เพิ่ม", icon: "+", hint: "กดเพิ่ม" },
    "android-menu": { surface: "เมนู Morningnote", context: "มุมซ้ายบน", target: "โลโก้ Morningnote", icon: "✳", hint: "แตะโลโก้" },
    "android-install": { surface: "เมนูติดตั้ง", context: "Chrome", target: "ติดตั้งแอป", icon: "↓", hint: "เลือกติดตั้งแอป" },
    "android-confirm": { surface: "ยืนยันการติดตั้ง", context: "Morningnote", target: "ติดตั้ง", icon: "↓", hint: "ยืนยัน" },
  };

  function buildSteps() {
    const mobile = isMobileOrTablet();
    const standalone = isStandalone();
    const steps = [
      {
        target: null,
        eyebrow: "WELCOME TO MORNINGNOTE",
        title: mobile ? "ยินดีต้อนรับสู่ Morningnote ✳" : "ยินดีต้อนรับสู่ Morningnote ✳",
        body: mobile
          ? standalone
            ? "บนมือถือ/iPad แนะนำให้หมุนหน้าจอเป็นแนวนอนเพื่อเห็นโต๊ะได้เต็มขึ้น คุณเปิดจากไอคอนหน้าจอโฮม จึงใช้งานแบบเต็มจอโดยไม่มีแถบเบราว์เซอร์ ข้อมูลเก็บไว้ในเครื่องนี้อัตโนมัติ"
            : "บนมือถือ/iPad แนะนำให้หมุนหน้าจอเป็นแนวนอนเพื่อเห็นโต๊ะได้เต็มขึ้น หากติดตั้ง Morningnote ไว้หน้าจอโฮมแล้ว ให้เปิดจากไอคอนเพื่อใช้งานเต็มจอและซ่อนแถบเบราว์เซอร์ ข้อมูลเก็บไว้ในเครื่องนี้อัตโนมัติ"
          : "พื้นที่โต๊ะทำงานเล็ก ๆ สำหรับจดโน้ต ตกแต่งพร็อพ และจัดบรรยากาศในแบบของคุณ ข้อมูลทั้งหมดจะถูกเก็บไว้ในเบราว์เซอร์เครื่องนี้อัตโนมัติ",
        tip: mobile ? "ใช้เวลาเรียนรู้สั้น ๆ ไม่ถึง 1 นาที" : "ใช้เวลาเรียนรู้สั้น ๆ ไม่ถึง 1 นาที",
      },
      {
        target: "#open-workspace-menu",
        eyebrow: "WORKSPACE MENU",
        title: "เมนูโต๊ะทำงาน",
        body: "แตะมุมนี้เพื่อเปลี่ยนบรรยากาศ (ช่วงเย็น, กลางคืน, ฝนตก, คืนซอมบี้), ค้นหาโน้ต, ถ่ายภาพโต๊ะ, สำรอง/กู้คืนไฟล์ข้อมูล, ติดตั้งแอปเต็มจอ หรือเปิดดูวิธีใช้งานอีกครั้งได้ทุกเมื่อ",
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
        body: "ลากพร็อพหรือโน้ตไปวางตรงไหนก็ได้บนผนังและโต๊ะทำงาน แตะเลือกพร็อพเพื่อย่อ/ขยาย พลิกกลับด้าน หรือดับเบิลคลิก/แตะซ้ำตามปุ่มควบคุมเพื่อนำออกได้",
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
    ];

    if (mobile && !standalone) {
      steps.push({
        target: null,
        eyebrow: "FULLSCREEN APP",
        title: "ติดตั้งแอปเพื่อแสดงผลเต็มจอ 📲",
        body: "ติดตั้ง Morningnote ลงหน้าจอโฮมของมือถือหรือ iPad เพื่อให้ไม่มีแถบเบราว์เซอร์บังโต๊ะทำงาน:",
        installGuide: true,
      });
    }

    steps.push({
      target: null,
      eyebrow: "ALL SET!",
      title: "พร้อมเริ่มจัดโต๊ะทำงานแล้ว!",
      body: standalone
        ? "คุณใช้งานแบบเต็มหน้าจออยู่แล้ว ลองเพิ่มพร็อพชิ้นแรกหรือจดโน้ตใบแรกได้เลย หากอยากทบทวนอีกครั้ง กดปุ่ม \"วิธีใช้งาน\" ในเมนูโต๊ะทำงานได้ตลอดเวลา"
        : "ทุกอย่างพร้อมแล้ว ลองเพิ่มพร็อพชิ้นแรกหรือจดโน้ตใบแรกได้เลย หากอยากดูวิธีใช้งานหรือวิธีติดตั้งแอปเต็มจอ กดได้จากเมนูโต๊ะทำงานตลอดเวลา",
      tip: "เคล็ดลับ: แนะนำให้ดาวน์โหลดไฟล์สำรองเป็นระยะหากต้องการย้ายเครื่อง",
    });

    return steps;
  }

  let active = false;
  let mode = "tour"; // "tour" | "install"
  let activeSteps = [];
  let currentIndex = 0;
  let activeInstallPlatform = detectDefaultPlatform();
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
  let progressWrapEl = null;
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
        <div class="tutorial-progress-wrap" id="tutorial-progress-wrap">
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
    progressWrapEl = card.querySelector("#tutorial-progress-wrap");
    progressEl = card.querySelector("#tutorial-dots");
    stepCountEl = card.querySelector("#tutorial-step-count");
    backBtn = card.querySelector("#tutorial-back");
    skipBtn = card.querySelector("#tutorial-skip");
    nextBtn = card.querySelector("#tutorial-next");

    card.querySelector("#tutorial-close").addEventListener("click", () => finish(mode === "tour"));
    skipBtn.addEventListener("click", () => finish(mode === "tour"));
    backBtn.addEventListener("click", () => goTo(currentIndex - 1));
    nextBtn.addEventListener("click", () => {
      if (mode === "install" || currentIndex >= activeSteps.length - 1) {
        finish(mode === "tour");
      } else {
        goTo(currentIndex + 1);
      }
    });

    overlay.addEventListener("click", (event) => {
      if (event.target === overlay || event.target === spotlight) {
        if (mode === "install" || currentIndex >= activeSteps.length - 1) {
          finish(mode === "tour");
        } else {
          goTo(currentIndex + 1);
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
    const margin = 14;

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

    card.style.transform = "none";
    const cardRect = card.getBoundingClientRect();
    const gap = 14;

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

  function renderInstallGuideContent(container) {
    const tabs = document.createElement("div");
    tabs.className = "tutorial-platform-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "เลือกอุปกรณ์ที่ใช้งาน");

    for (const key of ["ios", "android"]) {
      const info = INSTALL_GUIDES[key];
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "tutorial-platform-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(activeInstallPlatform === key));
      if (activeInstallPlatform === key) tab.classList.add("is-active");
      tab.textContent = info.label;
      tab.addEventListener("click", () => {
        activeInstallPlatform = key;
        renderStep();
        extraEl.querySelector(`.tutorial-platform-tab.is-active`)?.focus({ preventScroll: true });
      });
      tabs.appendChild(tab);
    }

    const currentGuide = INSTALL_GUIDES[activeInstallPlatform];
    const list = document.createElement("ol");
    list.className = "tutorial-install-steps";
    for (const item of currentGuide.steps) {
      const li = document.createElement("li");
      const badge = document.createElement("span");
      badge.className = "tutorial-step-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = item.num;
      const copy = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const desc = document.createElement("span");
      desc.textContent = item.desc;
      copy.append(strong, desc);
      const illustration = createInstallIllustration(item.illustration);
      if (illustration) copy.appendChild(illustration);
      li.append(badge, copy);
      list.appendChild(li);
    }

    const note = document.createElement("p");
    note.className = "tutorial-tip";
    note.textContent = currentGuide.note;

    container.append(tabs, list, note);
  }

  function createInstallIllustration(id) {
    const illustration = INSTALL_ILLUSTRATIONS[id];
    if (!illustration) return null;

    const figure = document.createElement("figure");
    figure.className = "tutorial-install-illustration";
    figure.setAttribute(
      "aria-label",
      `ภาพตัวอย่าง ${illustration.surface}: ${illustration.hint}`,
    );
    figure.setAttribute("role", "img");

    const surface = document.createElement("span");
    surface.className = "tutorial-install-illustration-surface";
    surface.textContent = `ตัวอย่างหน้าจอ · ${illustration.surface}`;
    const context = document.createElement("span");
    context.className = "tutorial-install-illustration-context";
    context.textContent = illustration.context;
    const target = document.createElement("span");
    target.className = "tutorial-install-illustration-target";
    const icon = document.createElement("span");
    icon.className = "tutorial-install-illustration-icon";
    icon.textContent = illustration.icon;
    const targetText = document.createElement("span");
    targetText.textContent = illustration.target;
    target.append(icon, targetText);
    const hint = document.createElement("figcaption");
    hint.className = "tutorial-install-illustration-hint";
    hint.textContent = `↓ ${illustration.hint}`;
    figure.append(surface, context, target, hint);
    return figure;
  }

  function renderStep() {
    const step = activeSteps[currentIndex];
    eyebrowEl.textContent = step.eyebrow;
    titleEl.textContent = step.title;
    bodyEl.textContent = step.body;

    extraEl.innerHTML = "";
    if (step.installGuide) {
      renderInstallGuideContent(extraEl);
      extraEl.hidden = false;
    } else if (Array.isArray(step.features) && step.features.length > 0) {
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

    if (mode === "install") {
      progressWrapEl.hidden = true;
      backBtn.hidden = true;
      skipBtn.hidden = true;
      nextBtn.textContent = "เข้าใจแล้ว";
    } else {
      progressWrapEl.hidden = false;
      progressEl.innerHTML = "";
      activeSteps.forEach((_, idx) => {
        const dot = document.createElement("span");
        dot.className = "tutorial-dot";
        if (idx === currentIndex) dot.classList.add("is-active");
        else if (idx < currentIndex) dot.classList.add("is-done");
        progressEl.appendChild(dot);
      });
      stepCountEl.textContent = `${currentIndex + 1} / ${activeSteps.length}`;

      const isFirst = currentIndex === 0;
      const isLast = currentIndex === activeSteps.length - 1;
      backBtn.hidden = isFirst;
      skipBtn.hidden = isLast;
      nextBtn.textContent = isLast ? "เริ่มใช้งานเลย!" : "ถัดไป";
    }

    requestAnimationFrame(() => positionStep(step));
  }

  function goTo(index) {
    if (index < 0 || index >= activeSteps.length) return;
    currentIndex = index;
    renderStep();
  }

  function handleKeydown(event) {
    if (!active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      finish(mode === "tour");
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (mode === "install" || currentIndex >= activeSteps.length - 1) finish(mode === "tour");
      else goTo(currentIndex + 1);
    } else if (event.key === "ArrowLeft" && mode === "tour") {
      event.preventDefault();
      if (currentIndex > 0) goTo(currentIndex - 1);
    }
  }

  function handleViewportChange() {
    if (!active) return;
    positionStep(activeSteps[currentIndex]);
  }

  function openWithSteps(steps, nextMode, explicitReturnFocus = null) {
    const menuDialog = document.querySelector("#workspace-menu-dialog");
    const openedFromMenu = Boolean(
      menuDialog?.open ||
        (document.activeElement instanceof Node && menuDialog?.contains(document.activeElement)),
    );
    if (menuDialog?.open) {
      menuDialog.close();
    }

    ensureElements();
    returnFocusEl =
      explicitReturnFocus instanceof HTMLElement
        ? explicitReturnFocus
        : openedFromMenu
          ? document.querySelector("#open-workspace-menu")
          : document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
    mode = nextMode;
    activeSteps = steps;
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

  function start(returnFocus = null) {
    openWithSteps(buildSteps(), "tour", returnFocus);
  }

  function openInstallGuide(returnFocus = null) {
    activeInstallPlatform = detectDefaultPlatform();
    const standalone = isStandalone();
    openWithSteps(
      [
        {
          target: null,
          eyebrow: "FULLSCREEN ON MOBILE & IPAD",
          title: standalone
            ? "กำลังใช้งานแบบเต็มหน้าจออยู่แล้ว ✓"
            : "ติดตั้งแอปเพื่อใช้งานเต็มหน้าจอ 📲",
          body: standalone
            ? "คุณเปิด Morningnote จากหน้าจอโฮมแบบเต็มหน้าจอเรียบร้อยแล้ว หากต้องการติดตั้งบนเครื่องอื่น สามารถเลือกดูขั้นตอนด้านล่างได้"
            : "ติดตั้ง Morningnote ลงหน้าจอโฮมของมือถือหรือ iPad เพื่อให้แสดงผลเต็มหน้าจอและเข้าใช้งานได้เหมือนแอปทั่วไป",
          installGuide: true,
        },
      ],
      "install",
      returnFocus,
    );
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
    const menuTrigger = document.querySelector("#open-workspace-menu");
    const openTutorialBtn = document.querySelector("#open-tutorial");
    if (openTutorialBtn) {
      openTutorialBtn.addEventListener("click", () => start(menuTrigger));
    }

    const openInstallGuideBtn = document.querySelector("#open-install-guide");
    if (openInstallGuideBtn) {
      if (isStandalone()) {
        openInstallGuideBtn.hidden = true;
      } else {
        openInstallGuideBtn.addEventListener("click", () => openInstallGuide(menuTrigger));
      }
    }

    window.addEventListener("appinstalled", () => {
      if (openInstallGuideBtn) openInstallGuideBtn.hidden = true;
    });

    if (!hasSeenTutorial()) {
      const hasOpenDialog = document.querySelector("dialog[open]");
      if (!hasOpenDialog) {
        window.setTimeout(() => {
          if (!document.querySelector("dialog[open]") && !hasSeenTutorial()) {
            start();
          }
        }, 650);
      }
    }
  }

  window.MorningnoteTutorial = {
    start,
    openInstallGuide,
    close: () => finish(false),
    reset,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
