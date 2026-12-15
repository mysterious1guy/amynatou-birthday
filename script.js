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
const musicToggle = document.getElementById("musicToggle");
const musicLabel = document.getElementById("musicLabel");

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
  // En mode 2 pages, la dernière feuille (4e de couverture) s'affiche à droite
  // face à la dernière photo (Oupha) à gauche : on s'arrête donc à sheets.length - 1.
  return isSingleMode ? PAGES.length : sheets.length - 1;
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
let userMutedMusic = false;
let hasAutoStartedMusic = false;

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

function updateMusicUI() {
  if (!musicToggle) return;
  musicToggle.classList.toggle("is-playing", isMusicPlaying);
  if (musicLabel) {
    musicLabel.textContent = isMusicPlaying ? "Pause" : "Musique";
  }
}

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

async function startBirthdayMusic() {
  if (isMusicPlaying) return;
  isMusicPlaying = true;
  updateMusicUI();

  if (!audioEl) {
    try {
      const res = await fetch(CUSTOM_AUDIO_PATH, { method: "HEAD" });
      if (res.ok) {
        audioEl = new Audio(CUSTOM_AUDIO_PATH);
        audioEl.loop = true;
        audioEl.volume = 0.78;
      }
    } catch {
      // Pas de fichier MP3 personnalisé : on utilise l'arrangement musical intégré
    }
  }

  if (!isMusicPlaying) return;

  if (audioEl) {
    try {
      await audioEl.play();
      return;
    } catch {
      // Fallback vers le synthé Web Audio si lecture bloquée
    }
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  scheduleSynthLoop();
}

function stopBirthdayMusic() {
  isMusicPlaying = false;
  clearTimeout(synthTimer);
  synthTimer = null;
  if (audioEl) {
    audioEl.pause();
  }
  updateMusicUI();
}

musicToggle?.addEventListener("click", () => {
  if (isMusicPlaying) {
    userMutedMusic = true;
    stopBirthdayMusic();
  } else {
    userMutedMusic = false;
    startBirthdayMusic();
  }
});

// Démarre la musique automatiquement au premier clic pour ouvrir le magazine
bookEl.addEventListener("click", () => {
  if (!hasAutoStartedMusic && !userMutedMusic) {
    hasAutoStartedMusic = true;
    startBirthdayMusic();
  }
});

buildThumbnails();
buildBook();
