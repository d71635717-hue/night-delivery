(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;  // 1120
  const H = canvas.height; // 680

  // UI Elements
  const hudEl = document.getElementById("hud");
  const controlsBarEl = document.getElementById("controls-bar");
  const hudLevel = document.getElementById("hud-level");
  const hudParcels = document.getElementById("hud-parcels");
  const hudPebbles = document.getElementById("hud-pebbles");
  const hudLives = document.getElementById("hud-lives");
  const hudScore = document.getElementById("hud-score");
  const hudTime = document.getElementById("hud-time");
  const statusBadge = document.getElementById("status-badge");
  const statusText = document.getElementById("status-text");
  const alertMeterFill = document.getElementById("alert-meter-fill");
  const objectiveHint = document.getElementById("objective-hint");

  const overlayTitle = document.getElementById("overlay-title");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayGameOver = document.getElementById("overlay-gameover");
  const overlayWin = document.getElementById("overlay-win");

  const btnStart = document.getElementById("btn-start");
  const btnSound = document.getElementById("btn-sound");
  const btnRestart = document.getElementById("btn-restart");
  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  const btnRetry = document.getElementById("btn-retry");
  const btnNext = document.getElementById("btn-next");
  const btnPlayAgain = document.getElementById("btn-play-again");

  const goReason = document.getElementById("gameover-reason");
  const goLevel = document.getElementById("go-level");
  const goParcels = document.getElementById("go-parcels");
  const winBadge = document.getElementById("win-badge");
  const winTitle = document.getElementById("win-title");
  const winSubtitle = document.getElementById("win-subtitle");
  const winTime = document.getElementById("win-time");
  const winRank = document.getElementById("win-rank");
  const winScore = document.getElementById("win-score");

  // Audio (Procedural Web Audio)
  let audioCtx = null;
  let soundEnabled = true;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = "sine", vol = 0.08, slideTo = null) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const sfx = {
    drop() {
      playTone(523.25, 0.12, "triangle", 0.11);
      setTimeout(() => playTone(659.25, 0.14, "triangle", 0.1), 75);
      setTimeout(() => playTone(783.99, 0.22, "triangle", 0.09), 150);
    },
    pebble() {
      playTone(980, 0.05, "sine", 0.07, 420);
      setTimeout(() => playTone(1240, 0.06, "sine", 0.05, 620), 65);
    },
    dash() {
      playTone(220, 0.14, "sawtooth", 0.05, 90);
    },
    alert() {
      playTone(440, 0.14, "square", 0.08, 660);
      setTimeout(() => playTone(660, 0.18, "square", 0.08, 880), 110);
    },
    suspicious() {
      playTone(330, 0.12, "triangle", 0.06, 415);
    },
    caught() {
      playTone(260, 0.28, "sawtooth", 0.11, 80);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.24, "triangle", 0.1), i * 95);
      });
    }
  };

  // Level Definitions
  const LEVELS = [
    {
      name: "Alley Courtyard",
      start: { x: 80, y: 580 },
      exit: { x: 40, y: 540, w: 72, h: 90 },
      pebbles: 3,
      walls: [
        // Outer border
        { x: 0, y: 0, w: W, h: 20 },
        { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H },
        { x: W - 20, y: 0, w: 20, h: H },
        // Buildings / cover
        { x: 180, y: 120, w: 180, h: 160 },
        { x: 180, y: 400, w: 160, h: 140 },
        { x: 480, y: 20, w: 150, h: 170 },
        { x: 490, y: 310, w: 170, h: 150 },
        { x: 780, y: 140, w: 170, h: 160 },
        { x: 790, y: 430, w: 190, h: 120 }
      ],
      obstacles: [
        // Wooden crates / boxes
        { type: "box", x: 342, y: 300, w: 28, h: 28 },
        { type: "box", x: 342, y: 332, w: 26, h: 26 },
        { type: "box", x: 660, y: 245, w: 30, h: 30 },
        { type: "box", x: 750, y: 470, w: 28, h: 28 },
        // Parked vehicles
        { type: "car", x: 205, y: 318, w: 72, h: 36, color: "#3b82f6" },
        { type: "car", x: 520, y: 515, w: 78, h: 38, color: "#64748b" },
        { type: "car", x: 840, y: 48, w: 76, h: 36, color: "#e11d48" }
      ],
      movingCars: [
        { x: 180, y: 38, w: 68, h: 34, vx: 135, vy: 0, minX: 40, maxX: 1020, color: "#f59e0b" },
        { x: 920, y: 604, w: 68, h: 34, vx: -120, vy: 0, minX: 40, maxX: 1020, color: "#0ea5e9" }
      ],
      shadows: [
        { x: 120, y: 295, w: 120, h: 80 },
        { x: 380, y: 450, w: 95, h: 110 },
        { x: 675, y: 120, w: 90, h: 120 },
        { x: 690, y: 490, w: 85, h: 95 },
        { x: 970, y: 260, w: 110, h: 130 }
      ],
      lamps: [
        { x: 110, y: 110, r: 120 },
        { x: 420, y: 250, r: 135 },
        { x: 720, y: 340, r: 140 },
        { x: 1000, y: 110, r: 125 }
      ],
      drops: [
        { x: 555, y: 225, r: 28, label: "A" },
        { x: 1015, y: 585, r: 28, label: "B" }
      ],
      guards: [
        {
          speed: 92,
          viewDist: 210,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 410, y: 95 },
            { x: 410, y: 585 }
          ]
        },
        {
          speed: 88,
          viewDist: 205,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 710, y: 60 },
            { x: 1030, y: 60 },
            { x: 1030, y: 370 },
            { x: 710, y: 370 }
          ]
        },
        {
          speed: 78,
          viewDist: 195,
          viewAngle: Math.PI / 3.6,
          waypoints: [
            { x: 400, y: 590 },
            { x: 960, y: 590 }
          ]
        },
        {
          stationary: true,
          x: 685,
          y: 348,
          baseAngle: Math.PI,
          sweep: 0.45,
          detectRadiusBase: 74,
          detectAmp: 20,
          speed: 0,
          viewDist: 230,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 685, y: 348 }
          ]
        },
        {
          speed: 86,
          viewDist: 190,
          viewAngle: Math.PI / 3.5,
          detectRadiusBase: 56,
          detectAmp: 14,
          waypoints: [
            { x: 110, y: 95 },
            { x: 350, y: 95 },
            { x: 350, y: 295 },
            { x: 110, y: 295 }
          ]
        }
      ],
      cameras: []
    },
    {
      name: "Downtown Block",
      start: { x: 85, y: 340 },
      exit: { x: 32, y: 295, w: 68, h: 90 },
      pebbles: 4,
      walls: [
        { x: 0, y: 0, w: W, h: 20 },
        { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H },
        { x: W - 20, y: 0, w: 20, h: H },

        { x: 170, y: 100, w: 190, h: 110 },
        { x: 170, y: 470, w: 190, h: 110 },
        { x: 250, y: 280, w: 120, h: 120 },

        { x: 480, y: 100, w: 140, h: 190 },
        { x: 480, y: 390, w: 140, h: 190 },

        { x: 730, y: 80, w: 150, h: 140 },
        { x: 730, y: 280, w: 170, h: 120 },
        { x: 730, y: 460, w: 150, h: 130 },

        { x: 980, y: 200, w: 120, h: 280 }
      ],
      shadows: [
        { x: 120, y: 230, w: 95, h: 65 },
        { x: 120, y: 385, w: 95, h: 65 },
        { x: 385, y: 290, w: 80, h: 100 },
        { x: 635, y: 115, w: 80, h: 110 },
        { x: 635, y: 465, w: 80, h: 110 },
        { x: 905, y: 65, w: 95, h: 90 },
        { x: 905, y: 525, w: 95, h: 90 }
      ],
      lamps: [
        { x: 420, y: 100, r: 125 },
        { x: 420, y: 580, r: 125 },
        { x: 675, y: 340, r: 140 },
        { x: 960, y: 130, r: 130 },
        { x: 960, y: 560, r: 130 }
      ],
      drops: [
        { x: 550, y: 340, r: 28, label: "A" },
        { x: 1045, y: 95, r: 28, label: "B" }
      ],
      guards: [
        {
          speed: 98,
          viewDist: 215,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 425, y: 60 },
            { x: 425, y: 620 }
          ]
        },
        {
          speed: 96,
          viewDist: 210,
          viewAngle: Math.PI / 3.5,
          waypoints: [
            { x: 670, y: 55 },
            { x: 670, y: 625 }
          ]
        },
        {
          speed: 94,
          viewDist: 220,
          viewAngle: Math.PI / 3.3,
          waypoints: [
            { x: 935, y: 75 },
            { x: 935, y: 605 }
          ]
        },
        {
          speed: 82,
          viewDist: 195,
          viewAngle: Math.PI / 3.6,
          waypoints: [
            { x: 110, y: 55 },
            { x: 680, y: 55 }
          ]
        }
      ],
      cameras: [
        { x: 480, y: 340, baseAngle: Math.PI, sweep: 0.75, speed: 0.9, viewDist: 175, viewAngle: 0.42 },
        { x: 980, y: 200, baseAngle: -Math.PI * 0.65, sweep: 0.65, speed: 1.05, viewDist: 185, viewAngle: 0.4 }
      ]
    },
    {
      name: "Rooftop Warehouse",
      start: { x: 80, y: 80 },
      exit: { x: 32, y: 36, w: 80, h: 74 },
      pebbles: 4,
      walls: [
        { x: 0, y: 0, w: W, h: 20 },
        { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H },
        { x: W - 20, y: 0, w: 20, h: H },

        { x: 160, y: 120, w: 120, h: 220 },
        { x: 160, y: 440, w: 220, h: 110 },
        { x: 390, y: 20, w: 110, h: 210 },
        { x: 390, y: 310, w: 140, h: 80 },
        { x: 620, y: 140, w: 120, h: 220 },
        { x: 560, y: 470, w: 180, h: 110 },
        { x: 840, y: 20, w: 110, h: 200 },
        { x: 840, y: 320, w: 120, h: 200 }
      ],
      shadows: [
        { x: 295, y: 140, w: 80, h: 110 },
        { x: 420, y: 560, w: 120, h: 80 },
        { x: 515, y: 200, w: 85, h: 100 },
        { x: 755, y: 120, w: 70, h: 120 },
        { x: 755, y: 430, w: 70, h: 120 },
        { x: 975, y: 250, w: 105, h: 120 }
      ],
      lamps: [
        { x: 330, y: 360, r: 130 },
        { x: 570, y: 90, r: 125 },
        { x: 785, y: 290, r: 140 },
        { x: 1020, y: 580, r: 140 }
      ],
      drops: [
        { x: 560, y: 410, r: 28, label: "A" },
        { x: 1030, y: 590, r: 28, label: "B" }
      ],
      guards: [
        {
          speed: 102,
          viewDist: 220,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 335, y: 65 },
            { x: 335, y: 400 },
            { x: 80, y: 400 },
            { x: 80, y: 610 }
          ]
        },
        {
          speed: 100,
          viewDist: 220,
          viewAngle: Math.PI / 3.3,
          waypoints: [
            { x: 555, y: 65 },
            { x: 555, y: 420 },
            { x: 790, y: 420 },
            { x: 790, y: 65 }
          ]
        },
        {
          speed: 98,
          viewDist: 225,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 1025, y: 60 },
            { x: 1025, y: 615 }
          ]
        },
        {
          speed: 90,
          viewDist: 210,
          viewAngle: Math.PI / 3.5,
          waypoints: [
            { x: 460, y: 620 },
            { x: 960, y: 620 }
          ]
        }
      ],
      cameras: [
        { x: 390, y: 230, baseAngle: Math.PI * 0.45, sweep: 0.7, speed: 1.0, viewDist: 175, viewAngle: 0.42 },
        { x: 840, y: 320, baseAngle: Math.PI, sweep: 0.85, speed: 1.15, viewDist: 185, viewAngle: 0.4 }
      ]
    },
    {
      name: "Maple Ridge",
      start: { x: 82, y: 605 },
      exit: { x: 36, y: 562, w: 72, h: 84 },
      pickup: { x: 158, y: 545 },
      pebbles: 5,
      walls: [
        // Outer brick walls
        { x: 0, y: 0, w: W, h: 20 },
        { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H },
        { x: W - 20, y: 0, w: 20, h: H },
        // More neighborhood houses
        { x: 155, y: 112, w: 130, h: 90 },
        { x: 155, y: 222, w: 130, h: 74 },
        { x: 155, y: 410, w: 130, h: 84 },

        { x: 486, y: 112, w: 118, h: 86 },
        { x: 486, y: 218, w: 118, h: 78 },
        { x: 486, y: 410, w: 132, h: 90 },

        { x: 786, y: 112, w: 120, h: 90 },
        { x: 786, y: 222, w: 120, h: 74 },
        { x: 786, y: 410, w: 120, h: 88 },

        { x: 960, y: 112, w: 120, h: 120 }
      ],
      obstacles: [
        // Shipping boxes & crates
        { type: "box", x: 300, y: 185, w: 26, h: 26 },
        { type: "box", x: 300, y: 215, w: 26, h: 26 },
        { type: "box", x: 625, y: 420, w: 28, h: 28 },
        { type: "box", x: 625, y: 452, w: 28, h: 28 },
        { type: "box", x: 916, y: 430, w: 28, h: 28 },
        { type: "box", x: 304, y: 470, w: 26, h: 26 },
        // Parked cars
        { type: "car", x: 170, y: 525, w: 70, h: 34, color: "#64748b" },
        { type: "car", x: 500, y: 525, w: 74, h: 36, color: "#0284c7" },
        { type: "car", x: 798, y: 318, w: 72, h: 34, color: "#dc2626" },
        { type: "car", x: 980, y: 256, w: 70, h: 34, color: "#4f46e5" }
      ],
      movingCars: [
        { x: 140, y: 38, w: 68, h: 34, vx: 145, vy: 0, minX: 40, maxX: 1020, color: "#f59e0b" },
        { x: 860, y: 332, w: 68, h: 34, vx: -135, vy: 0, minX: 40, maxX: 1020, color: "#38bdf8" },
        { x: 440, y: 604, w: 68, h: 34, vx: 125, vy: 0, minX: 40, maxX: 1020, color: "#a855f7" }
      ],
      shadows: [
        { x: 292, y: 255, w: 76, h: 48 },
        { x: 618, y: 120, w: 54, h: 95 },
        { x: 626, y: 505, w: 56, h: 62 },
        { x: 912, y: 120, w: 46, h: 100 },
        { x: 916, y: 472, w: 62, h: 72 }
      ],
      lamps: [
        { x: 120, y: 105, r: 125 },
        { x: 375, y: 300, r: 130 },
        { x: 675, y: 300, r: 130 },
        { x: 985, y: 300, r: 130 },
        { x: 675, y: 575, r: 125 }
      ],
      drops: [
        { x: 545, y: 208, r: 26, label: "A" },
        { x: 1025, y: 580, r: 28, label: "B" }
      ],
      guards: [
        {
          speed: 98,
          viewDist: 210,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 422, y: 60 },
            { x: 422, y: 615 }
          ]
        },
        {
          speed: 96,
          viewDist: 215,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 722, y: 60 },
            { x: 722, y: 615 }
          ]
        },
        {
          stationary: true,
          x: 938,
          y: 348,
          baseAngle: Math.PI,
          sweep: 0.5,
          speed: 0,
          viewDist: 235,
          viewAngle: Math.PI / 3.4,
          waypoints: [
            { x: 938, y: 348 }
          ]
        },
        {
          speed: 90,
          viewDist: 200,
          viewAngle: Math.PI / 3.5,
          detectRadiusBase: 58,
          detectAmp: 14,
          waypoints: [
            { x: 145, y: 57 },
            { x: 980, y: 57 }
          ]
        },
        {
          speed: 108,
          viewDist: 195,
          viewAngle: Math.PI / 3.6,
          detectRadiusBase: 54,
          detectAmp: 16,
          waypoints: [
            { x: 315, y: 348 },
            { x: 640, y: 348 },
            { x: 640, y: 120 },
            { x: 315, y: 120 }
          ]
        },
        {
          speed: 84,
          viewDist: 225,
          viewAngle: Math.PI / 3.2,
          detectRadiusBase: 76,
          detectAmp: 22,
          waypoints: [
            { x: 740, y: 590 },
            { x: 1030, y: 590 },
            { x: 1030, y: 360 },
            { x: 740, y: 360 }
          ]
        }
      ],
      cameras: [
        { x: 486, y: 410, baseAngle: Math.PI * 0.75, sweep: 0.65, speed: 1.0, viewDist: 175, viewAngle: 0.42 }
      ]
    },
    {
      name: "Midnight District",
      timeLimit: 135,
      start: { x: 82, y: 348 },
      exit: { x: 34, y: 304, w: 72, h: 88 },
      pickup: { x: 158, y: 348 },
      pebbles: 6,
      walls: [
        // Outer brick walls
        { x: 0, y: 0, w: W, h: 20 },
        { x: 0, y: H - 20, w: W, h: 20 },
        { x: 0, y: 0, w: 20, h: H },
        { x: W - 20, y: 0, w: 20, h: H },
        // Dense final neighborhood houses
        { x: 175, y: 112, w: 128, h: 96 },
        { x: 175, y: 412, w: 128, h: 96 },
        { x: 478, y: 112, w: 128, h: 100 },
        { x: 478, y: 412, w: 128, h: 100 },
        { x: 778, y: 112, w: 132, h: 100 },
        { x: 778, y: 412, w: 132, h: 100 }
      ],
      obstacles: [
        // Shipping crates & boxes
        { type: "box", x: 325, y: 140, w: 28, h: 28 },
        { type: "box", x: 325, y: 172, w: 28, h: 28 },
        { type: "box", x: 626, y: 430, w: 28, h: 28 },
        { type: "box", x: 626, y: 462, w: 28, h: 28 },
        { type: "box", x: 932, y: 140, w: 28, h: 28 },
        { type: "box", x: 932, y: 445, w: 28, h: 28 },
        // Parked cars
        { type: "car", x: 190, y: 245, w: 72, h: 36, color: "#64748b" },
        { type: "car", x: 492, y: 245, w: 72, h: 36, color: "#dc2626" },
        { type: "car", x: 794, y: 530, w: 74, h: 36, color: "#0284c7" },
        { type: "car", x: 980, y: 245, w: 74, h: 36, color: "#7c3aed" }
      ],
      movingCars: [
        { x: 160, y: 38, w: 68, h: 34, vx: 155, vy: 0, minX: 40, maxX: 1020, color: "#f59e0b" },
        { x: 880, y: 332, w: 68, h: 34, vx: -145, vy: 0, minX: 40, maxX: 1020, color: "#38bdf8" },
        { x: 420, y: 604, w: 68, h: 34, vx: 140, vy: 0, minX: 40, maxX: 1020, color: "#ec4899" }
      ],
      shadows: [
        { x: 308, y: 220, w: 58, h: 68 },
        { x: 308, y: 430, w: 58, h: 68 },
        { x: 610, y: 120, w: 56, h: 86 },
        { x: 610, y: 495, w: 56, h: 68 },
        { x: 916, y: 185, w: 62, h: 64 },
        { x: 916, y: 485, w: 62, h: 64 }
      ],
      lamps: [
        { x: 115, y: 110, r: 125 },
        { x: 420, y: 305, r: 130 },
        { x: 720, y: 305, r: 130 },
        { x: 1020, y: 305, r: 130 },
        { x: 420, y: 575, r: 125 },
        { x: 720, y: 575, r: 125 }
      ],
      drops: [
        { x: 542, y: 56, r: 26, label: "A" },
        { x: 542, y: 580, r: 26, label: "B" },
        { x: 1035, y: 580, r: 28, label: "C" }
      ],
      guards: [
        {
          speed: 104,
          viewDist: 220,
          viewAngle: Math.PI / 3.3,
          detectRadiusBase: 60,
          detectAmp: 16,
          waypoints: [
            { x: 422, y: 60 },
            { x: 422, y: 615 }
          ]
        },
        {
          speed: 106,
          viewDist: 220,
          viewAngle: Math.PI / 3.3,
          detectRadiusBase: 62,
          detectAmp: 18,
          waypoints: [
            { x: 722, y: 615 },
            { x: 722, y: 60 }
          ]
        },
        {
          speed: 110,
          viewDist: 205,
          viewAngle: Math.PI / 3.4,
          detectRadiusBase: 56,
          detectAmp: 16,
          waypoints: [
            { x: 315, y: 348 },
            { x: 645, y: 348 },
            { x: 645, y: 120 },
            { x: 315, y: 120 }
          ]
        },
        {
          speed: 98,
          viewDist: 220,
          viewAngle: Math.PI / 3.2,
          detectRadiusBase: 72,
          detectAmp: 20,
          waypoints: [
            { x: 745, y: 590 },
            { x: 1030, y: 590 },
            { x: 1030, y: 60 },
            { x: 745, y: 60 }
          ]
        },
        {
          speed: 92,
          viewDist: 205,
          viewAngle: Math.PI / 3.4,
          detectRadiusBase: 58,
          detectAmp: 14,
          waypoints: [
            { x: 135, y: 56 },
            { x: 960, y: 56 }
          ]
        },
        {
          stationary: true,
          x: 938,
          y: 348,
          baseAngle: Math.PI,
          sweep: 0.55,
          detectRadiusBase: 76,
          detectAmp: 20,
          speed: 0,
          viewDist: 240,
          viewAngle: Math.PI / 3.3,
          waypoints: [
            { x: 938, y: 348 }
          ]
        }
      ],
      cameras: [
        { x: 478, y: 412, baseAngle: Math.PI * 0.78, sweep: 0.72, speed: 1.05, viewDist: 185, viewAngle: 0.42 },
        { x: 778, y: 212, baseAngle: -Math.PI * 0.72, sweep: 0.75, speed: 1.15, viewDist: 185, viewAngle: 0.42 }
      ]
    }
  ];

  // Game State
  let mode = "title"; // title, playing, paused, gameover, win
  let levelIndex = 0;
  let level = null;
  let elapsedTime = 0;
  let timeLeft = 90;
  let timesSpotted = 0;
  let score = 0;
  let screenShake = 0;

  let player = null;
  let guards = [];
  let cameras = [];
  let drops = [];
  let pebbles = []; // flying / active pebbles
  let ripples = []; // noise rings
  let particles = []; // floating rain/dust
  let rainDrops = [];

  const keys = {};
  const mouse = { x: W / 2, y: H / 2 };

  // Initialize rain for atmosphere
  for (let i = 0; i < 90; i++) {
    rainDrops.push({
      x: Math.random() * W,
      y: Math.random() * H,
      len: 10 + Math.random() * 14,
      speed: 260 + Math.random() * 180
    });
  }

  function loadLevel(idx) {
    levelIndex = idx;
    const def = LEVELS[idx];
    level = def;
    elapsedTime = 0;
    timeLeft = def.timeLimit || (90 + idx * 10);
    timesSpotted = 0;
    screenShake = 0;

    player = {
      x: def.start.x,
      y: def.start.y,
      r: 13,
      angle: 0,
      pebbles: def.pebbles,
      hidden: false,
      sneaking: false,
      hasPackage: false,
      lives: 3,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDx: 0,
      dashDy: 0,
      stepTimer: 0
    };

    const pickupPos = def.pickup || {
      x: def.start.x + 68,
      y: def.start.y - 40
    };
    level.pickupObj = {
      x: pickupPos.x,
      y: pickupPos.y,
      r: 18,
      collected: false,
      pulse: 0
    };

    drops = def.drops.map(d => ({ ...d, delivered: false, progress: 0, pulse: Math.random() * Math.PI * 2 }));
    pebbles = [];
    ripples = [];
    particles = [];

    guards = def.guards.map(g => {
      const wp0 = g.waypoints[0];
      const wp1 = g.waypoints[1] || wp0;
      return {
        x: g.stationary ? g.x : wp0.x,
        y: g.stationary ? g.y : wp0.y,
        r: 14,
        angle: g.stationary ? g.baseAngle : Math.atan2(wp1.y - wp0.y, wp1.x - wp0.x),
        speed: g.speed,
        viewDist: g.viewDist,
        viewAngle: g.viewAngle,
        stationary: !!g.stationary,
        baseAngle: g.baseAngle || 0,
        sweep: g.sweep || 0,
        detectRadiusBase: g.detectRadiusBase || 66,
        detectAmp: g.detectAmp || 18,
        waypoints: g.waypoints.map(p => ({ ...p })),
        wpIndex: 1 % g.waypoints.length,
        state: "patrol", // patrol, investigate, alert
        suspicion: 0,
        target: null,
        waitTimer: 0,
        alertTimer: 0
      };
    });

    cameras = (def.cameras || []).map(c => ({
      ...c,
      angle: c.baseAngle,
      phase: Math.random() * Math.PI * 2,
      suspicion: 0
    }));

    level.liveCars = (def.movingCars || []).map(c => ({ ...c }));

    updateHUD();
  }

  // Geometry helpers
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function moveTowardsAngle(current, target, maxStep) {
    const diff = normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  function rectContains(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
  }

  function resolveCircleWall(entity, wall) {
    const closestX = clamp(entity.x, wall.x, wall.x + wall.w);
    const closestY = clamp(entity.y, wall.y, wall.y + wall.h);
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const d2 = dx * dx + dy * dy;
    if (d2 < entity.r * entity.r) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const push = entity.r - d;
        entity.x += (dx / d) * push;
        entity.y += (dy / d) * push;
      } else {
        entity.x += entity.r;
      }
    }
  }

  // Ray vs AABB slab intersection, returns t in [0, maxDist]
  function rayRectDist(ox, oy, dx, dy, maxDist, rect) {
    let tmin = 0;
    let tmax = maxDist;

    if (Math.abs(dx) < 1e-8) {
      if (ox < rect.x || ox > rect.x + rect.w) return maxDist;
    } else {
      const inv = 1 / dx;
      let t1 = (rect.x - ox) * inv;
      let t2 = (rect.x + rect.w - ox) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < rect.y || oy > rect.y + rect.h) return maxDist;
    } else {
      const inv = 1 / dy;
      let t1 = (rect.y - oy) * inv;
      let t2 = (rect.y + rect.h - oy) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }

    return tmin >= 0 ? Math.min(tmin, maxDist) : maxDist;
  }

  function getColliders() {
    return level.obstacles ? level.walls.concat(level.obstacles) : level.walls;
  }

  function castRay(ox, oy, angle, maxDist) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let best = maxDist;
    const cols = getColliders();
    for (let i = 0; i < cols.length; i++) {
      const d = rayRectDist(ox, oy, dx, dy, best, cols[i]);
      if (d < best) best = d;
    }
    return best;
  }

  function hasLineOfSight(ax, ay, bx, by) {
    const d = dist(ax, ay, bx, by);
    if (d < 1) return true;
    const angle = Math.atan2(by - ay, bx - ax);
    return castRay(ax, ay, angle, d) >= d - 2;
  }

  function emitNoise(x, y, maxR, color = "rgba(56, 189, 248, 0.65)", lure = false) {
    ripples.push({ x, y, r: 8, maxR, alpha: 0.9, color });
    if (lure) {
      for (const g of guards) {
        if (dist(g.x, g.y, x, y) <= maxR + 65 && g.state !== "alert") {
          g.state = "investigate";
          g.target = { x, y };
          g.waitTimer = 1.6;
          g.suspicion = Math.max(g.suspicion, 0.45);
          sfx.suspicious();
        }
      }
    }
  }

  function spawnBurst(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 120;
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        r: 2 + Math.random() * 2.5,
        color
      });
    }
  }

  function throwPebble() {
    if (mode !== "playing" || player.pebbles <= 0) return;
    player.pebbles--;
    const dx = mouse.x - player.x;
    const dy = mouse.y - player.y;
    const d = Math.hypot(dx, dy);
    const maxThrow = 250;
    const targetDist = Math.min(d || 150, maxThrow);
    const angle = d > 4 ? Math.atan2(dy, dx) : player.angle;
    const tx = clamp(player.x + Math.cos(angle) * targetDist, 32, W - 32);
    const ty = clamp(player.y + Math.sin(angle) * targetDist, 32, H - 32);

    pebbles.push({
      sx: player.x,
      sy: player.y,
      tx,
      ty,
      t: 0,
      dur: 0.38
    });
    updateHUD();
  }

  function triggerDash() {
    if (mode !== "playing" || player.dashCooldown > 0) return;
    let dx = 0, dy = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(player.angle);
      dy = Math.sin(player.angle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }
    player.dashDx = dx;
    player.dashDy = dy;
    player.dashTimer = 0.16;
    player.dashCooldown = 1.35;
    emitNoise(player.x, player.y, 130, "rgba(251, 191, 36, 0.55)", true);
    sfx.dash();
  }

  function formatTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function updateHUD() {
    if (!level) return;
    const delivered = drops.filter(d => d.delivered).length;
    hudLevel.textContent = `${levelIndex + 1} / ${LEVELS.length}`;
    hudParcels.textContent = `${delivered} / ${drops.length}`;
    hudPebbles.textContent = `${player.pebbles}`;
    if (hudLives) {
      hudLives.textContent = player.lives > 0 ? "❤️".repeat(player.lives) : "🖤";
    }
    if (hudScore) {
      hudScore.textContent = `${score}`;
    }
    hudTime.textContent = formatTime(Math.max(0, Math.ceil(timeLeft)));
    hudTime.style.color = timeLeft <= 15 ? "#f87171" : "";

    if (!player.hasPackage) {
      objectiveHint.textContent = "Collect the glowing package before starting deliveries";
    } else if (delivered < drops.length) {
      objectiveHint.textContent = `Deliver ${drops.length - delivered} more parcel(s) to the glowing doors`;
    } else {
      objectiveHint.textContent = "All parcels dropped! Return to the green Extract Van";
    }

    let maxSusp = 0;
    let anyAlert = false;
    for (const g of guards) {
      if (g.state === "alert") anyAlert = true;
      if (g.suspicion > maxSusp) maxSusp = g.suspicion;
    }
    for (const c of cameras) {
      if (c.suspicion > maxSusp) maxSusp = c.suspicion;
    }

    alertMeterFill.style.width = `${Math.round(clamp(maxSusp, 0, 1) * 100)}%`;
    statusBadge.classList.remove("hidden-state", "suspicious-state", "alert-state");
    if (anyAlert) {
      statusBadge.classList.add("alert-state");
      statusText.textContent = "ALERTED!";
    } else if (maxSusp > 0.15) {
      statusBadge.classList.add("suspicious-state");
      statusText.textContent = "SUSPICIOUS";
    } else if (player.hidden) {
      statusBadge.classList.add("hidden-state");
      statusText.textContent = "HIDDEN";
    } else {
      statusText.textContent = "UNSEEN";
    }
  }

  function handlePlayerHit(reason) {
    if (player.invulnTimer > 0) return;
    player.lives -= 1;
    sfx.caught();
    screenShake = 14;
    updateHUD();

    if (player.lives <= 0) {
      setGameOver(reason);
      return;
    }

    // Respawn safely at level start with brief invulnerability
    player.x = level.start.x;
    player.y = level.start.y;
    player.invulnTimer = 2.0;
    for (const g of guards) {
      g.state = "patrol";
      g.suspicion = 0;
      g.target = null;
      g.alertTimer = 0;
    }
  }

  function setGameOver(reason) {
    mode = "gameover";
    sfx.caught();
    screenShake = 14;
    goReason.textContent = reason;
    goLevel.textContent = `${levelIndex + 1}`;
    const delivered = drops.filter(d => d.delivered).length;
    goParcels.textContent = `${delivered} / ${drops.length}`;
    overlayGameOver.classList.remove("hidden");
  }

  function setWin() {
    mode = "win";
    sfx.win();
    if (timesSpotted === 0) {
      score += 300; // Stealth bonus for avoiding detection
    }
    updateHUD();
    winTime.textContent = formatTime(elapsedTime);
    winRank.textContent = timesSpotted === 0 ? "GHOST" : timesSpotted === 1 ? "SHADOW" : "SWIFT";
    if (winScore) {
      winScore.textContent = timesSpotted === 0 ? `${score} (+300)` : `${score}`;
    }
    if (levelIndex < LEVELS.length - 1) {
      winBadge.textContent = "BLOCK CLEARED";
      winTitle.textContent = level.name.toUpperCase();
      winSubtitle.textContent = "Clean drop. Ready for the next neighborhood.";
      btnNext.classList.remove("hidden");
      btnPlayAgain.classList.add("hidden");
    } else {
      winBadge.textContent = "SHIFT COMPLETE";
      winTitle.textContent = "CITY DELIVERED!";
      winSubtitle.textContent = "Every parcel reached its door before sunrise.";
      btnNext.classList.add("hidden");
      btnPlayAgain.classList.remove("hidden");
    }
    overlayWin.classList.remove("hidden");
  }

  function update(dt) {
    // Rain always animates lightly
    for (const r of rainDrops) {
      r.x -= r.speed * 0.18 * dt;
      r.y += r.speed * dt;
      if (r.y > H + 20) {
        r.y = -20;
        r.x = Math.random() * (W + 120);
      }
      if (r.x < -40) r.x = W + 20;
    }

    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 32);

    if (mode !== "playing") return;

    elapsedTime += dt;
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      updateHUD();
      setGameOver("Time ran out before you finished the delivery!");
      return;
    }

    // Player movement
    let mx = 0, my = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

    player.sneaking = !!(keys["ShiftLeft"] || keys["ShiftRight"]);
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      player.x += player.dashDx * 420 * dt;
      player.y += player.dashDy * 420 * dt;
    } else if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      const spd = player.sneaking ? 98 : 178;
      player.x += mx * spd * dt;
      player.y += my * spd * dt;
      player.angle = Math.atan2(my, mx);

      if (!player.sneaking) {
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
          player.stepTimer = 0.34;
          emitNoise(player.x, player.y, 70, "rgba(148, 163, 184, 0.35)", false);
        }
      }
    }

    // Wall & obstacle collisions for player
    for (const w of getColliders()) {
      resolveCircleWall(player, w);
    }

    // Shadow cover check
    player.hidden = level.shadows.some(s => rectContains(s, player.x, player.y));

    // Package pickup check (must collect before starting deliveries)
    if (level.pickupObj && !level.pickupObj.collected) {
      level.pickupObj.pulse += dt * 4;
      if (dist(player.x, player.y, level.pickupObj.x, level.pickupObj.y) <= level.pickupObj.r + player.r) {
        level.pickupObj.collected = true;
        player.hasPackage = true;
        sfx.drop();
        spawnBurst(level.pickupObj.x, level.pickupObj.y, "#fbbf24", 20);
        emitNoise(level.pickupObj.x, level.pickupObj.y, 90, "rgba(251, 191, 36, 0.45)", false);
        updateHUD();
      }
    }

    // Drop zones check (must stand inside the zone to complete delivery)
    for (const d of drops) {
      d.pulse += dt * 3.2;
      if (player.hasPackage && !d.delivered) {
        const inside = dist(player.x, player.y, d.x, d.y) <= d.r;
        if (inside) {
          d.progress = Math.min(1, d.progress + dt / 1.4);
          if (d.progress >= 1) {
            d.delivered = true;
            d.progress = 1;
            score += 500;
            sfx.drop();
            spawnBurst(d.x, d.y, "#fbbf24", 22);
            updateHUD();
          }
        } else if (d.progress > 0) {
          d.progress = Math.max(0, d.progress - dt * 0.9);
        }
      }
    }

    // Extraction check
    const allDelivered = drops.every(d => d.delivered);
    if (allDelivered && rectContains(level.exit, player.x, player.y)) {
      setWin();
      return;
    }

    // Pebbles
    for (let i = pebbles.length - 1; i >= 0; i--) {
      const p = pebbles[i];
      p.t += dt / p.dur;
      if (p.t >= 1) {
        sfx.pebble();
        emitNoise(p.tx, p.ty, 185, "rgba(56, 189, 248, 0.85)", true);
        spawnBurst(p.tx, p.ty, "#38bdf8", 8);
        pebbles.splice(i, 1);
      }
    }

    // Noise ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += (r.maxR - r.r) * 5.2 * dt + 35 * dt;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.r >= r.maxR) ripples.splice(i, 1);
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Guards AI & Detection
    for (const g of guards) {
      const dToPlayer = dist(g.x, g.y, player.x, player.y);
      const effectiveViewDist = player.hidden ? Math.min(68, g.viewDist * 0.35) : g.viewDist;
      const angleToPlayer = Math.atan2(player.y - g.y, player.x - g.x);
      const angleDiff = Math.abs(normalizeAngle(angleToPlayer - g.angle));

      const inCone = dToPlayer <= effectiveViewDist && angleDiff <= g.viewAngle / 2;
      const seesPlayer = inCone && hasLineOfSight(g.x, g.y, player.x, player.y);

      if (seesPlayer) {
        const rate = dToPlayer < 95 ? 2.4 : 1.25;
        g.suspicion = clamp(g.suspicion + rate * dt, 0, 1);
        g.target = { x: player.x, y: player.y };
        if (g.suspicion >= 0.98) {
          if (g.state !== "alert") {
            g.state = "alert";
            timesSpotted++;
            sfx.alert();
            screenShake = 8;
          }
          g.alertTimer = 3.0;
        } else if (g.state === "patrol" && g.suspicion > 0.28) {
          g.state = "investigate";
          sfx.suspicious();
        }
      } else {
        g.suspicion = clamp(g.suspicion - 0.38 * dt, 0, 1);
        if (g.state === "alert") {
          g.alertTimer -= dt;
          if (g.alertTimer <= 0) {
            g.state = "investigate";
            g.waitTimer = 1.4;
          }
        }
      }

      // Movement by state
      if (g.stationary && g.state !== "alert") {
        // Fixed-position guard watches the road with a gentle scan
        const targetAngle = g.baseAngle + Math.sin(elapsedTime * 0.9) * g.sweep;
        g.angle = moveTowardsAngle(g.angle, targetAngle, 2.2 * dt);
      } else if (g.state === "alert" && g.target) {
        const ta = Math.atan2(g.target.y - g.y, g.target.x - g.x);
        g.angle = moveTowardsAngle(g.angle, ta, 5.5 * dt);
        const chaseSpd = g.speed * 1.45;
        g.x += Math.cos(ta) * chaseSpd * dt;
        g.y += Math.sin(ta) * chaseSpd * dt;
      } else if (g.state === "investigate" && g.target) {
        const dT = dist(g.x, g.y, g.target.x, g.target.y);
        if (dT > 16) {
          const ta = Math.atan2(g.target.y - g.y, g.target.x - g.x);
          g.angle = moveTowardsAngle(g.angle, ta, 3.8 * dt);
          g.x += Math.cos(ta) * g.speed * 1.05 * dt;
          g.y += Math.sin(ta) * g.speed * 1.05 * dt;
        } else {
          g.waitTimer -= dt;
          g.angle += Math.sin(elapsedTime * 2.5) * 1.3 * dt;
          if (g.waitTimer <= 0) {
            g.state = "patrol";
            g.target = null;
          }
        }
      } else {
        const wp = g.waypoints[g.wpIndex];
        const dWp = dist(g.x, g.y, wp.x, wp.y);
        if (dWp < 10) {
          g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
        } else {
          const ta = Math.atan2(wp.y - g.y, wp.x - g.x);
          g.angle = moveTowardsAngle(g.angle, ta, 3.2 * dt);
          g.x += Math.cos(ta) * g.speed * dt;
          g.y += Math.sin(ta) * g.speed * dt;
        }
      }

      for (const w of getColliders()) {
        resolveCircleWall(g, w);
      }

      // Catch / Changing Detection Area check
      const detectRadius = g.state === "alert"
        ? Math.max(86, g.detectRadiusBase + g.detectAmp)
        : g.detectRadiusBase + Math.sin(elapsedTime * 1.8 + guards.indexOf(g) * 1.4) * g.detectAmp;
      g.currentDetectRadius = detectRadius;
      if (dToPlayer <= detectRadius && !player.hidden && player.invulnTimer <= 0) {
        g.state = "alert";
        g.suspicion = 1;
        handlePlayerHit("You entered a guard's detection area!");
        return;
      }
      if (g.state === "alert" && dToPlayer <= g.r + player.r + 3 && player.invulnTimer <= 0) {
        handlePlayerHit("A guard chased you down after spotting you.");
        return;
      }
    }

    // Moving Vehicles Hazard
    if (level.liveCars) {
      for (const car of level.liveCars) {
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        if (car.vx > 0 && car.x > car.maxX) car.x = car.minX - car.w;
        if (car.vx < 0 && car.x + car.w < car.minX) car.x = car.maxX + car.w;

        // Player collision with moving vehicle
        const cx = clamp(player.x, car.x, car.x + car.w);
        const cy = clamp(player.y, car.y, car.y + car.h);
        if (dist(player.x, player.y, cx, cy) < player.r - 1 && player.invulnTimer <= 0) {
          handlePlayerHit("You were hit by a passing vehicle!");
          return;
        }
      }
    }

    // Security Cameras
    for (const c of cameras) {
      c.phase += dt * c.speed;
      c.angle = c.baseAngle + Math.sin(c.phase) * c.sweep;
      const dToPlayer = dist(c.x, c.y, player.x, player.y);
      const aToPlayer = Math.atan2(player.y - c.y, player.x - c.x);
      const diff = Math.abs(normalizeAngle(aToPlayer - c.angle));
      const sees = !player.hidden && dToPlayer <= c.viewDist && diff <= c.viewAngle / 2 && hasLineOfSight(c.x, c.y, player.x, player.y);

      if (sees) {
        c.suspicion = clamp(c.suspicion + 1.65 * dt, 0, 1);
        if (c.suspicion >= 0.98) {
          sfx.alert();
          emitNoise(player.x, player.y, 260, "rgba(248, 113, 113, 0.85)", true);
          for (const g of guards) {
            if (dist(g.x, g.y, player.x, player.y) < 340) {
              g.state = "alert";
              g.target = { x: player.x, y: player.y };
              g.alertTimer = 3.2;
              g.suspicion = 1;
            }
          }
          c.suspicion = 0.5;
        }
      } else {
        c.suspicion = clamp(c.suspicion - 0.5 * dt, 0, 1);
      }
    }

    updateHUD();
  }

  function drawVisionCone(ox, oy, angle, viewAngle, viewDist, colorInner, colorOuter) {
    const rays = 36;
    const start = angle - viewAngle / 2;
    const step = viewAngle / rays;

    ctx.beginPath();
    ctx.moveTo(ox, oy);
    for (let i = 0; i <= rays; i++) {
      const a = start + i * step;
      const d = castRay(ox, oy, a, viewDist);
      ctx.lineTo(ox + Math.cos(a) * d, oy + Math.sin(a) * d);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(ox, oy, 8, ox, oy, viewDist);
    grad.addColorStop(0, colorInner);
    grad.addColorStop(1, colorOuter);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function drawHouse(w, index) {
    // Grass/yard pad around house edge
    const roofColors = ["#27344f", "#2d2a4a", "#1f3542", "#312e42"];
    const ridgeColors = ["#3b4d70", "#45406b", "#2f4e60", "#4a4563"];
    const base = roofColors[index % roofColors.length];
    const ridge = ridgeColors[index % ridgeColors.length];

    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fillRect(w.x + 8, w.y + 10, w.w, w.h);

    // Sidewalk / foundation border
    ctx.fillStyle = "#334155";
    ctx.fillRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);

    // House walls base
    ctx.fillStyle = "#1c2538";
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Pitched roof slopes
    const pad = 10;
    const midY = w.y + w.h / 2;
    ctx.fillStyle = base;
    ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, w.h - 8);

    // Upper & lower shaded roof facets for 3D top-down depth
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.beginPath();
    ctx.moveTo(w.x + 4, w.y + 4);
    ctx.lineTo(w.x + w.w - 4, w.y + 4);
    ctx.lineTo(w.x + w.w - pad, midY);
    ctx.lineTo(w.x + pad, midY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.moveTo(w.x + pad, midY);
    ctx.lineTo(w.x + w.w - pad, midY);
    ctx.lineTo(w.x + w.w - 4, w.y + w.h - 4);
    ctx.lineTo(w.x + 4, w.y + w.h - 4);
    ctx.closePath();
    ctx.fill();

    // Roof ridge line
    ctx.strokeStyle = ridge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w.x + pad, midY);
    ctx.lineTo(w.x + w.w - pad, midY);
    ctx.stroke();

    // Roof border
    ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);

    // Chimney
    ctx.fillStyle = "#475569";
    ctx.fillRect(w.x + w.w - 26, w.y + 16, 14, 14);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(w.x + w.w - 22, w.y + 20, 6, 6);

    // Warm lit windows along front/back eaves
    const winCount = Math.max(2, Math.floor((w.w - 30) / 42));
    const spacing = w.w / (winCount + 1);
    for (let i = 1; i <= winCount; i++) {
      const wx = w.x + spacing * i - 7;
      const isLit = (index + i) % 3 !== 0;
      ctx.fillStyle = isLit ? "#fbbf24" : "#1e293b";
      if (isLit) {
        ctx.shadowColor = "rgba(251, 191, 36, 0.7)";
        ctx.shadowBlur = 8;
      }
      ctx.fillRect(wx, w.y + w.h - 6, 14, 4);
      ctx.fillRect(wx, w.y + 2, 14, 4);
      ctx.shadowBlur = 0;
    }

    // Small front porch / doormat on south side
    ctx.fillStyle = "#64748b";
    ctx.fillRect(w.x + w.w / 2 - 14, w.y + w.h, 28, 7);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(w.x + w.w / 2 - 7, w.y + w.h + 1, 14, 4);
  }

  function drawBrickWall(w) {
    // Perimeter brick/stone wall with mortar lines
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = "#293548";
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));

    ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
    ctx.lineWidth = 1;
    if (w.w > w.h) {
      for (let x = w.x; x < w.x + w.w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, w.y);
        ctx.lineTo(x, w.y + w.h);
        ctx.stroke();
      }
    } else {
      for (let y = w.y; y < w.y + w.h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(w.x, y);
        ctx.lineTo(w.x + w.w, y);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }

  function drawNeighborhoodRoads() {
    // Dark green-slate neighborhood lawn base
    ctx.fillStyle = "#111f1d";
    ctx.fillRect(0, 0, W, H);

    // Subtle lawn texture stripes
    ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
    for (let x = 0; x < W; x += 36) {
      ctx.fillRect(x, 0, 18, H);
    }

    // Main Horizontal & Vertical Neighborhood Roads (asphalt + sidewalks + lane markings)
    const hRoads = [
      { y: 20, h: 72 },
      { y: 310, h: 76 },
      { y: 580, h: 78 }
    ];
    const vRoads = [
      { x: 40, w: 92 },
      { x: 378, w: 90 },
      { x: 678, w: 90 },
      { x: 990, w: 90 }
    ];

    // Sidewalks
    ctx.fillStyle = "#2c3647";
    for (const r of hRoads) ctx.fillRect(0, r.y - 10, W, r.h + 20);
    for (const r of vRoads) ctx.fillRect(r.x - 10, 0, r.w + 20, H);

    // Asphalt
    ctx.fillStyle = "#18202c";
    for (const r of hRoads) ctx.fillRect(0, r.y, W, r.h);
    for (const r of vRoads) ctx.fillRect(r.x, 0, r.w, H);

    // Curbs
    ctx.strokeStyle = "rgba(203, 213, 225, 0.16)";
    ctx.lineWidth = 2;
    for (const r of hRoads) {
      ctx.beginPath();
      ctx.moveTo(0, r.y); ctx.lineTo(W, r.y);
      ctx.moveTo(0, r.y + r.h); ctx.lineTo(W, r.y + r.h);
      ctx.stroke();
    }
    for (const r of vRoads) {
      ctx.beginPath();
      ctx.moveTo(r.x, 0); ctx.lineTo(r.x, H);
      ctx.moveTo(r.x + r.w, 0); ctx.lineTo(r.x + r.w, H);
      ctx.stroke();
    }

    // Dashed yellow center lane markings
    ctx.strokeStyle = "rgba(251, 191, 36, 0.32)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 16]);
    for (const r of hRoads) {
      ctx.beginPath();
      ctx.moveTo(0, r.y + r.h / 2);
      ctx.lineTo(W, r.y + r.h / 2);
      ctx.stroke();
    }
    for (const r of vRoads) {
      ctx.beginPath();
      ctx.moveTo(r.x + r.w / 2, 0);
      ctx.lineTo(r.x + r.w / 2, H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crosswalks at intersections
    ctx.fillStyle = "rgba(226, 232, 240, 0.22)";
    for (const hr of hRoads) {
      for (const vr of vRoads) {
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(vr.x + 12 + i * 18, hr.y - 6, 10, 5);
          ctx.fillRect(vr.x + 12 + i * 18, hr.y + hr.h + 1, 10, 5);
        }
      }
    }
  }

  function render() {
    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // Neighborhood lawns, sidewalks, asphalt roads, lane lines & crosswalks
    drawNeighborhoodRoads();

    if (!level) {
      ctx.restore();
      return;
    }

    // Streetlight pools
    for (const l of level.lamps) {
      const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, l.r);
      g.addColorStop(0, "rgba(251, 191, 36, 0.24)");
      g.addColorStop(0.55, "rgba(251, 191, 36, 0.08)");
      g.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shadow cover zones
    for (const s of level.shadows) {
      ctx.fillStyle = "rgba(2, 6, 17, 0.72)";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
      ctx.setLineDash([]);
    }

    // Extract Van zone
    const allDelivered = drops.every(d => d.delivered);
    const ex = level.exit;
    ctx.fillStyle = allDelivered ? "rgba(52, 211, 153, 0.24)" : "rgba(52, 211, 153, 0.08)";
    ctx.fillRect(ex.x, ex.y, ex.w, ex.h);
    ctx.strokeStyle = allDelivered ? "#34d399" : "rgba(52, 211, 153, 0.45)";
    ctx.lineWidth = allDelivered ? 2.5 : 1.5;
    ctx.strokeRect(ex.x, ex.y, ex.w, ex.h);
    ctx.fillStyle = allDelivered ? "#6ee7b7" : "rgba(110, 231, 183, 0.5)";
    ctx.font = "bold 11px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("VAN", ex.x + ex.w / 2, ex.y + ex.h / 2 + 4);

    // Collectible Package Pickup (before delivery starts)
    if (level.pickupObj && !level.pickupObj.collected) {
      const pk = level.pickupObj;
      const pr = pk.r + Math.sin(pk.pulse) * 4;
      const glow = ctx.createRadialGradient(pk.x, pk.y, 4, pk.x, pk.y, pr + 22);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.55)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pr + 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y, pr, 0, Math.PI * 2);
      ctx.stroke();

      // Box graphic
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(pk.x - 10, pk.y - 10, 20, 20);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(pk.x - 10, pk.y - 10, 20, 20);
      ctx.beginPath();
      ctx.moveTo(pk.x - 10, pk.y);
      ctx.lineTo(pk.x + 10, pk.y);
      ctx.moveTo(pk.x, pk.y - 10);
      ctx.lineTo(pk.x, pk.y + 10);
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PICKUP", pk.x, pk.y - 22);
    }

    // Drop Zones
    for (const d of drops) {
      if (d.delivered) {
        ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#34d399";
        ctx.font = "bold 14px 'Segoe UI', sans-serif";
        ctx.fillText("✓", d.x, d.y + 5);
      } else if (!player.hasPackage) {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.fillText("LOCK", d.x, d.y + 4);
      } else {
        const pulseR = d.r + Math.sin(d.pulse) * 4;
        const glow = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, pulseR + 18);
        glow.addColorStop(0, "rgba(251, 191, 36, 0.4)");
        glow.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(d.x, d.y, pulseR + 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        // Hold-to-deliver progress arc when standing inside zone
        if (d.progress > 0) {
          ctx.strokeStyle = "#34d399";
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r + 7, -Math.PI / 2, -Math.PI / 2 + d.progress * Math.PI * 2);
          ctx.stroke();
        }

        // Parcel box icon
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(d.x - 9, d.y - 9, 18, 18);
        ctx.strokeStyle = "#0b1120";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d.x - 9, d.y);
        ctx.lineTo(d.x + 9, d.y);
        ctx.moveTo(d.x, d.y - 9);
        ctx.lineTo(d.x, d.y + 9);
        ctx.stroke();
      }
    }

    // Noise Ripples
    for (const r of ripples) {
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Security Camera Vision Cones
    for (const c of cameras) {
      const alert = c.suspicion > 0.25;
      drawVisionCone(
        c.x, c.y, c.angle, c.viewAngle, c.viewDist,
        alert ? "rgba(248, 113, 113, 0.42)" : "rgba(56, 189, 248, 0.26)",
        "rgba(0, 0, 0, 0)"
      );
    }

    // Guard Detection Areas (visible changing ring to avoid) & Vision Cones
    for (const g of guards) {
      const detectRadius = g.currentDetectRadius || 68;

      ctx.save();
      ctx.fillStyle = g.state === "alert"
        ? "rgba(248, 113, 113, 0.24)"
        : "rgba(239, 68, 68, 0.14)";
      ctx.beginPath();
      ctx.arc(g.x, g.y, detectRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = g.state === "alert"
        ? "rgba(248, 113, 113, 0.9)"
        : "rgba(248, 113, 113, 0.68)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(g.x, g.y, detectRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      let cIn = "rgba(251, 191, 36, 0.28)";
      if (g.state === "alert") cIn = "rgba(248, 113, 113, 0.48)";
      else if (g.state === "investigate" || g.suspicion > 0.2) cIn = "rgba(251, 146, 60, 0.38)";
      drawVisionCone(g.x, g.y, g.angle, g.viewAngle, g.viewDist, cIn, "rgba(0, 0, 0, 0)");
    }

    // Perimeter brick walls & neighborhood houses
    for (let i = 0; i < level.walls.length; i++) {
      const w = level.walls[i];
      if (i < 4) {
        drawBrickWall(w);
      } else {
        drawHouse(w, i - 4);
      }
    }

    // Static Obstacles: Boxes & Parked Vehicles
    if (level.obstacles) {
      for (const o of level.obstacles) {
        // Drop shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.fillRect(o.x + 4, o.y + 5, o.w, o.h);

        if (o.type === "box") {
          ctx.fillStyle = "#92400e";
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = "#d97706";
          ctx.lineWidth = 2;
          ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
          ctx.strokeStyle = "#451a03";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(o.x + 3, o.y + 3);
          ctx.lineTo(o.x + o.w - 3, o.y + o.h - 3);
          ctx.moveTo(o.x + o.w - 3, o.y + 3);
          ctx.lineTo(o.x + 3, o.y + o.h - 3);
          ctx.stroke();
        } else if (o.type === "car") {
          // Body
          ctx.fillStyle = o.color || "#3b82f6";
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(o.x, o.y, o.w, o.h);

          // Windshields
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(o.x + 14, o.y + 4, 12, o.h - 8);
          ctx.fillRect(o.x + o.w - 24, o.y + 4, 10, o.h - 8);

          // Roof
          ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
          ctx.fillRect(o.x + 26, o.y + 5, o.w - 50, o.h - 10);

          // Headlights & Taillights
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(o.x + o.w - 3, o.y + 4, 3, 7);
          ctx.fillRect(o.x + o.w - 3, o.y + o.h - 11, 3, 7);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(o.x, o.y + 4, 3, 7);
          ctx.fillRect(o.x, o.y + o.h - 11, 3, 7);
        }
      }
    }

    // Physical streetlight lamp posts & glowing bulbs
    for (const l of level.lamps) {
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(l.x, l.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Moving Vehicles on Roads (with glowing headlight beams)
    if (level.liveCars) {
      for (const car of level.liveCars) {
        const dir = car.vx >= 0 ? 1 : -1;
        const beamX = dir > 0 ? car.x + car.w : car.x;
        const beamY = car.y + car.h / 2;

        // Headlight cone
        const hg = ctx.createLinearGradient(beamX, beamY, beamX + dir * 115, beamY);
        hg.addColorStop(0, "rgba(254, 240, 138, 0.36)");
        hg.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(beamX, car.y + 4);
        ctx.lineTo(beamX + dir * 115, car.y - 16);
        ctx.lineTo(beamX + dir * 115, car.y + car.h + 16);
        ctx.lineTo(beamX, car.y + car.h - 4);
        ctx.closePath();
        ctx.fill();

        // Car shadow & body
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(car.x + 4, car.y + 5, car.w, car.h);
        ctx.fillStyle = car.color || "#f59e0b";
        ctx.fillRect(car.x, car.y, car.w, car.h);
        ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(car.x, car.y, car.w, car.h);

        // Windshields & roof
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(car.x + 12, car.y + 4, 11, car.h - 8);
        ctx.fillRect(car.x + car.w - 23, car.y + 4, 11, car.h - 8);
        ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
        ctx.fillRect(car.x + 23, car.y + 5, car.w - 46, car.h - 10);

        // Headlights & taillights
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(dir > 0 ? car.x + car.w - 3 : car.x, car.y + 4, 3, 7);
        ctx.fillRect(dir > 0 ? car.x + car.w - 3 : car.x, car.y + car.h - 11, 3, 7);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(dir > 0 ? car.x : car.x + car.w - 3, car.y + 4, 3, 7);
        ctx.fillRect(dir > 0 ? car.x : car.x + car.w - 3, car.y + car.h - 11, 3, 7);
      }
    }

    // Cameras body
    for (const c of cameras) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-5, -5, 13, 10);
      ctx.fillStyle = c.suspicion > 0.25 ? "#f87171" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(8, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pebbles in flight
    for (const p of pebbles) {
      const x = p.sx + (p.tx - p.sx) * p.t;
      const y = p.sy + (p.ty - p.sy) * p.t - Math.sin(p.t * Math.PI) * 28;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Guards
    for (const g of guards) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);

      // Shoulders
      ctx.fillStyle = g.state === "alert" ? "#ef4444" : "#b91c1c";
      ctx.beginPath();
      ctx.arc(0, 0, g.r, 0, Math.PI * 2);
      ctx.fill();

      // Visor / Flashlight direction
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.arc(g.r - 4, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Floating status icon
      if (g.state === "alert") {
        ctx.fillStyle = "#f87171";
        ctx.font = "900 18px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", g.x, g.y - 20);
      } else if (g.state === "investigate" || g.suspicion > 0.25) {
        ctx.fillStyle = "#fbbf24";
        ctx.font = "900 16px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("?", g.x, g.y - 20);
      }
    }

    // Player (Courier)
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    if (player.invulnTimer > 0 && Math.floor(elapsedTime * 14) % 2 === 0) {
      ctx.globalAlpha = 0.25;
    } else if (player.hidden) {
      ctx.globalAlpha = 0.52;
    }

    // Backpack parcel (only shown after collecting the package)
    if (player.hasPackage) {
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-13, -7, 10, 14);
    }

    // Body
    ctx.fillStyle = player.hidden ? "#38bdf8" : "#0ea5e9";
    ctx.beginPath();
    ctx.arc(0, 0, player.r - 1, 0, Math.PI * 2);
    ctx.fill();

    // Head / Cap
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(3, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ambient night rain
    ctx.strokeStyle = "rgba(186, 230, 253, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of rainDrops) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.18, r.y + r.len);
    }
    ctx.stroke();

    ctx.restore();
  }

  // Main loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener("keydown", e => {
    keys[e.code] = true;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "Space" && mode === "playing") {
      triggerDash();
    }
    if ((e.code === "KeyE" || e.code === "KeyF") && mode === "playing") {
      throwPebble();
    }
    if (e.code === "KeyP" && (mode === "playing" || mode === "paused")) {
      togglePause();
    }
  });

  window.addEventListener("keyup", e => {
    keys[e.code] = false;
  });

  canvas.addEventListener("mousemove", e => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (W / rect.width);
    mouse.y = (e.clientY - rect.top) * (H / rect.height);
  });

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      overlayPause.classList.remove("hidden");
    } else if (mode === "paused") {
      mode = "playing";
      overlayPause.classList.add("hidden");
    }
  }

  function startGame() {
    ensureAudio();
    score = 0;
    overlayTitle.classList.add("hidden");
    overlayPause.classList.add("hidden");
    overlayGameOver.classList.add("hidden");
    overlayWin.classList.add("hidden");
    hudEl.classList.remove("hidden");
    controlsBarEl.classList.remove("hidden");
    loadLevel(0);
    mode = "playing";
  }

  btnStart.addEventListener("click", startGame);
  btnResume.addEventListener("click", togglePause);
  btnPause.addEventListener("click", togglePause);

  btnRestart.addEventListener("click", () => {
    ensureAudio();
    overlayPause.classList.add("hidden");
    overlayGameOver.classList.add("hidden");
    loadLevel(levelIndex);
    mode = "playing";
  });

  btnPauseRestart.addEventListener("click", () => {
    overlayPause.classList.add("hidden");
    loadLevel(levelIndex);
    mode = "playing";
  });

  btnRetry.addEventListener("click", () => {
    overlayGameOver.classList.add("hidden");
    loadLevel(levelIndex);
    mode = "playing";
  });

  btnNext.addEventListener("click", () => {
    overlayWin.classList.add("hidden");
    loadLevel(levelIndex + 1);
    mode = "playing";
  });

  btnPlayAgain.addEventListener("click", () => {
    overlayWin.classList.add("hidden");
    loadLevel(0);
    mode = "playing";
  });

  btnSound.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    btnSound.textContent = soundEnabled ? "🔊" : "🔇";
  });

  // Boot with level 0 rendered behind title overlay
  loadLevel(0);
  requestAnimationFrame(loop);
})();
