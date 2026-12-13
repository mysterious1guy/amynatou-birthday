const PAGES = [
  { src: "assets/pages/couverture-sweet-19.png", title: "Couverture — Sweet 19" },
  { src: "assets/pages/page2-calendrier.png", title: "Calendrier" },
  { src: "assets/pages/page-famille-maman.png", title: "Famille — Maman" },
  { src: "assets/pages/page-famille-grande-soeur.png", title: "Famille — Grande Sœur" },
  { src: "assets/pages/page-famille-frere.png", title: "Famille — Frère" },
  { src: "assets/pages/page-famille-mouhamed.png", title: "Famille — Mouhamed" },
  { src: "assets/pages/page-famille-rabia.png", title: "Famille — Rabia" },
  { src: "assets/pages/page-amis.png", title: "Amis" },
  { src: "assets/pages/page-perso-007.png", title: "007" },
  { src: "assets/pages/page-perso-fall.png", title: "Fall" },
  { src: "assets/pages/page-perso-florence.png", title: "Florence" },
  { src: "assets/pages/page-perso-goobar55.png", title: "Goobar55" },
  { src: "assets/pages/page-perso-mgp.png", title: "MGP" },
  { src: "assets/pages/page-perso-oupha.png", title: "Oupha" },
];

const bookEl = document.getElementById("book");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const pageCounterEl = document.getElementById("pageCounter");
const progressFillEl = document.getElementById("progressFill");
const hintTextEl = document.getElementById("hintText");
const thumbsDrawer = document.getElementById("thumbsDrawer");
const thumbsGrid = document.getElementById("thumbsGrid");
const thumbsToggle = document.getElementById("thumbsToggle");
const thumbsClose = document.getElementById("thumbsClose");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const layoutToggle = document.getElementById("layoutToggle");
const layoutLabel = document.getElementById("layoutLabel");

// Zoom Modal elements
const zoomOpenBtn = document.getElementById("zoomOpenBtn");
const zoomModal = document.getElementById("zoomModal");
const zoomTitle = document.getElementById("zoomTitle");
const zoomImg = document.getElementById("zoomImg");
const zoomCanvas = document.getElementById("zoomCanvas");
const zoomLevelEl = document.getElementById("zoomLevel");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const zoomResetBtn = document.getElementById("zoomResetBtn");
const zoomCloseBtn = document.getElementById("zoomCloseBtn");
const zoomPrevBtn = document.getElementById("zoomPrevBtn");
const zoomNextBtn = document.getElementById("zoomNextBtn");

let forceSingleDesktop = false;
let isSingleMode = window.innerWidth <= 820 || forceSingleDesktop;
let currentStep = 0; // En spread: nombre de feuilles tournées (0..7). En single: index de page (0..14).
let sheets = [];
let touchStartX = null;
let touchStartY = null;

// Zoom state
let zoomPageIndex = 0;
let zoomScale = 1;
let panX = 0;
let panY = 0;
let isDraggingZoom = false;
let dragStartX = 0;
let dragStartY = 0;
let pinchStartDist = null;
let pinchStartScale = 1;

function createImageFace(page, className, pageIndex) {
  const face = document.createElement("div");
  face.className = `face ${className}`;
  const img = document.createElement("img");
  img.src = page.src;
  img.alt = page.title;
  img.loading = "eager";
  img.decoding = "sync";
  img.draggable = false;
  face.appendChild(img);

  if (typeof pageIndex === "number") {
    face.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      openZoomModal(pageIndex, 1.85);
    });
  }
  return face;
}

function createBackCoverFace(className) {
  const face = document.createElement("div");
  face.className = `face ${className}`;
  face.innerHTML = `
    <div class="back-cover-card">
      <span class="edition-badge">Sweet 19 • Édition Collector</span>
      <h2>Joyeux Anniversaire Amynatou</h2>
      <p>Chaque page de ce magazine garde un souvenir, un sourire et l'affection de ceux qui t'aiment.</p>
      <button class="restart-btn" type="button" id="restartBookBtn">Revenir à la couverture</button>
    </div>
  `;
  return face;
}

function buildBook() {
  bookEl.innerHTML = "";
  sheets = [];
  isSingleMode = window.innerWidth <= 820 || forceSingleDesktop;
  bookEl.classList.toggle("single-mode", isSingleMode);
  if (layoutLabel) {
    layoutLabel.textContent = forceSingleDesktop ? "2 pages" : "1 page";
  }

  if (isSingleMode) {
    // Chaque page est sa propre feuille pour un feuilletage 1-à-1 sur mobile
    PAGES.forEach((page, idx) => {
      const sheet = document.createElement("div");
      sheet.className = "sheet";
      sheet.dataset.index = String(idx);
      sheet.appendChild(createImageFace(page, "face-front", idx));

      const blankBack = document.createElement("div");
      blankBack.className = "face face-back";
      sheet.appendChild(blankBack);

      sheet.addEventListener("click", (e) => handleSheetClick(e, idx));
      bookEl.appendChild(sheet);
      sheets.push(sheet);
    });

    // Feuille finale (4e de couverture)
    const endSheet = document.createElement("div");
    endSheet.className = "sheet";
    endSheet.dataset.index = String(PAGES.length);
    endSheet.appendChild(createBackCoverFace("face-front"));
    const endBack = document.createElement("div");
    endBack.className = "face face-back";
    endSheet.appendChild(endBack);
    endSheet.addEventListener("click", (e) => {
      if (e.target.closest("#restartBookBtn")) {
        goToStep(0);
      } else {
        handleSheetClick(e, PAGES.length);
      }
    });
    bookEl.appendChild(endSheet);
    sheets.push(endSheet);

    hintTextEl.textContent = "Touchez le bord droit ou balayez pour tourner les pages";
  } else {
    // Mode Magazine 2 pages (7 feuilles recto-verso pour 14 pages + 4e de couverture)
    const totalSheets = Math.ceil((PAGES.length + 1) / 2);
    for (let s = 0; s < totalSheets; s++) {
      const frontIdx = s * 2;
      const backIdx = s * 2 + 1;
      const frontPage = PAGES[frontIdx];
      const backPage = PAGES[backIdx];

      const sheet = document.createElement("div");
      sheet.className = "sheet";
      sheet.dataset.index = String(s);

      sheet.appendChild(
        frontPage ? createImageFace(frontPage, "face-front", frontIdx) : createBackCoverFace("face-front")
      );
      sheet.appendChild(
        backPage ? createImageFace(backPage, "face-back", backIdx) : createBackCoverFace("face-back")
      );

      sheet.addEventListener("click", (e) => {
        if (e.target.closest("#restartBookBtn")) {
          e.stopPropagation();
          goToStep(0);
          return;
        }
        handleSheetClick(e, s);
      });

      bookEl.appendChild(sheet);
      sheets.push(sheet);
    }

    hintTextEl.textContent = "Cliquez sur une page ou utilisez ← / → pour feuilleter le magazine";
  }

  const maxStep = getMaxStep();
  if (currentStep > maxStep) currentStep = maxStep;
  renderBookState();
}

function getMaxStep() {
  // En mode 2 pages, la dernière feuille (4e de couverture) s'affiche à droite
  // face à la dernière photo (Oupha) à gauche : on s'arrête donc à sheets.length - 1.
  return isSingleMode ? PAGES.length : sheets.length - 1;
}

function handleSheetClick(e, sheetIndex) {
  if (isSingleMode) {
    const rect = bookEl.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width * 0.32 && currentStep > 0) {
      prevPage();
    } else if (currentStep < getMaxStep()) {
      nextPage();
    }
    return;
  }

  // En mode 2 pages : cliquer sur une feuille non tournée (à droite) avance,
  // cliquer sur une feuille tournée (à gauche) recule.
  if (sheetIndex >= currentStep) {
    nextPage();
  } else {
    prevPage();
  }
}

function renderBookState() {
  const maxStep = getMaxStep();

  sheets.forEach((sheet, idx) => {
    const isFlipped = idx < currentStep;
    sheet.classList.toggle("flipped", isFlipped);

    // Empilement 3D : les feuilles à droite sont empilées par ordre croissant,
    // les feuilles tournées à gauche par ordre décroissant.
    if (isFlipped) {
      sheet.style.zIndex = String(idx + 1);
    } else {
      sheet.style.zIndex = String(sheets.length - idx + 10);
    }
  });

  if (!isSingleMode) {
    bookEl.classList.toggle("is-cover", currentStep === 0);
    bookEl.classList.remove("is-back");
  } else {
    bookEl.classList.remove("is-cover", "is-back");
  }

  prevBtn.disabled = currentStep === 0;
  nextBtn.disabled = currentStep === maxStep;

  updateCounterAndProgress(maxStep);
  updateActiveThumb();
}

function updateCounterAndProgress(maxStep) {
  const pct = maxStep > 0 ? (currentStep / maxStep) * 100 : 0;
  progressFillEl.style.width = `${pct}%`;

  if (isSingleMode) {
    if (currentStep === 0) {
      pageCounterEl.textContent = "Couverture";
    } else if (currentStep >= PAGES.length) {
      pageCounterEl.textContent = "Fin";
    } else {
      pageCounterEl.textContent = `${currentStep + 1} / ${PAGES.length}`;
    }
  } else {
    if (currentStep === 0) {
      pageCounterEl.textContent = "Couverture";
    } else if (currentStep === maxStep) {
      pageCounterEl.textContent = `Page ${PAGES.length} & Fin`;
    } else {
      const leftNum = currentStep * 2;
      const rightNum = Math.min(leftNum + 1, PAGES.length);
      pageCounterEl.textContent =
        leftNum === rightNum
          ? `Page ${leftNum} / ${PAGES.length}`
          : `Pages ${leftNum}–${rightNum} / ${PAGES.length}`;
    }
  }
}

function nextPage() {
  if (currentStep < getMaxStep()) {
    currentStep += 1;
    renderBookState();
  }
}

function prevPage() {
  if (currentStep > 0) {
    currentStep -= 1;
    renderBookState();
  }
}

function goToStep(step) {
  currentStep = Math.max(0, Math.min(step, getMaxStep()));
  renderBookState();
}

function goToPageIndex(pageIndex) {
  if (isSingleMode) {
    goToStep(pageIndex);
  } else {
    // pageIndex 0 -> step 0 (cover), pageIndex 1 or 2 -> step 1, pageIndex 3 or 4 -> step 2, etc.
    const step = pageIndex === 0 ? 0 : Math.ceil(pageIndex / 2);
    goToStep(step);
  }
}

function buildThumbnails() {
  thumbsGrid.innerHTML = "";
  PAGES.forEach((page, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "thumb-item";
    btn.dataset.pageIndex = String(idx);
    btn.innerHTML = `
      <img src="${page.src}" alt="${page.title}" loading="lazy" />
      <span class="thumb-label">${idx + 1}. ${page.title}</span>
    `;
    btn.addEventListener("click", () => {
      goToPageIndex(idx);
      closeThumbs();
    });
    thumbsGrid.appendChild(btn);
  });
}

function updateActiveThumb() {
  const items = thumbsGrid.querySelectorAll(".thumb-item");
  items.forEach((item) => {
    const idx = Number(item.dataset.pageIndex);
    let isActive = false;
    if (isSingleMode) {
      isActive = idx === currentStep;
    } else {
      isActive =
        currentStep === 0
          ? idx === 0
          : idx === currentStep * 2 - 1 || idx === currentStep * 2;
    }
    item.classList.toggle("active", isActive);
  });
}

function openThumbs() {
  thumbsDrawer.classList.add("open");
  thumbsDrawer.setAttribute("aria-hidden", "false");
}

function closeThumbs() {
  thumbsDrawer.classList.remove("open");
  thumbsDrawer.setAttribute("aria-hidden", "true");
}

function getPrimaryPageIndex() {
  if (isSingleMode) {
    return Math.min(currentStep, PAGES.length - 1);
  }
  if (currentStep === 0) return 0;
  return Math.min(currentStep * 2 - 1, PAGES.length - 1);
}

function applyZoomTransform() {
  zoomImg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
  zoomLevelEl.textContent = `${Math.round(zoomScale * 100)}%`;
  zoomCanvas.classList.toggle("is-zoomed", zoomScale > 1.02);
}

function setZoomScale(nextScale) {
  zoomScale = Math.max(1, Math.min(3.5, nextScale));
  if (zoomScale <= 1.02) {
    zoomScale = 1;
    panX = 0;
    panY = 0;
  }
  applyZoomTransform();
}

function renderZoomPage() {
  const page = PAGES[zoomPageIndex];
  if (!page) return;
  zoomImg.src = page.src;
  zoomImg.alt = page.title;
  zoomTitle.textContent = `${zoomPageIndex + 1} / ${PAGES.length} — ${page.title}`;
  zoomPrevBtn.disabled = zoomPageIndex === 0;
  zoomNextBtn.disabled = zoomPageIndex === PAGES.length - 1;
}

function openZoomModal(pageIdx = getPrimaryPageIndex(), initialScale = 1.45) {
  zoomPageIndex = Math.max(0, Math.min(pageIdx, PAGES.length - 1));
  panX = 0;
  panY = 0;
  zoomScale = initialScale;
  renderZoomPage();
  applyZoomTransform();
  zoomModal.classList.add("open");
  zoomModal.setAttribute("aria-hidden", "false");
}

function closeZoomModal() {
  zoomModal.classList.remove("open");
  zoomModal.setAttribute("aria-hidden", "true");
}

function switchLayoutMode() {
  forceSingleDesktop = !forceSingleDesktop;
  const nextSingle = window.innerWidth <= 820 || forceSingleDesktop;
  if (nextSingle !== isSingleMode) {
    if (nextSingle) {
      currentStep = currentStep === 0 ? 0 : Math.min(currentStep * 2 - 1, PAGES.length - 1);
    } else {
      currentStep = currentStep === 0 ? 0 : Math.ceil(currentStep / 2);
    }
    buildBook();
  }
}

// Event Listeners
prevBtn.addEventListener("click", prevPage);
nextBtn.addEventListener("click", nextPage);
thumbsToggle.addEventListener("click", openThumbs);
thumbsClose.addEventListener("click", closeThumbs);
layoutToggle?.addEventListener("click", switchLayoutMode);
zoomOpenBtn?.addEventListener("click", () => openZoomModal(getPrimaryPageIndex(), 1.45));

zoomCloseBtn.addEventListener("click", closeZoomModal);
zoomInBtn.addEventListener("click", () => setZoomScale(zoomScale + 0.4));
zoomOutBtn.addEventListener("click", () => setZoomScale(zoomScale - 0.4));
zoomResetBtn.addEventListener("click", () => setZoomScale(1));

zoomPrevBtn.addEventListener("click", () => {
  if (zoomPageIndex > 0) {
    zoomPageIndex -= 1;
    panX = 0;
    panY = 0;
    renderZoomPage();
    applyZoomTransform();
  }
});

zoomNextBtn.addEventListener("click", () => {
  if (zoomPageIndex < PAGES.length - 1) {
    zoomPageIndex += 1;
    panX = 0;
    panY = 0;
    renderZoomPage();
    applyZoomTransform();
  }
});

zoomCanvas.addEventListener("dblclick", () => {
  setZoomScale(zoomScale > 1.2 ? 1 : 2);
});

zoomCanvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoomScale(zoomScale + delta);
  },
  { passive: false }
);

zoomCanvas.addEventListener("mousedown", (e) => {
  if (zoomScale <= 1.02) return;
  isDraggingZoom = true;
  dragStartX = e.clientX - panX;
  dragStartY = e.clientY - panY;
  zoomCanvas.classList.add("is-dragging");
});

window.addEventListener("mousemove", (e) => {
  if (!isDraggingZoom) return;
  panX = e.clientX - dragStartX;
  panY = e.clientY - dragStartY;
  applyZoomTransform();
});

window.addEventListener("mouseup", () => {
  if (!isDraggingZoom) return;
  isDraggingZoom = false;
  zoomCanvas.classList.remove("is-dragging");
});

zoomCanvas.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartScale = zoomScale;
    } else if (e.touches.length === 1 && zoomScale > 1.02) {
      isDraggingZoom = true;
      dragStartX = e.touches[0].clientX - panX;
      dragStartY = e.touches[0].clientY - panY;
    }
  },
  { passive: true }
);

zoomCanvas.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      setZoomScale(pinchStartScale * (dist / pinchStartDist));
    } else if (e.touches.length === 1 && isDraggingZoom) {
      e.preventDefault();
      panX = e.touches[0].clientX - dragStartX;
      panY = e.touches[0].clientY - dragStartY;
      applyZoomTransform();
    }
  },
  { passive: false }
);

zoomCanvas.addEventListener(
  "touchend",
  () => {
    pinchStartDist = null;
    isDraggingZoom = false;
  },
  { passive: true }
);

fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

document.addEventListener("keydown", (e) => {
  const isZoomOpen = zoomModal.classList.contains("open");
  if (isZoomOpen) {
    if (e.key === "Escape") {
      closeZoomModal();
    } else if (e.key === "ArrowRight") {
      zoomNextBtn.click();
    } else if (e.key === "ArrowLeft") {
      zoomPrevBtn.click();
    } else if (e.key === "+" || e.key === "=") {
      setZoomScale(zoomScale + 0.35);
    } else if (e.key === "-") {
      setZoomScale(zoomScale - 0.35);
    }
    return;
  }

  if (e.key === "ArrowRight" || e.key === " ") {
    e.preventDefault();
    nextPage();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    prevPage();
  } else if (e.key === "Escape") {
    closeThumbs();
  }
});

// Swipe tactile
bookEl.addEventListener(
  "touchstart",
  (e) => {
    const touch = e.changedTouches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  },
  { passive: true }
);

bookEl.addEventListener(
  "touchend",
  (e) => {
    if (touchStartX === null || touchStartY === null) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;
    touchStartX = null;
    touchStartY = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) nextPage();
      else prevPage();
    }
  },
  { passive: true }
);

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const nextSingle = window.innerWidth <= 820 || forceSingleDesktop;
    if (nextSingle !== isSingleMode) {
      if (nextSingle) {
        currentStep = currentStep === 0 ? 0 : Math.min(currentStep * 2 - 1, PAGES.length - 1);
      } else {
        currentStep = currentStep === 0 ? 0 : Math.ceil(currentStep / 2);
      }
      buildBook();
    }
  }, 150);
});

buildThumbnails();
buildBook();
