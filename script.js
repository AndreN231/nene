(() => {
  "use strict";

  const SCARF_DURATION_MS = 5000;
  const SCARF_START_X = 235;
  const SCARF_MAX_WIDTH = 322;

  const state = {
    currentStep: 1,
    unlockedStep: 1,
    scarfFinished: false,
    fairyCaught: false,
    fairyHovering: false,
    fairyPos: { x: 80, y: 70 },
  };

  // DOM References
  const trailButtons = Array.from(document.querySelectorAll(".trail-step"));
  const pages = {
    1: document.getElementById("page1"),
    2: document.getElementById("page2"),
    3: document.getElementById("page3"),
  };

  // Page 1 elements
  const catScene = document.querySelector(".cat-scene");
  const scarfClipRect = document.getElementById("scarfClipRect");
  const scarfTassels = document.getElementById("scarfTassels");
  const loadingStatusText = document.getElementById("loadingStatusText");
  const loadingPercent = document.getElementById("loadingPercent");
  const scarfProgressBar = document.getElementById("scarfProgressBar");
  const scarfProgressFill = document.getElementById("scarfProgressFill");
  const page1Hint = document.getElementById("page1Hint");
  const toPage2Btn = document.getElementById("toPage2Btn");

  // Page 2 elements
  const fairyStage = document.getElementById("fairyStage");
  const fairyBtn = document.getElementById("fairyBtn");
  const page2Hint = document.getElementById("page2Hint");
  const backToPage1Btn = document.getElementById("backToPage1Btn");
  const toPage3Btn = document.getElementById("toPage3Btn");

  // Page 3 elements
  const choiceRow = document.getElementById("choiceRow");
  const acceptBtn = document.getElementById("acceptBtn");
  const voetsekBtn = document.getElementById("voetsekBtn");
  const acceptedOutcome = document.getElementById("acceptedOutcome");
  const voetsekOutcome = document.getElementById("voetsekOutcome");
  const backToPage2Btn = document.getElementById("backToPage2Btn");
  const resetChoiceBtn = document.getElementById("resetChoiceBtn");
  const confettiCanvas = document.getElementById("confettiCanvas");

  // =========================================================
  // AMBIENT FOREST FIREFLIES
  // =========================================================
  function createFireflies() {
    const container = document.getElementById("ambientParticles");
    if (!container) return;

    const count = 24;
    for (let i = 0; i < count; i += 1) {
      const dot = document.createElement("span");
      dot.className = "firefly";
      const size = 4 + Math.random() * 6;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.top = `${12 + Math.random() * 78}%`;
      dot.style.setProperty("--dur", `${6 + Math.random() * 7}s`);
      dot.style.setProperty("--delay", `${-Math.random() * 8}s`);
      dot.style.setProperty("--dx", `${(Math.random() - 0.5) * 70}px`);
      dot.style.setProperty("--dy", `${-20 - Math.random() * 55}px`);
      container.appendChild(dot);
    }
  }

  // =========================================================
  // SEQUENTIAL NAVIGATION & UNLOCKING
  // =========================================================
  function unlockStep(step) {
    if (step > state.unlockedStep) {
      state.unlockedStep = step;
    }

    trailButtons.forEach((btn) => {
      const btnStep = Number(btn.dataset.step);
      const isUnlocked = btnStep <= state.unlockedStep;
      btn.disabled = !isUnlocked;
      btn.setAttribute("aria-disabled", String(!isUnlocked));
      btn.classList.toggle("is-locked", !isUnlocked);
      const lockIcon = btn.querySelector(".lock-icon");
      if (lockIcon && isUnlocked) {
        lockIcon.remove();
      }
    });
  }

  function goToStep(targetStep) {
    if (targetStep < 1 || targetStep > 3) return;
    if (targetStep > state.unlockedStep) return;

    state.currentStep = targetStep;

    Object.entries(pages).forEach(([stepKey, section]) => {
      const active = Number(stepKey) === targetStep;
      section.hidden = !active;
    });

    trailButtons.forEach((btn) => {
      const btnStep = Number(btn.dataset.step);
      const isActive = btnStep === targetStep;
      const isDone = btnStep < state.unlockedStep;
      btn.classList.toggle("is-active", isActive);
      btn.classList.toggle("is-completed", isDone && !isActive);
      if (isActive) {
        btn.setAttribute("aria-current", "step");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if (targetStep === 2) {
      startFairyFlight();
    }
  }

  trailButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const step = Number(btn.dataset.step);
      goToStep(step);
    });
  });

  // =========================================================
  // PAGE 1: CAT CROCHETING SCARF OVER 5 SECONDS
  // =========================================================
  function scarfWaveY(progress) {
    // Matches the exact quadratic Bezier curves of the scarf SVG path (x=235..555)
    if (progress <= 0.5) {
      const t = progress * 2;
      const omt = 1 - t;
      return omt * omt * 190 + 2 * omt * t * 182 + t * t * 195;
    }
    const t = (progress - 0.5) * 2;
    const omt = 1 - t;
    return omt * omt * 195 + 2 * omt * t * 208 + t * t * 192;
  }

  function runScarfLoading() {
    const startTime = performance.now();

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SCARF_DURATION_MS);
      const pct = Math.round(progress * 100);
      const width = progress * SCARF_MAX_WIDTH;

      scarfClipRect.setAttribute("width", width.toFixed(1));
      scarfProgressFill.style.width = `${pct}%`;
      scarfProgressBar.setAttribute("aria-valuenow", String(pct));
      loadingPercent.textContent = `${pct}%`;

      // Move fringe tassels along the scarf tip
      if (width > 12) {
        const tipX = SCARF_START_X + width - 3;
        const tipY = scarfWaveY(progress);
        scarfTassels.setAttribute("transform", `translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)})`);
        scarfTassels.setAttribute("opacity", "1");
      }

      if (progress < 0.35) {
        loadingStatusText.textContent = "Crocheting a cozy forest scarf...";
      } else if (progress < 0.72) {
        loadingStatusText.textContent = "Weaving pine & autumn stripes...";
      } else if (progress < 1) {
        loadingStatusText.textContent = "Tying the final cozy fringe...";
      }

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        completeScarfLoading();
      }
    }

    requestAnimationFrame(tick);
  }

  function completeScarfLoading() {
    if (state.scarfFinished) return;
    state.scarfFinished = true;

    catScene.classList.add("is-finished");
    loadingStatusText.textContent = "Scarf finished! Cozy and ready.";
    loadingPercent.textContent = "100%";
    page1Hint.textContent = "✨ Clearing II is unlocked — step into the forest!";

    unlockStep(2);
    toPage2Btn.disabled = false;
    toPage2Btn.classList.add("is-unlocked-pulse");
    toPage2Btn.querySelector(".btn-icon").textContent = "🌿";
    toPage2Btn.querySelector(".btn-text").textContent = "Enter the Forest";
  }

  toPage2Btn.addEventListener("click", () => {
    if (state.unlockedStep >= 2) {
      goToStep(2);
    }
  });

  // =========================================================
  // PAGE 2: FLYING FAIRY & MESSAGE UNLOCK CONDITION
  // =========================================================
  let fairyAnimId = null;
  let fairyPhase = 0;
  let lastFairyFrame = 0;
  let lastSparkleAt = 0;

  function spawnFairySparkle(x, y, burst = false) {
    if (!fairyStage) return;
    const count = burst ? 12 : 1;
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement("span");
      spark.className = "fairy-sparkle";
      const offsetX = burst ? (Math.random() - 0.5) * 68 : (Math.random() - 0.5) * 14;
      const offsetY = burst ? (Math.random() - 0.5) * 68 : (Math.random() - 0.5) * 14;
      spark.style.left = `${x + 44 + offsetX}px`;
      spark.style.top = `${y + 44 + offsetY}px`;
      fairyStage.appendChild(spark);
      setTimeout(() => spark.remove(), 900);
    }
  }

  function startFairyFlight() {
    if (fairyAnimId !== null) return;
    lastFairyFrame = performance.now();

    function fly(now) {
      if (state.currentStep !== 2) {
        fairyAnimId = null;
        return;
      }

      const dt = Math.min(0.05, (now - lastFairyFrame) / 1000);
      lastFairyFrame = now;

      const stageRect = fairyStage.getBoundingClientRect();
      const maxX = Math.max(120, stageRect.width - 96);
      const maxY = Math.max(140, stageRect.height - 96);

      if (!state.fairyCaught) {
        const speed = state.fairyHovering ? 0.32 : 0.85;
        fairyPhase += dt * speed;

        // Smooth figure-8 / perimeter loop around the message card
        const centerX = maxX * 0.5;
        const centerY = maxY * 0.44;
        const rx = maxX * 0.44;
        const ry = maxY * 0.38;

        const targetX = centerX + Math.sin(fairyPhase) * rx;
        const targetY = centerY + Math.sin(fairyPhase * 2) * (ry * 0.65) - Math.cos(fairyPhase * 0.7) * 24;

        const clampedX = Math.max(8, Math.min(maxX, targetX));
        const clampedY = Math.max(8, Math.min(maxY, targetY));

        const tilt = Math.cos(fairyPhase) * 10;
        state.fairyPos = { x: clampedX, y: clampedY };
        fairyBtn.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;

        if (now - lastSparkleAt > 110) {
          lastSparkleAt = now;
          spawnFairySparkle(clampedX, clampedY, false);
        }
      } else {
        // Gentle hover bobbing near the top-right once caught
        fairyPhase += dt * 2.2;
        const restX = Math.max(16, maxX - 24);
        const restY = 22 + Math.sin(fairyPhase) * 7;
        state.fairyPos = { x: restX, y: restY };
        fairyBtn.style.transform = `translate3d(${restX.toFixed(1)}px, ${restY.toFixed(1)}px, 0)`;
      }

      fairyAnimId = requestAnimationFrame(fly);
    }

    fairyAnimId = requestAnimationFrame(fly);
  }

  fairyBtn.addEventListener("mouseenter", () => {
    state.fairyHovering = true;
  });

  fairyBtn.addEventListener("mouseleave", () => {
    state.fairyHovering = false;
  });

  fairyBtn.addEventListener("click", () => {
    if (state.fairyCaught) return;
    state.fairyCaught = true;

    fairyBtn.classList.add("is-caught");
    spawnFairySparkle(state.fairyPos.x, state.fairyPos.y, true);

    page2Hint.textContent = "✨ Fairy blessing caught! The final clearing is now open.";
    unlockStep(3);

    toPage3Btn.disabled = false;
    toPage3Btn.classList.add("is-unlocked-pulse");
    toPage3Btn.querySelector(".btn-icon").textContent = "✨";
    toPage3Btn.querySelector(".btn-text").textContent = "Continue to Clearing III";
  });

  backToPage1Btn.addEventListener("click", () => goToStep(1));
  toPage3Btn.addEventListener("click", () => {
    if (state.unlockedStep >= 3) {
      goToStep(3);
    }
  });

  // =========================================================
  // PAGE 3: CONFETTI EXPLOSION & TONGUE REACTION
  // =========================================================
  const confettiPieces = [];
  let confettiRunning = false;

  function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  window.addEventListener("resize", resizeConfettiCanvas);
  resizeConfettiCanvas();

  function launchConfettiExplosion() {
    resizeConfettiCanvas();
    const colors = ["#e9c46a", "#74b87c", "#d46a4c", "#fff6cc", "#f28482", "#95d5b2"];
    const w = confettiCanvas.width;
    const h = confettiCanvas.height;

    const origins = [
      { x: w * 0.5, y: h * 0.52, count: 120 },
      { x: w * 0.22, y: h * 0.45, count: 55 },
      { x: w * 0.78, y: h * 0.45, count: 55 },
    ];

    origins.forEach((origin) => {
      for (let i = 0; i < origin.count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 13;
        confettiPieces.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 4.5,
          size: 6 + Math.random() * 8,
          aspect: 0.45 + Math.random() * 0.55,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
        });
      }
    });

    if (!confettiRunning) {
      confettiRunning = true;
      requestAnimationFrame(stepConfetti);
    }
  }

  function stepConfetti() {
    const ctx = confettiCanvas.getContext("2d");
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    for (let i = confettiPieces.length - 1; i >= 0; i -= 1) {
      const p = confettiPieces[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy += 0.28; // gravity
      p.rotation += p.vRot;

      if (p.y > confettiCanvas.height * 0.85) {
        p.alpha -= 0.025;
      }

      if (p.alpha <= 0 || p.y > confettiCanvas.height + 40) {
        confettiPieces.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
      ctx.restore();
    }

    if (confettiPieces.length > 0) {
      requestAnimationFrame(stepConfetti);
    } else {
      confettiRunning = false;
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  acceptBtn.addEventListener("click", () => {
    choiceRow.hidden = true;
    voetsekOutcome.hidden = true;
    voetsekOutcome.classList.remove("is-animating");
    acceptedOutcome.hidden = false;
    resetChoiceBtn.hidden = false;
    launchConfettiExplosion();
  });

  voetsekBtn.addEventListener("click", () => {
    choiceRow.hidden = true;
    acceptedOutcome.hidden = true;
    voetsekOutcome.hidden = false;
    voetsekOutcome.classList.remove("is-animating");
    // Force reflow so tongue emerges cleanly from inside mouth every time
    void voetsekOutcome.offsetWidth;
    voetsekOutcome.classList.add("is-animating");
    resetChoiceBtn.hidden = false;
  });

  resetChoiceBtn.addEventListener("click", () => {
    acceptedOutcome.hidden = true;
    voetsekOutcome.hidden = true;
    voetsekOutcome.classList.remove("is-animating");
    choiceRow.hidden = false;
    resetChoiceBtn.hidden = true;
  });

  backToPage2Btn.addEventListener("click", () => goToStep(2));

  // =========================================================
  // INIT
  // =========================================================
  createFireflies();
  runScarfLoading();
})();
