/* =========================================================
   CALENDARIO DE ADVIENTO 2026 - LÓGICA E INTERACCIONES
   ========================================================= */

(() => {
  "use strict";

  const CONFIG = {
    // MODO DE PRUEBA:
    // true  = permite abrir los 24 días, incluso antes de su fecha.
    // false = respeta las fechas del 8 al 31 de diciembre de 2026.
    TEST_MODE: true,
    YEAR: 2026,
    FIRST_DAY: 8,
    LAST_DAY: 31,
    YOUTUBE_ID: "aAkMkVFwAoo",
    DEFAULT_VOLUME: 55,
    SNOW_COUNT_DESKTOP: 54,
    SNOW_COUNT_MOBILE: 34,
    SPARKLE_COUNT: 76
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const giftScene = $("#gift-scene");
  const bookScene = $("#book-scene");
  const giftBox = $("#gift-box");
  const giftLid = $("#gift-lid");
  const goldBow = $("#gold-bow");
  const openGiftButton = $("#open-gift");
  const giftHint = $("#gift-hint");
  const giftStep = $("#gift-step");
  const doorsLayer = $("#doors-layer");
  const modal = $("#gift-modal");
  const closeModalButton = $("#close-modal");
  const revealDay = $("#reveal-day");
  const revealTitle = $("#reveal-title");
  const revealContent = $("#reveal-content");
  const dateMessage = $("#date-message");
  const musicToggle = $("#music-toggle");
  const muteToggle = $("#mute-toggle");
  const volumeSlider = $("#music-volume");

  let giftClicks = 0;
  let player = null;
  let playerReady = false;
  let musicStarted = false;
  let isMuted = false;
  let currentVolume = CONFIG.DEFAULT_VOLUME;
  let currentDoor = null;

  const doorStates = new Map();

  /* ---------------------------------------------------------
     UTILIDADES
  --------------------------------------------------------- */
  const random = (min, max) => Math.random() * (max - min) + min;
  const isMobile = () => window.matchMedia("(max-width: 700px)").matches;

  function makeSparkle(layer, x, y, size, duration, delay) {
    const node = document.createElement("i");
    node.className = "sparkle";
    node.style.setProperty("--x", `${x}%`);
    node.style.setProperty("--y", `${y}%`);
    node.style.setProperty("--size", `${size}px`);
    node.style.setProperty("--duration", `${duration}s`);
    node.style.setProperty("--delay", `${delay}s`);
    layer.appendChild(node);
  }

  function createAtmosphere() {
    const snowLayer = $("#snow-layer");
    const sparkleLayer = $("#sparkle-layer");
    const snowCount = isMobile() ? CONFIG.SNOW_COUNT_MOBILE : CONFIG.SNOW_COUNT_DESKTOP;

    for (let i = 0; i < snowCount; i++) {
      const flake = document.createElement("span");
      const isDot = Math.random() < .48;
      const isBurgundy = !isDot && Math.random() < .17;
      flake.className = `snowflake${isDot ? " particle" : ""}${isBurgundy ? " burgundy" : ""}`;
      if (!isDot) flake.textContent = Math.random() < .5 ? "❄" : "✧";
      flake.style.setProperty("--x", `${random(0, 100)}%`);
      flake.style.setProperty("--size", `${isDot ? random(2, 5) : random(8, 17)}px`);
      flake.style.setProperty("--duration", `${random(10, 23)}s`);
      flake.style.setProperty("--delay", `${random(-23, 0)}s`);
      flake.style.setProperty("--drift", `${random(-18, 18)}px`);
      flake.style.setProperty("--opacity", `${random(.28, .7)}`);
      snowLayer.appendChild(flake);
    }

    for (let i = 0; i < CONFIG.SPARKLE_COUNT; i++) {
      makeSparkle(sparkleLayer, random(1, 99), random(2, 98), random(2, 5), random(2.8, 7.5), random(-7, 0));
    }
  }

  /* ---------------------------------------------------------
     CAJA: CUATRO INTERACCIONES PROGRESIVAS
  --------------------------------------------------------- */
  function restartAnimation(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  }

  function giftClick() {
    if (giftClicks >= 4) return;
    giftClicks += 1;

    const shakeClass = `shake-${Math.min(giftClicks, 3)}`;
    if (giftClicks <= 3) {
      restartAnimation(giftBox, shakeClass);
      restartAnimation(goldBow, "bow-vibrate");
      giftHint.textContent = [
        "¿Escuchaste eso?",
        "Parece que hay algo dentro...",
        "¡Ya casi está!"
      ][giftClicks - 1];
      giftStep.textContent = `${4 - giftClicks} movimientos restantes`;
      if (giftClicks === 3) {
        giftBox.classList.add("ribbon-loose");
        createBurst(window.innerWidth / 2, window.innerHeight * .48, 18);
      }
      return;
    }

    giftHint.textContent = "Un poquito de magia...";
    giftStep.textContent = "Abriendo...";
    openGiftButton.disabled = true;
    giftBox.classList.add("opened");
    goldBow.classList.remove("subtle-sway");
    createBurst(window.innerWidth / 2, window.innerHeight * .45, 42);
    startMusicAfterGesture();

    window.setTimeout(() => {
      giftScene.classList.remove("active");
      bookScene.classList.add("active");
      runTreeSequence();
      dateMessage.textContent = CONFIG.TEST_MODE
        ? "Modo de prueba activado: podés descubrir los 24 días."
        : "Elegí una puertita y descubrí qué guarda adentro.";
    }, 1450);
  }

  openGiftButton.addEventListener("click", giftClick);

  /* ---------------------------------------------------------
     ÁRBOL: ESPIRAL DE LUCES Y OLA ASCENDENTE/DESCENDENTE
  --------------------------------------------------------- */
  function buildTreeLights() {
    const spiral = $("#tree-spiral");
    const total = 92;
    const points = [];
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const y = 5 + t * 88;
      const radius = 5 + t * 43;
      const angle = t * Math.PI * 8.3;
      const x = 50 + Math.cos(angle) * radius;
      points.push({ x, y });
    }

    points.forEach((point, index) => {
      const light = document.createElement("span");
      light.className = "tree-light";
      light.dataset.index = String(index);
      light.style.setProperty("--x", `${point.x}%`);
      light.style.setProperty("--y", `${point.y}%`);
      light.style.setProperty("--d", `${random(3.2, 5.4)}px`);
      light.style.setProperty("--glow", `${random(5, 11)}px`);
      light.style.setProperty("--base", `${random(.55, .9)}`);
      light.style.setProperty("--twinkle", `${random(1.2, 3.4)}s`);
      light.style.setProperty("--phase", `${random(-3.4, 0)}s`);
      spiral.appendChild(light);
    });

    // Segunda hilera: espiral paralela, ligeramente desplazada y con ritmo propio.
    const secondSpiral = $("#tree-spiral-second");
    for (let i = 0; i < 68; i++) {
      const t = i / 67;
      const y = 9 + t * 82;
      const radius = 9 + t * 36;
      const angle = t * Math.PI * 8.3 + Math.PI * .72;
      const light = document.createElement("span");
      light.className = "tree-light second-row-light";
      light.dataset.index = String(i);
      light.style.setProperty("--x", `${50 + Math.cos(angle) * radius}%`);
      light.style.setProperty("--y", `${y}%`);
      light.style.setProperty("--d", `${random(2.8, 4.8)}px`);
      light.style.setProperty("--glow", `${random(4, 9)}px`);
      light.style.setProperty("--base", `${random(.48, .82)}`);
      light.style.setProperty("--twinkle", `${random(1.7, 4.1)}s`);
      light.style.setProperty("--phase", `${random(-4.1, 0)}s`);
      secondSpiral.appendChild(light);
    }
  }

  function sleep(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
  }

  async function runTreeSequence() {
    const lights = $$(".tree-light");
    const star = $(".tree-star");
    if (!lights.length || !star) return;

    // Se ejecuta una secuencia ascendente, tres pulsaciones de estrella
    // y una secuencia descendente. Los titileos individuales siguen activos.
    const secondLights = $$(".second-row-light");
    runSecondTreeSequence(secondLights);
    while (bookScene.classList.contains("active")) {
      for (let i = lights.length - 1; i >= 0; i--) {
        lights[i].classList.remove("wave-down");
        lights[i].classList.add("wave-up");
        await sleep(42);
      }

      star.classList.remove("star-sequence");
      void star.offsetWidth;
      star.classList.add("star-sequence");
      await sleep(1750);

      for (let i = 0; i < lights.length; i++) {
        lights[i].classList.remove("wave-up");
        lights[i].classList.add("wave-down");
        await sleep(28);
      }
      await sleep(900);
    }
  }


  async function runSecondTreeSequence(lights) {
    if (!lights.length) return;
    while (bookScene.classList.contains("active")) {
      for (let i = lights.length - 1; i >= 0; i--) {
        lights[i].classList.remove("wave-down");
        lights[i].classList.add("wave-up");
        await sleep(57);
      }
      await sleep(700);
      for (let i = 0; i < lights.length; i++) {
        lights[i].classList.remove("wave-up");
        lights[i].classList.add("wave-down");
        await sleep(43);
      }
      await sleep(1250);
    }
  }

  /* ---------------------------------------------------------
     COMPARTIMENTOS: DISTRIBUCIÓN IRREGULAR Y APERTURA
  --------------------------------------------------------- */
  // Coordenadas relativas al área completa del libro. Se alternan
  // páginas, tamaños y rotaciones; no se utiliza una cuadrícula uniforme.
  const doorLayout = [
    [5,17,8,12,-5],[16,7,7,15,4],[28,20,8,11,-3],[39,8,7,13,5],
    [6,40,7,14,3],[17,30,8,12,-4],[29,43,7,13,4],[39,31,8,12,-2],
    [5,68,8,13,-3],[16,57,7,15,4],[28,72,8,12,-4],[40,60,7,14,3],
    [53,16,8,12,3],[64,7,7,15,-4],[76,20,8,11,4],[87,8,7,13,-3],
    [53,42,7,14,-4],[64,31,8,12,3],[76,44,7,13,-3],[87,32,8,12,4],
    [53,69,8,13,4],[64,57,7,14,-3],[76,72,8,12,3],[87,60,7,14,-4]
  ];

  function getCurrentDate() {
    return new Date();
  }

  function isDayAvailable(day) {
    if (CONFIG.TEST_MODE) return true;
    const now = getCurrentDate();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayDate = new Date(CONFIG.YEAR, 11, day);
    return today >= dayDate;
  }

  function createDoors() {
    for (let day = CONFIG.FIRST_DAY; day <= CONFIG.LAST_DAY; day++) {
      const index = day - CONFIG.FIRST_DAY;
      const [x, y, w, h, rot] = doorLayout[index];
      const door = document.createElement("button");
      door.type = "button";
      door.className = `door${day === 24 || day === 31 ? " special" : ""}`;
      door.style.setProperty("--x", `${x}%`);
      door.style.setProperty("--y", `${y}%`);
      door.style.setProperty("--w", `${w}%`);
      door.style.setProperty("--h", `${h}%`);
      door.style.setProperty("--rot", `${rot}deg`);
      door.dataset.day = String(day);
      door.innerHTML = `<span class="door-number">${day}</span>`;
      const available = isDayAvailable(day);
      door.disabled = !available;
      if (!available) door.classList.add("locked");
      door.setAttribute("aria-label", available ? `Abrir día ${day}` : `Día ${day}, todavía cerrado`);
      door.addEventListener("click", () => handleDoorClick(door, day));
      doorsLayer.appendChild(door);
      doorStates.set(day, { clicks: 0, opened: false, door });
    }
  }

  async function handleDoorClick(door, day) {
    const state = doorStates.get(day);
    if (!state || !isDayAvailable(day)) return;

    if (state.opened) {
      showGift(day);
      return;
    }

    state.clicks += 1;
    if (state.clicks === 1) {
      restartAnimation(door, "opening");
      createBurst(window.innerWidth * (door.getBoundingClientRect().left / window.innerWidth), window.innerHeight * .52, 7);
      dateMessage.textContent = `El día ${day} guarda algo especial...`;
      return;
    }

    if (state.clicks === 2) {
      restartAnimation(door, "cracking");
      createBurst(window.innerWidth * (door.getBoundingClientRect().left / window.innerWidth), window.innerHeight * .52, 12);
      dateMessage.textContent = "El papel comienza a abrirse...";
      return;
    }

    state.opened = true;
    door.classList.add("torn");
    createPaperFragments(door);
    createBurst(window.innerWidth / 2, window.innerHeight * .48, 24);
    await sleep(420);
    showGift(day);
  }

  function createPaperFragments(door) {
    const rect = door.getBoundingClientRect();
    const fragmentCount = 7;
    for (let i = 0; i < fragmentCount; i++) {
      const fragment = document.createElement("span");
      fragment.className = "door-fragment";
      fragment.style.left = `${rect.left + random(0, rect.width * .7)}px`;
      fragment.style.top = `${rect.top + random(0, rect.height * .7)}px`;
      fragment.style.width = `${random(5, 13)}px`;
      fragment.style.height = `${random(5, 12)}px`;
      fragment.style.setProperty("--dx", `${random(-48, 48)}px`);
      fragment.style.setProperty("--dy", `${random(-42, 38)}px`);
      fragment.style.setProperty("--turn", `${random(-130, 130)}deg`);
      document.body.appendChild(fragment);
      window.setTimeout(() => fragment.remove(), 900);
    }
  }

  /* ---------------------------------------------------------
     PRESENTACIÓN DE REGALOS
  --------------------------------------------------------- */
  function showGift(day) {
    currentDoor = day;
    const gift = window.ADVENT_GIFTS?.[day] || {
      title: "A little surprise",
      type: "text",
      paragraphs: ["Todavía falta agregar el contenido de este día."]
    };

    revealDay.textContent = `DECEMBER ${day} · 2026`;
    revealTitle.textContent = gift.title || "A little surprise";
    revealContent.innerHTML = "";

    if (gift.type === "text") {
      (gift.paragraphs || []).forEach(paragraph => {
        const p = document.createElement("p");
        p.textContent = paragraph;
        revealContent.appendChild(p);
      });
    } else if (gift.type === "image") {
      const img = document.createElement("img");
      img.src = gift.url;
      img.alt = gift.alt || "Imagen del regalo";
      revealContent.appendChild(img);
      if (gift.caption) {
        const p = document.createElement("p");
        p.textContent = gift.caption;
        revealContent.appendChild(p);
      }
    } else if (gift.type === "video") {
      const video = document.createElement("video");
      video.src = gift.url;
      video.controls = true;
      video.playsInline = true;
      video.className = "gift-video";
      video.style.maxWidth = "100%";
      revealContent.appendChild(video);
    } else if (gift.type === "audio") {
      const audio = document.createElement("audio");
      audio.src = gift.url;
      audio.controls = true;
      audio.style.width = "100%";
      revealContent.appendChild(audio);
      if (gift.caption) {
        const p = document.createElement("p");
        p.textContent = gift.caption;
        revealContent.appendChild(p);
      }
    } else if (gift.type === "link") {
      const p = document.createElement("p");
      p.textContent = gift.description || "Hay algo especial para descubrir:";
      const a = document.createElement("a");
      a.href = gift.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = gift.linkText || "Abrir enlace";
      p.appendChild(document.createElement("br"));
      p.appendChild(a);
      revealContent.appendChild(p);
    }

    const revealCard = $(".reveal-card");
    revealCard.classList.remove("design-1", "design-2", "design-3", "design-4", "special-reveal", "christmas-special", "newyear-special");
    if (day === 24 || day === 31) {
      revealCard.classList.add("special-reveal", day === 24 ? "christmas-special" : "newyear-special");
    } else {
      // Secuencia rotativa pseudo-aleatoria y sin repetir diseño en días consecutivos.
      const design = ((day - CONFIG.FIRST_DAY) % 4) + 1;
      revealCard.classList.add(`design-${design}`);
    }
    modal.classList.add("visible");
    modal.setAttribute("aria-hidden", "false");
    if (day === 24 || day === 31) {
      createBurst(window.innerWidth / 2, window.innerHeight / 2, 64);
      window.setTimeout(() => createBurst(window.innerWidth / 2, window.innerHeight / 2, 36), 260);
    }
    closeModalButton.focus();
  }

  function closeGiftModal() {
    modal.classList.remove("visible");
    modal.setAttribute("aria-hidden", "true");
    currentDoor = null;
  }

  closeModalButton.addEventListener("click", closeGiftModal);
  $(".modal-backdrop").addEventListener("click", closeGiftModal);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal.classList.contains("visible")) closeGiftModal();
  });

  /* ---------------------------------------------------------
     PARTÍCULAS DE DESTELLO PARA INTERACCIONES
  --------------------------------------------------------- */
  function createBurst(x, y, amount) {
    const layer = $("#sparkle-layer");
    for (let i = 0; i < amount; i++) {
      const node = document.createElement("i");
      node.className = "sparkle burst-sparkle";
      node.style.left = `${x + random(-55, 55)}px`;
      node.style.top = `${y + random(-38, 38)}px`;
      node.style.setProperty("--x", "0px");
      node.style.setProperty("--y", "0px");
      node.style.setProperty("--size", `${random(3, 7)}px`);
      node.style.setProperty("--duration", `${random(.6, 1.4)}s`);
      node.style.setProperty("--delay", `${random(0, .25)}s`);
      node.style.animation = `burstFade ${random(.7, 1.35)}s ease-out forwards`;
      layer.appendChild(node);
      window.setTimeout(() => node.remove(), 1500);
    }
  }

  const burstStyle = document.createElement("style");
  burstStyle.textContent = `
    @keyframes burstFade {
      0% { opacity: 0; transform: translate(0,0) scale(.2); }
      25% { opacity: 1; }
      100% { opacity: 0; transform: translate(${random(-35,35)}px,${random(-45,35)}px) scale(.1); }
    }
    .gold-bow.bow-vibrate { animation: bowVibrate .5s ease; }
    @keyframes bowVibrate {
      0%,100% { rotate: 0deg; }
      20% { rotate: -5deg; }
      45% { rotate: 4deg; }
      70% { rotate: -3deg; }
    }
    .gift-box.ribbon-loose .gold-bow { animation: bowLoose .7s ease-in-out; }
    @keyframes bowLoose {
      0%,100% { transform: translateX(-50%) rotate(0); }
      35% { transform: translateX(-50%) translateY(5px) rotate(-5deg); }
      70% { transform: translateX(-50%) translateY(2px) rotate(4deg); }
    }
  `;
  document.head.appendChild(burstStyle);

  /* ---------------------------------------------------------
     YOUTUBE: INICIO TRAS INTERACCIÓN, BUCLE Y CONTROLES
  --------------------------------------------------------- */
  function loadYouTubeAPI() {
    if (window.YT && window.YT.Player) {
      createYouTubePlayer();
      return;
    }
    if (document.querySelector('script[data-youtube-api]')) return;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.dataset.youtubeApi = "true";
    document.head.appendChild(script);
    window.onYouTubeIframeAPIReady = createYouTubePlayer;
  }

  function createYouTubePlayer() {
    if (player || !window.YT || !window.YT.Player) return;
    player = new YT.Player("youtube-player", {
      height: "1",
      width: "1",
      videoId: CONFIG.YOUTUBE_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        loop: 1,
        playlist: CONFIG.YOUTUBE_ID,
        playsinline: 1,
        rel: 0
      },
      events: {
        onReady: event => {
          playerReady = true;
          event.target.setVolume(currentVolume);
          if (isMuted) event.target.mute();
          if (musicStarted) event.target.playVideo();
        },
        onStateChange: event => {
          if (event.data === YT.PlayerState.ENDED) {
            event.target.seekTo(0);
            event.target.playVideo();
          }
          updateMusicButton();
        }
      }
    });
  }

  function startMusicAfterGesture() {
    musicStarted = true;
    loadYouTubeAPI();
    if (playerReady && player) player.playVideo();
    updateMusicButton();
  }

  function updateMusicButton() {
    const playing = playerReady && player && player.getPlayerState() === YT.PlayerState.PLAYING;
    musicToggle.innerHTML = playing ? "Ⅱ <span>Pause</span>" : "♫ <span>Play</span>";
    musicToggle.setAttribute("aria-label", playing ? "Pausar música" : "Reanudar música");
  }

  musicToggle.addEventListener("click", () => {
    if (!musicStarted) {
      musicStarted = true;
      loadYouTubeAPI();
      if (playerReady && player) player.playVideo();
      return;
    }
    if (!playerReady || !player) return;
    if (player.getPlayerState() === YT.PlayerState.PLAYING) player.pauseVideo();
    else player.playVideo();
    updateMusicButton();
  });

  muteToggle.addEventListener("click", () => {
    isMuted = !isMuted;
    if (playerReady && player) {
      if (isMuted) player.mute();
      else player.unMute();
    }
    muteToggle.textContent = isMuted ? "×" : "♪";
    muteToggle.setAttribute("aria-label", isMuted ? "Activar sonido" : "Silenciar música");
  });

  volumeSlider.addEventListener("input", () => {
    currentVolume = Number(volumeSlider.value);
    if (playerReady && player) player.setVolume(currentVolume);
  });

  /* ---------------------------------------------------------
     INICIALIZACIÓN
  --------------------------------------------------------- */
  function init() {
    createAtmosphere();
    buildTreeLights();
    createDoors();
    goldBow.classList.add("subtle-sway");
    volumeSlider.value = String(CONFIG.DEFAULT_VOLUME);
    // Precarga la API; la reproducción espera a una interacción del usuario.
    loadYouTubeAPI();
  }

  init();
})();
