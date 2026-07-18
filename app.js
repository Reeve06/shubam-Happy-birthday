// Shubam's Magic Birthday Quest - Core Interactivity Engine
// Designed with beautiful parallax effects, day/night transitions, custom Web Audio synthesis, games & celebration physics

document.addEventListener("DOMContentLoaded", () => {
  // --- STATE VARIABLES ---
  const state = {
    theme: "day",
    soundEnabled: false,
    audioInitialized: false,
    synthVolume: 0.3,
    ambientVolume: 0.2,
    triviaScore: 0,
    currentQuestion: 0,
    triviaActive: true,
    constellationPoints: [],
    constellationsFound: 0,
    candlesLit: 0,
    matchIgnited: false,
    cakeFrosting: "#f472b6",
    cakeDrip: "#be185d",
  };

  // --- AUDIO SYNTHESIS SYSTEM (Web Audio API) ---
  let audioCtx = null;
  let masterGain = null;
  let ambientGain = null;
  let synthGain = null;
  let soundscapeInterval = null;
  let birdInterval = null;
  let campfireCrackleInterval = null;
  let melodyTimeout = null;
  let noteIndex = 0;
  let melodyPlaying = false;

  // --- Load YouTube IFrame API ---
  (function loadYouTubeAPI() {
    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
  })();

  let ytPlayer = null;
  let ytReady = false;

  window.onYouTubeIframeAPIReady = function() {
    ytPlayer = new YT.Player('yt-player-container', {
      height: '0',
      width: '0',
      videoId: 'bV2GklFBaT8',
      playerVars: {
        'playsinline': 1,
        'controls': 0,
        'disablekb': 1,
        'fs': 0,
        'modestbranding': 1,
        'rel': 0,
        'showinfo': 0,
        'autoplay': 0,
        'loop': 1,
        'playlist': 'bV2GklFBaT8' // Required for loop
      },
      events: {
        'onReady': () => {
          ytReady = true;
          // Set volume according to vol-music slider
          const volSlider = document.getElementById("vol-music");
          if (volSlider && ytPlayer) {
            ytPlayer.setVolume(parseFloat(volSlider.value) * 200);
          }
          if (state.soundEnabled) {
            ytPlayer.playVideo();
          }
        }
      }
    });
  };

  function playYouTubeMusic() {
    if (ytPlayer && ytReady && state.soundEnabled) {
      ytPlayer.playVideo();
    }
  }

  function pauseYouTubeMusic() {
    if (ytPlayer && ytReady) {
      ytPlayer.pauseVideo();
    }
  }

  function initAudio() {
    if (state.audioInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();

      // Master Gain Node
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0, audioCtx.currentTime); // Start silent, fade in
      masterGain.connect(audioCtx.destination);

      // Subsystem Gain Nodes
      ambientGain = audioCtx.createGain();
      ambientGain.gain.setValueAtTime(state.ambientVolume, audioCtx.currentTime);
      ambientGain.connect(masterGain);

      synthGain = audioCtx.createGain();
      synthGain.gain.setValueAtTime(state.synthVolume, audioCtx.currentTime);
      synthGain.connect(masterGain);

      state.audioInitialized = true;
      startSoundscapes();

      // Fade in master volume
      masterGain.gain.linearRampToValueAtTime(1.0, audioCtx.currentTime + 1.0);
    } catch (e) {
      console.warn("AudioContext failed to load:", e);
    }
  }

  function startSoundscapes() {
    if (!audioCtx) return;

    // Wind background noise
    createWindNoise();

    // Day vs Night Ambient elements
    if (state.theme === "day") {
      startDayAmbience();
    } else {
      startNightAmbience();
    }
  }

  // Synthesize Wind using Bandpass Filtered Noise
  function createWindNoise() {
    try {
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = audioCtx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(3.0, audioCtx.currentTime);

      // Animate wind sweeps
      const windGain = audioCtx.createGain();
      windGain.gain.setValueAtTime(0.03, audioCtx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(windGain);
      windGain.connect(ambientGain);

      whiteNoise.start();

      // Sweep filter frequency randomly to simulate wind gusting
      if (soundscapeInterval) clearInterval(soundscapeInterval);
      soundscapeInterval = setInterval(() => {
        if (!state.soundEnabled) return;
        const now = audioCtx.currentTime;
        const targetFreq = 400 + Math.random() * 600;
        const targetGain = 0.01 + Math.random() * 0.04;
        filter.frequency.exponentialRampToValueAtTime(targetFreq, now + 2);
        windGain.gain.linearRampToValueAtTime(targetGain, now + 2);
      }, 3000);
    } catch (e) {
      console.error("Wind synthesis error:", e);
    }
  }

  function startDayAmbience() {
    stopNightAmbience();
    // Chirping birds periodically
    if (birdInterval) clearInterval(birdInterval);
    birdInterval = setInterval(() => {
      if (!state.soundEnabled) return;
      // Trigger a flock of chirps
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        setTimeout(() => {
          if (state.soundEnabled && state.theme === "day") {
            chirpBird();
          }
        }, i * (150 + Math.random() * 300));
      }
    }, 6000 + Math.random() * 4000);
  }

  function stopDayAmbience() {
    if (birdInterval) {
      clearInterval(birdInterval);
      birdInterval = null;
    }
  }

  function startNightAmbience() {
    stopDayAmbience();
    // Campfire crackling sound (impulsive synthesized pops)
    if (campfireCrackleInterval) clearInterval(campfireCrackleInterval);
    campfireCrackleInterval = setInterval(() => {
      if (!state.soundEnabled) return;
      // Synthesize quick crackles
      if (Math.random() > 0.4) {
        campfirePop();
      }
      if (Math.random() > 0.8) {
        campfireRoar(); // Cozy low rumble
      }
    }, 150);
  }

  function stopNightAmbience() {
    if (campfireCrackleInterval) {
      clearInterval(campfireCrackleInterval);
      campfireCrackleInterval = null;
    }
  }

  function chirpBird() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    const startFreq = 2200 + Math.random() * 800;
    osc.frequency.setValueAtTime(startFreq, now);
    // Sweet upward/downward pitch slide
    osc.frequency.exponentialRampToValueAtTime(startFreq - 1400, now + 0.12 + Math.random() * 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ambientGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function campfirePop() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600 + Math.random() * 1200, now);

    gain.gain.setValueAtTime(0.01 + Math.random() * 0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.01 + Math.random() * 0.015);

    osc.connect(gain);
    gain.connect(ambientGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  function campfireRoar() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(40 + Math.random() * 30, now);
    // Lowpass filter to muffle the roar
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(100, now);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ambientGain);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  // Synthesizing Retro Beep/Boop for game effects
  function playBeep(freq, type, duration) {
    if (!state.soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(synthGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  // --- UI INTERACTIVE LOGIC ---

  // Theme Toggle (Day / Night)
  const themeSwitch = document.getElementById("theme-switch-btn");
  themeSwitch.addEventListener("click", () => {
    state.theme = state.theme === "day" ? "night" : "day";
    document.body.setAttribute("data-theme", state.theme);

    const sliderText = document.querySelector(".theme-switch-slider");
    sliderText.textContent = state.theme === "day" ? "☀️" : "🌙";

    // Switch background soundscape triggers
    if (state.soundEnabled) {
      if (state.theme === "day") {
        startDayAmbience();
      } else {
        startNightAmbience();
      }
    }

    showToast(`Welcome to the forest at ${state.theme}!`);
  });

  // Sound Mix Control
  const soundToggle = document.getElementById("sound-toggle");
  const masterVolumeRange = document.getElementById("vol-master");
  const musicVolumeRange = document.getElementById("vol-music");
  const audioWidget = document.querySelector(".audio-mix-widget");

  soundToggle.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    audioWidget.classList.toggle("active", state.soundEnabled);
    soundToggle.innerHTML = state.soundEnabled ? "🔊" : "🔇";

    if (state.soundEnabled) {
      initAudio();
      if (audioCtx) audioCtx.resume();
      if (masterGain) masterGain.gain.setValueAtTime(masterVolumeRange.value, audioCtx.currentTime);
      if (state.theme === "day") startDayAmbience();
      else startNightAmbience();

      // Play YouTube background music
      playYouTubeMusic();
    } else {
      if (audioCtx) audioCtx.suspend();
      
      // Pause YouTube background music
      pauseYouTubeMusic();
    }
  });

  masterVolumeRange.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    if (masterGain && state.soundEnabled) {
      masterGain.gain.setValueAtTime(val, audioCtx.currentTime);
    }
  });

  musicVolumeRange.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    state.synthVolume = val;
    if (synthGain && state.soundEnabled) {
      synthGain.gain.setValueAtTime(val, audioCtx.currentTime);
    }
    if (ytPlayer && ytReady) {
      ytPlayer.setVolume(val * 200);
    }
  });

  // --- PARALLAX MOUSE EFFECT ---
  const parallaxContainer = document.querySelector(".parallax-container");
  const skyLayer = document.querySelector(".sky-layer");
  const cloudLayer = document.querySelector(".cloud-layer");
  const treeLayer = document.querySelector(".tree-layer");

  window.addEventListener("mousemove", (e) => {
    const xOffset = (e.clientX / window.innerWidth - 0.5) * 2; // -1 to 1
    const yOffset = (e.clientY / window.innerHeight - 0.5) * 2; // -1 to 1

    // Apply offset with varying speeds to simulate depth
    skyLayer.style.transform = `translate(${xOffset * 5}px, ${yOffset * 3}px)`;
    cloudLayer.style.transform = `translate(${xOffset * 15}px, ${yOffset * 8}px)`;
    treeLayer.style.transform = `translate(${xOffset * -25}px, ${yOffset * -10}px)`;
  });

  // --- ENVELOPE SPLASH OVERLAY CLICK ---
  const splashOverlay = document.getElementById("splash-overlay");
  const envelopeWrapper = document.querySelector(".envelope-wrapper");
  const openCardBtn = document.getElementById("open-card-btn");

  envelopeWrapper.addEventListener("click", (e) => {
    if (e.target.id === "open-card-btn") return; // Button handles transition
    envelopeWrapper.classList.toggle("open");
    playBeep(440, 'sine', 0.1);
  });

  openCardBtn.addEventListener("click", () => {
    envelopeWrapper.classList.add("open");
    playBeep(587.33, 'sine', 0.2);

    // Auto-enable sound on entry
    state.soundEnabled = true;
    audioWidget.classList.add("active");
    soundToggle.innerHTML = "🔊";

    initAudio();
    if (audioCtx) {
      audioCtx.resume();
      if (masterGain) {
        masterGain.gain.setValueAtTime(masterVolumeRange.value, audioCtx.currentTime);
      }
    }
    if (state.theme === "day") startDayAmbience();
    else startNightAmbience();

    // Play YouTube background music
    playYouTubeMusic();

    setTimeout(() => {
      splashOverlay.classList.add("hidden");
      showToast("Welcome to Shubam's Park! 🌲 Master volume can be controlled in top right.");
    }, 600);
  });

  // --- THE WISHING TREE DATA & POPUPS ---
  const wishesData = [
    { author: "Reeve", relation: "Friend since 2008", msg: "Back in 2008, 18 years ago, our friendship started! Happy Birthday, brother! Through all the changes, our bond is as strong as ever.", avatar: "🤝" },
    { author: "Reeve", relation: "School Times", msg: "Remember school times? It was the absolute best time hanging out together, playing Beyblades for hours, and playing cricket outside till sunset! Let's keep that spirit alive!", avatar: "🏏" },
    { author: "Reeve", relation: "Engineer Bond", msg: "You went into Mechanical Engineering and I went into Software Engineering. Different fields, but the exact same wavelength!", avatar: "⚙️" },
    { author: "Reeve", relation: "Late Nights", msg: "Cheers to all the chats, and the inside jokes that only we will ever understand. Never change, man!", avatar: "☕" },
    { author: "Reeve", relation: "Always There", msg: "No matter how busy life gets or which paths we follow, I know I can count on you. Thanks for being the most reliable brother.", avatar: "🔒" },
    { author: "Reeve", relation: "Adventure Partner", msg: "From random cycling trips in the rain to planning next get-togethers, you've been the best partner-in-crime. Let's make this year legendary!", avatar: "🚴" },
    { author: "Reeve", relation: "Looking Forward", msg: "Happy Birthday, Shubam! Here is to laughter, and brotherhood. Have an amazing year ahead!", avatar: "👑" }
  ];

  const wishingNodes = document.querySelectorAll(".wishing-node");
  const wishOverlay = document.getElementById("wish-overlay");
  const wishAvatar = document.querySelector(".wish-avatar");
  const wishAuthor = document.querySelector(".wish-author");
  const wishRelation = document.querySelector(".wish-relation");
  const wishMessage = document.querySelector(".wish-message");
  const closeWishBtn = document.getElementById("close-wish-btn");
  const clickedLanterns = new Set();

  wishingNodes.forEach((node) => {
    node.addEventListener("click", () => {
      const idx = parseInt(node.getAttribute("data-index")) - 1;
      const data = wishesData[idx];

      // Track clicks
      clickedLanterns.add(idx);

      // Load details into the popup card
      wishAvatar.textContent = data.avatar;
      wishAuthor.textContent = data.author;
      wishRelation.textContent = data.relation;
      wishMessage.textContent = data.msg;

      wishOverlay.classList.add("active");
      playBeep(523.25, 'sine', 0.15); // Friendly chime

      // Check if all lanterns have been read to unlock the cake studio
      if (clickedLanterns.size === wishesData.length) {
        setTimeout(() => {
          const cakeSection = document.getElementById("cake-section");
          cakeSection.style.opacity = "1";
          cakeSection.style.pointerEvents = "auto";
          document.querySelector(".cake-spot").style.opacity = "1";
          document.querySelector(".matchbox-holder").style.opacity = "1";
          showToast("🎂 All wishes read! Unlocking the Campfire Cake Studio...");
        }, 500);
      }
    });
  });

  closeWishBtn.addEventListener("click", () => {
    wishOverlay.classList.remove("active");
    playBeep(349.23, 'sine', 0.1);

    // Auto scroll to cake section on completing all wishes
    if (clickedLanterns.size === wishesData.length) {
      setTimeout(() => {
        const target = document.getElementById("cake-section");
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 400);
    }
  });

  wishOverlay.addEventListener("click", (e) => {
    if (e.target === wishOverlay) {
      wishOverlay.classList.remove("active");
      playBeep(349.23, 'sine', 0.1);

      // Auto scroll to cake section on completing all wishes
      if (clickedLanterns.size === wishesData.length) {
        setTimeout(() => {
          const target = document.getElementById("cake-section");
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        }, 400);
      }
    }
  });

  // --- VIRTUAL CAKE & MATCHSTICK PHYSICS ---
  const matchstick = document.getElementById("matchstick");
  const matchstickFlame = matchstick.querySelector(".matchstick-flame");
  const campfireSpot = document.querySelector(".campfire-spot");
  const candles = document.querySelectorAll(".candle");
  const cakeSection = document.getElementById("cake-section");

  // Drag and drop Matchstick via Mouse/Touch Events
  let matchX = 0, matchY = 0;
  let initialX = 0, initialY = 0;
  let isDraggingMatch = false;

  matchstick.addEventListener("mousedown", (e) => {
    isDraggingMatch = true;
    initialX = e.clientX - matchX;
    initialY = e.clientY - matchY;
    matchstick.style.transition = 'none';
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDraggingMatch) return;
    matchX = e.clientX - initialX;
    matchY = e.clientY - initialY;
    matchstick.style.transform = `translate(${matchX}px, ${matchY}px)`;

    // Check collision with campfire to ignite match
    const matchRect = matchstick.getBoundingClientRect();
    const fireRect = campfireSpot.getBoundingClientRect();

    if (!state.matchIgnited &&
      matchRect.left < fireRect.right &&
      matchRect.right > fireRect.left &&
      matchRect.top < fireRect.bottom &&
      matchRect.bottom > fireRect.top) {

      igniteMatch();
    }

    // Check collision of ignited match with candles
    if (state.matchIgnited) {
      candles.forEach((c, idx) => {
        if (!c.classList.contains("lit")) {
          const candleRect = c.getBoundingClientRect();
          if (matchRect.left < candleRect.right &&
            matchRect.right > candleRect.left &&
            matchRect.top < candleRect.bottom &&
            matchRect.bottom > candleRect.top) {

            lightCandle(c);
          }
        }
      });
    }
  });

  window.addEventListener("mouseup", () => {
    if (!isDraggingMatch) return;
    isDraggingMatch = false;

    // Snap match back to box
    matchstick.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    matchX = 0;
    matchY = 0;
    matchstick.style.transform = `translate(0, 0)`;
  });

  function igniteMatch() {
    state.matchIgnited = true;
    matchstick.classList.add("ignited");
    playBeep(330, 'sawtooth', 0.05);
    // Sound sizzle simulation
    if (state.soundEnabled) {
      playBeep(1200, 'triangle', 0.2);
    }
    showToast("Match lit! Now hover it over the candles!");
  }

  function lightCandle(candleNode) {
    candleNode.classList.add("lit");
    state.candlesLit++;
    playBeep(440 + state.candlesLit * 110, 'sine', 0.15); // Musical arpeggio

    if (state.candlesLit === 4) {
      // All candles lit! Activate blowing trigger
      document.querySelector(".celebration-prompt").classList.add("active");
      showToast("All candles lit! Click 'Blow Out Candles' or double click the cake to celebrate!");

      // Start looping happy birthday track
      startMelody();
    }
  }

  // Blowing out candles action
  const blowBtn = document.getElementById("blow-btn");
  blowBtn.addEventListener("click", () => {
    if (state.candlesLit < 4) {
      showToast("Light all 4 candles first using the matches!");
      return;
    }
    blowOutCandles();
  });

  // Double click cake as shortcut
  document.querySelector(".cake-canvas").addEventListener("dblclick", () => {
    if (state.candlesLit === 4) {
      blowOutCandles();
    }
  });

  function blowOutCandles() {
    // Extinguish candles
    candles.forEach(c => c.classList.remove("lit"));
    state.candlesLit = 0;
    state.matchIgnited = false;
    matchstick.classList.remove("ignited");

    // Hide trigger
    document.querySelector(".celebration-prompt").classList.remove("active");

    // Play celebratory fanfares & stop music
    stopMelody();
    playBeep(523.25, 'triangle', 0.1);
    setTimeout(() => playBeep(659.25, 'triangle', 0.1), 100);
    setTimeout(() => playBeep(783.99, 'triangle', 0.15), 200);
    setTimeout(() => playBeep(1046.50, 'triangle', 0.4), 300);

    showToast("💨 Candles blown out! HAPPY BIRTHDAY SHUBAM!!! 🎉🎂");

    // Launch massive fullscreen celebration fireworks and confetti
    triggerCelebrationParticles();
  }

  // Cake Customize controls
  const frostingColors = document.querySelectorAll(".frosting-dot");
  const dripColors = document.querySelectorAll(".drip-dot");

  frostingColors.forEach(dot => {
    dot.addEventListener("click", (e) => {
      frostingColors.forEach(d => d.classList.remove("active"));
      dot.classList.add("active");
      const col = dot.getAttribute("data-color");
      document.querySelector(".cake-layer-bottom").style.setProperty("--cake-frosting", col);
      playBeep(440, 'sine', 0.05);
    });
  });

  dripColors.forEach(dot => {
    dot.addEventListener("click", () => {
      dripColors.forEach(d => d.classList.remove("active"));
      dot.classList.add("active");
      const col = dot.getAttribute("data-color");
      document.querySelectorAll(".frosting-drip").forEach(drip => {
        drip.style.setProperty("--cake-drip", col);
      });
      document.querySelectorAll(".drip-drop").forEach(drop => {
        drop.style.setProperty("--cake-drip", col);
      });
      playBeep(480, 'sine', 0.05);
    });
  });

  // --- CELEBRATION PARTICLES ENGINE (Fullscreen Canvas) ---
  const celeCanvas = document.getElementById("celebration-canvas");
  const cctx = celeCanvas.getContext("2d");
  let particles = [];

  function resizeCeleCanvas() {
    celeCanvas.width = window.innerWidth;
    celeCanvas.height = window.innerHeight;
  }
  resizeCeleCanvas();
  window.addEventListener("resize", resizeCeleCanvas);

  class ConfettiParticle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 15;
      this.vy = -(5 + Math.random() * 12);
      this.gravity = 0.25;
      this.drag = 0.98;
      this.size = 6 + Math.random() * 8;
      this.color = `hsl(${Math.random() * 360}, 90%, 60%)`;
      this.rotation = Math.random() * Math.PI;
      this.rotationSpeed = (Math.random() - 0.5) * 0.2;
    }

    update() {
      this.vx *= this.drag;
      this.vy *= this.drag;
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.rotation += this.rotationSpeed;
    }

    draw() {
      cctx.save();
      cctx.translate(this.x, this.y);
      cctx.rotate(this.rotation);
      cctx.fillStyle = this.color;
      cctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
      cctx.restore();
    }
  }

  class FireworkParticle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      this.angle = Math.random() * Math.PI * 2;
      this.speed = 2 + Math.random() * 8;
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
      this.gravity = 0.12;
      this.drag = 0.95;
      this.alpha = 1.0;
      this.fade = 0.015 + Math.random() * 0.02;
      this.color = color || `hsl(${Math.random() * 360}, 100%, 70%)`;
    }

    update() {
      this.vx *= this.drag;
      this.vy *= this.drag;
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.alpha -= this.fade;
    }

    draw() {
      cctx.save();
      cctx.globalAlpha = Math.max(0, this.alpha);
      cctx.beginPath();
      cctx.fillStyle = this.color;
      cctx.shadowColor = this.color;
      cctx.shadowBlur = 10;
      cctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
      cctx.fill();
      cctx.restore();
    }
  }

  function launchCelebrationFirework(x, y) {
    const color = `hsl(${Math.random() * 360}, 100%, 65%)`;
    for (let i = 0; i < 40; i++) {
      particles.push(new FireworkParticle(x, y, color));
    }
  }

  function triggerCelebrationParticles() {
    // Generate massive confetti spray
    for (let i = 0; i < 150; i++) {
      particles.push(new ConfettiParticle(window.innerWidth / 2, window.innerHeight - 50));
    }

    // Launch multiple fireworks
    for (let j = 0; j < 6; j++) {
      setTimeout(() => {
        const fireworkX = 100 + Math.random() * (window.innerWidth - 200);
        const fireworkY = 100 + Math.random() * (window.innerHeight - 300);
        launchCelebrationFirework(fireworkX, fireworkY);
      }, j * 400);
    }
  }



  function animateCeleParticles() {
    cctx.clearRect(0, 0, celeCanvas.width, celeCanvas.height);

    particles = particles.filter(p => {
      p.update();
      p.draw();
      return p.alpha === undefined ? (p.y < celeCanvas.height + 20) : (p.alpha > 0);
    });

    requestAnimationFrame(animateCeleParticles);
  }
  animateCeleParticles();

  // --- GENERAL TOAST NOTIFICATIONS ---
  const toastNode = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    toastNode.textContent = message;
    toastNode.classList.add("active");

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastNode.classList.remove("active");
    }, 3500);
  }
});
