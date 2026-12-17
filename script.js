const PAGES = [
  { src: "assets/pages/couverture-sweet-19.png", title: "Couverture — Sweet 19" },
  { src: "assets/pages/page2-calendrier.png", title: "Calendrier" },
  { src: "assets/pages/page-lalla-aicha.jpg", title: "Lalla Aïcha Mbaye" },
  { src: "assets/pages/page-ndeye-maty.jpg", title: "Ndeye Maty Diéne" },
  { src: "assets/pages/page-perso-007.png", title: "007" },
  { src: "assets/pages/page-perso-fall.png", title: "Fall" },
  { src: "assets/pages/page-perso-florence.png", title: "Florence" },
  { src: "assets/pages/page-perso-goobar55.png", title: "Goobar55" },
  { src: "assets/pages/page-perso-mgp.png", title: "MGP" },
  { src: "assets/pages/page-perso-oupha.png", title: "Oupha" },
  { src: "assets/pages/page-famille-grande-soeur.png", title: "Famille — Grande Sœur" },
  { src: "assets/pages/page-famille-rabia.png", title: "Famille — Rabia" },
  { src: "assets/pages/page-famille-frere.png", title: "Famille — Frère" },
  { src: "assets/pages/page-famille-mouhamed.png", title: "Famille — Mouhamed" },
  { src: "assets/pages/page-famille-maman.png", title: "Famille — Maman" },
];

const bookViewport = document.getElementById("bookViewport");
const bookZoomLayer = document.getElementById("bookZoomLayer");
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
const zoomOpenBtn = document.getElementById("zoomOpenBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const zoomLabel = document.getElementById("zoomLabel");

let forceSingleDesktop = false;
let isSingleMode = window.innerWidth <= 820 || forceSingleDesktop;
let currentStep = 0; // En spread: nombre de feuilles tournées (0..7). En single: index de page (0..14).
let sheets = [];
let touchStartX = null;
let touchStartY = null;

// Inline 3D Book Zoom & Pan state
let zoomScale = 1;
let panX = 0;
let panY = 0;
let isDraggingZoom = false;
let didDragPan = false;
let dragStartX = 0;
let dragStartY = 0;
let dragOriginX = 0;
let dragOriginY = 0;
let pinchStartDist = null;
let pinchStartScale = 1;

function createImageFace(page, className) {
  const face = document.createElement("div");
  face.className = `face ${className}`;
  const img = document.createElement("img");
  img.src = page.src;
  img.alt = page.title;
  img.loading = "eager";
  img.decoding = "sync";
  img.draggable = false;
  face.appendChild(img);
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
        e.stopPropagation();
        goToStep(0, true);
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
          goToStep(0, true);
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
  if (isSingleMode) return PAGES.length;
  // Si nombre pair de pages, la 4e de couverture est sur la droite de la dernière feuille (sheets.length - 1).
  // Si nombre impair de pages, la 4e de couverture est au verso de la dernière feuille (sheets.length).
  return PAGES.length % 2 === 0 ? sheets.length - 1 : sheets.length;
}

function handleSheetClick(e, sheetIndex) {
  if (didDragPan) {
    didDragPan = false;
    return;
  }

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
    bookEl.classList.toggle("is-back", PAGES.length % 2 === 1 && currentStep === maxStep);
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
      pageCounterEl.textContent =
        PAGES.length % 2 === 0 ? `Page ${PAGES.length} & Fin` : "4e de couverture";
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

function goToStep(step, instant = false) {
  const nextStep = Math.max(0, Math.min(step, getMaxStep()));
  if (instant || Math.abs(nextStep - currentStep) > 1) {
    bookEl.classList.add("no-transition");
    currentStep = nextStep;
    renderBookState();
    void bookEl.offsetWidth;
    bookEl.classList.remove("no-transition");
    return;
  }
  currentStep = nextStep;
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

function applyBookZoom() {
  bookZoomLayer.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
  if (zoomLabel) {
    zoomLabel.textContent = `${Math.round(zoomScale * 100)}%`;
  }
  if (zoomOutBtn) {
    zoomOutBtn.disabled = zoomScale <= 1.02;
  }
  bookZoomLayer.classList.toggle("is-zoomed", zoomScale > 1.02);
}

function setBookZoom(nextScale) {
  zoomScale = Math.max(1, Math.min(2.8, nextScale));
  if (zoomScale <= 1.02) {
    zoomScale = 1;
    panX = 0;
    panY = 0;
  }
  applyBookZoom();
}

function cycleBookZoom() {
  if (zoomScale < 1.35) setBookZoom(1.45);
  else if (zoomScale < 1.85) setBookZoom(1.95);
  else setBookZoom(1);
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
    setBookZoom(1);
    buildBook();
  }
}

// Event Listeners
prevBtn.addEventListener("click", prevPage);
nextBtn.addEventListener("click", nextPage);
thumbsToggle.addEventListener("click", openThumbs);
thumbsClose.addEventListener("click", closeThumbs);
layoutToggle?.addEventListener("click", switchLayoutMode);
zoomOpenBtn?.addEventListener("click", cycleBookZoom);
zoomOutBtn?.addEventListener("click", () => setBookZoom(zoomScale - 0.35));

// Zoom molette directement sur le livre 3D
bookViewport.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.2 : -0.2;
    setBookZoom(zoomScale + delta);
  },
  { passive: false }
);

// Double-clic sur le livre pour zoomer/dézoomer rapidement
bookViewport.addEventListener("dblclick", (e) => {
  if (e.target.closest("#restartBookBtn")) return;
  setBookZoom(zoomScale > 1.15 ? 1 : 1.7);
});

// Glisser pour déplacer quand le livre est zoomé (sans bloquer le clic simple pour tourner les pages)
bookViewport.addEventListener("mousedown", (e) => {
  if (zoomScale <= 1.02 || e.button !== 0) return;
  isDraggingZoom = true;
  didDragPan = false;
  dragOriginX = e.clientX;
  dragOriginY = e.clientY;
  dragStartX = e.clientX - panX;
  dragStartY = e.clientY - panY;
  bookZoomLayer.classList.add("is-dragging");
});

window.addEventListener("mousemove", (e) => {
  if (!isDraggingZoom) return;
  if (Math.hypot(e.clientX - dragOriginX, e.clientY - dragOriginY) > 6) {
    didDragPan = true;
  }
  panX = e.clientX - dragStartX;
  panY = e.clientY - dragStartY;
  applyBookZoom();
});

window.addEventListener("mouseup", () => {
  if (!isDraggingZoom) return;
  isDraggingZoom = false;
  bookZoomLayer.classList.remove("is-dragging");
  setTimeout(() => {
    didDragPan = false;
  }, 40);
});

fullscreenBtn.addEventListener("click", () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === " ") {
    e.preventDefault();
    nextPage();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    prevPage();
  } else if (e.key === "+" || e.key === "=") {
    setBookZoom(zoomScale + 0.25);
  } else if (e.key === "-") {
    setBookZoom(zoomScale - 0.25);
  } else if (e.key === "0") {
    setBookZoom(1);
  } else if (e.key === "Escape") {
    if (zoomScale > 1.02) setBookZoom(1);
    closeThumbs();
  }
});

// Tactile : pinch-to-zoom + pan quand zoomé + swipe pour tourner quand non zoomé
bookViewport.addEventListener(
  "touchstart",
  (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartScale = zoomScale;
      touchStartX = null;
      touchStartY = null;
      return;
    }
    const touch = e.changedTouches[0];
    if (zoomScale > 1.02) {
      isDraggingZoom = true;
      didDragPan = false;
      dragOriginX = touch.clientX;
      dragOriginY = touch.clientY;
      dragStartX = touch.clientX - panX;
      dragStartY = touch.clientY - panY;
    } else {
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    }
  },
  { passive: true }
);

bookViewport.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      setBookZoom(pinchStartScale * (dist / pinchStartDist));
    } else if (e.touches.length === 1 && isDraggingZoom) {
      e.preventDefault();
      const touch = e.touches[0];
      if (Math.hypot(touch.clientX - dragOriginX, touch.clientY - dragOriginY) > 6) {
        didDragPan = true;
      }
      panX = touch.clientX - dragStartX;
      panY = touch.clientY - dragStartY;
      applyBookZoom();
    }
  },
  { passive: false }
);

bookViewport.addEventListener(
  "touchend",
  (e) => {
    pinchStartDist = null;
    if (isDraggingZoom) {
      isDraggingZoom = false;
      setTimeout(() => {
        didDragPan = false;
      }, 40);
      return;
    }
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
      setBookZoom(1);
      buildBook();
    }
  }, 150);
});

applyBookZoom();

// --- Musique Joyeux Anniversaire / Happy Birthday ---
const CUSTOM_AUDIO_PATH = "assets/audio/joyeux-anniversaire.mp3";
let audioEl = null;
let audioCtx = null;
let synthTimer = null;
let isMusicPlaying = false;

const NOTE_FREQ = {
  C3: 130.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46,
};

// Mélodie "Happy Birthday / Joyeux Anniversaire" en Fa majeur (valse 3/4)
const BIRTHDAY_MELODY = [
  { n: "C4", d: 0.75, c: ["F3", "A3", "C4"] },
  { n: "C4", d: 0.25 },
  { n: "D4", d: 1.0, c: ["F3", "A3", "C4"] },
  { n: "C4", d: 1.0 },
  { n: "F4", d: 1.0 },
  { n: "E4", d: 2.0, c: ["C3", "G3", "Bb3"] },

  { n: "C4", d: 0.75 },
  { n: "C4", d: 0.25 },
  { n: "D4", d: 1.0, c: ["C3", "G3", "Bb3"] },
  { n: "C4", d: 1.0 },
  { n: "G4", d: 1.0 },
  { n: "F4", d: 2.0, c: ["F3", "A3", "C4"] },

  { n: "C4", d: 0.75 },
  { n: "C4", d: 0.25 },
  { n: "C5", d: 1.0, c: ["F3", "A3", "C4"] },
  { n: "A4", d: 1.0 },
  { n: "F4", d: 1.0, c: ["Bb3", "D4", "F4"] },
  { n: "E4", d: 1.0 },
  { n: "D4", d: 2.0 },

  { n: "Bb4", d: 0.75, c: ["Bb3", "D4", "F4"] },
  { n: "Bb4", d: 0.25 },
  { n: "A4", d: 1.0, c: ["F3", "A3", "C4"] },
  { n: "F4", d: 1.0 },
  { n: "G4", d: 1.0, c: ["C3", "G3", "Bb3"] },
  { n: "F4", d: 2.5, c: ["F3", "A3", "C4"] },
];

function playPianoTone(freq, startTime, duration, volume = 0.14) {
  if (!audioCtx || !freq) return;
  const oscMain = audioCtx.createOscillator();
  const oscHarm = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  oscMain.type = "triangle";
  oscMain.frequency.setValueAtTime(freq, startTime);

  oscHarm.type = "sine";
  oscHarm.frequency.setValueAtTime(freq * 2, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(volume * 0.45, startTime + duration * 0.45);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration + 0.25);

  const harmGain = audioCtx.createGain();
  harmGain.gain.setValueAtTime(0.18, startTime);

  oscMain.connect(gain);
  oscHarm.connect(harmGain);
  harmGain.connect(gain);
  gain.connect(audioCtx.destination);

  oscMain.start(startTime);
  oscHarm.start(startTime);
  oscMain.stop(startTime + duration + 0.3);
  oscHarm.stop(startTime + duration + 0.3);
}

function scheduleSynthLoop() {
  if (!isMusicPlaying || !audioCtx) return;
  const beatSec = 0.46;
  let t = audioCtx.currentTime + 0.06;

  BIRTHDAY_MELODY.forEach((step) => {
    const dur = step.d * beatSec;
    playPianoTone(NOTE_FREQ[step.n], t, dur, 0.14);
    if (step.c) {
      step.c.forEach((chordNote) => {
        playPianoTone(NOTE_FREQ[chordNote], t, dur * 1.4, 0.045);
      });
    }
    t += dur;
  });

  const totalMs = (t - audioCtx.currentTime + 0.6) * 1000;
  synthTimer = setTimeout(scheduleSynthLoop, totalMs);
}

function unlockSilentBuffer(ctx) {
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore
  }
}

function startBirthdayMusicSync() {
  if (isMusicPlaying) return;

  const birthdayAudio = document.getElementById("birthdayAudio");
  if (birthdayAudio) {
    birthdayAudio.volume = 0.85;
    const playPromise = birthdayAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          isMusicPlaying = true;
        })
        .catch(() => {
          // Lecture auto bloquée par iOS/navigateur : sera débloquée au premier toucher
        });
      return;
    }
    if (!birthdayAudio.paused) {
      isMusicPlaying = true;
      return;
    }
  }
}

// Tente de lancer le son dès l'ouverture, et débloque de façon synchrone au 1er toucher/clic sur mobile
startBirthdayMusicSync();
["touchstart", "touchend", "pointerdown", "mousedown", "click", "keydown"].forEach((evt) => {
  window.addEventListener(
    evt,
    () => {
      if (!isMusicPlaying) {
        startBirthdayMusicSync();
      } else if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    },
    { passive: true, capture: true }
  );
});

// --- Fleurs flottantes & étincelles dorées en arrière-plan ---
function initFloralBackdrop() {
  const canvas = document.getElementById("floralCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];

  const PALETTE = [
    { petal: "rgba(244, 194, 194, 0.72)", center: "rgba(229, 184, 128, 0.9)" }, // Rose poudré
    { petal: "rgba(229, 184, 128, 0.65)", center: "rgba(255, 240, 210, 0.95)" }, // Or champagne
    { petal: "rgba(250, 238, 228, 0.68)", center: "rgba(229, 184, 128, 0.85)" }, // Ivoire
    { petal: "rgba(219, 152, 174, 0.65)", center: "rgba(250, 224, 170, 0.9)" }, // Rose sakura
  ];

  function createParticle(randomY = true) {
    const isSparkle = Math.random() < 0.28;
    const isPetalOnly = !isSparkle && Math.random() < 0.35;
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    return {
      kind: isSparkle ? "sparkle" : isPetalOnly ? "petal" : "flower",
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -30 - Math.random() * 60,
      size: isSparkle ? 2 + Math.random() * 2.6 : 8 + Math.random() * 14,
      speedY: isSparkle ? 0.18 + Math.random() * 0.25 : 0.28 + Math.random() * 0.45,
      swayAmp: 0.35 + Math.random() * 0.85,
      swayFreq: 0.008 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.012,
      alpha: isSparkle ? 0.35 + Math.random() * 0.55 : 0.42 + Math.random() * 0.45,
      color,
    };
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = width <= 820 ? 28 : 42;
    if (particles.length === 0) {
      for (let i = 0; i < targetCount; i++) {
        particles.push(createParticle(true));
      }
    } else if (particles.length < targetCount) {
      while (particles.length < targetCount) particles.push(createParticle(true));
    } else if (particles.length > targetCount) {
      particles.length = targetCount;
    }
  }

  function drawFlower(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;

    const petals = 5;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.ellipse(0, -p.size * 0.52, p.size * 0.34, p.size * 0.56, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.color.petal;
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = p.color.center;
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 0.36, p.size * 0.68, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = p.color.petal;
    ctx.fill();
    ctx.restore();
  }

  function drawSparkle(p, tick) {
    const twinkle = 0.45 + 0.55 * Math.sin(tick * 0.04 + p.phase);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = "#f7dcb4";
    ctx.beginPath();
    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let tick = 0;
  function animate() {
    tick += 1;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.speedY;
      p.x += Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
      p.rot += p.rotSpeed;

      if (p.y > height + 40) {
        particles[i] = createParticle(false);
        continue;
      }

      if (p.kind === "flower") drawFlower(p);
      else if (p.kind === "petal") drawPetal(p);
      else drawSparkle(p, tick);
    }

    requestAnimationFrame(animate);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(animate);
}

initFloralBackdrop();
buildThumbnails();
buildBook();
