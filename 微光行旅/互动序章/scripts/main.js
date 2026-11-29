/* 《雾中引光》固定横版游戏窗口
   1) 整窗等比缩放 2) 场景切换 3) 打字机对话 4) 灯箱 5) 微光 6) 全屏与过渡 */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const game = document.getElementById("game");
  const scenes = Array.from(document.querySelectorAll(".scene"));
  const hudChapter = document.getElementById("hudChapter");
  const hudProgress = document.getElementById("hudProgress");
  const stageBg = document.getElementById("stageBg");
  const stageWisp = document.getElementById("stageWisp");
  const dialogueName = document.getElementById("dialogueName");
  const dialogueChapter = document.getElementById("dialogueChapter");
  const dialogueText = document.getElementById("dialogueText");
  const nextBtn = document.getElementById("nextBtn");
  const nextLabel = document.getElementById("nextLabel");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const lightbox = document.getElementById("lightbox");
  const lightboxVideo = document.getElementById("lightboxVideo");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const flash = document.getElementById("flash");
  const coverEnter = document.getElementById("coverEnter");
  const menuOverlay = document.getElementById("menuOverlay");
  const menuClose = document.getElementById("menuClose");
  const menuTitle = document.getElementById("menuTitle");
  const chaptersView = document.getElementById("chaptersView");
  const galleryView = document.getElementById("galleryView");

  /* 每幕数据：说话者、章节、解说、按钮文案、舞台背景画片 */
  const DATA = [
    { name: "微光行途", chapter: "封面", text: "执念成雾，记忆成星。启程，走进七幕被迷雾掩埋的记忆。", next: "启程", bg: "assets/cover.jpg" },
    { name: "旁白", chapter: "第一幕 · 执念生雾", text: "当人被遗憾与误解困住，心底的执念，便会化作茫茫大雾，包裹住内心的世界。", next: "继续", bg: "assets/styled-01.png" },
    { name: "旁白", chapter: "第二幕 · 记忆碎裂", text: "大雾会撕碎完整的记忆，过往被撕裂，化为一张张轻盈的记忆鳞页，散落在迷雾之中。", next: "继续", bg: "assets/styled-02.png" },
    { name: "旁白", chapter: "第三幕 · 困于自我", text: "被迷雾吞噬的生灵，困在自己编织的偏见里，成为守忆者。它们独自停留在痛苦的回忆中，无法与自己和解。", next: "继续", bg: "assets/styled-03.png" },
    { name: "引光者", chapter: "第四幕 · 引光者", text: "而你，是引光者。掌心握着一缕微光，拥有踏入这片精神迷雾的力量。", next: "继续", bg: "assets/styled-04.png" },
    { name: "引光者", chapter: "第五幕 · 雾中寻忆", text: "走进这片迷雾，在真假交错的光斑之间，寻找藏匿的记忆鳞页。", next: "继续", bg: "assets/styled-05.png" },
    { name: "旁白", chapter: "第六幕 · 拼凑真相", text: "收集散落的鳞页，理清时间线。只有排对记忆的顺序，才能看见被执念掩盖的真相。", next: "继续", bg: "assets/styled-06.png" },
    { name: "旁白", chapter: "第七幕 · 和解新生", text: "当真相显现，迷雾散去。守忆者终将读懂过往，与自己和解，获得新生。", next: "继续", bg: "assets/styled-07.png" },
    { name: "你，就是引光者", chapter: "尾声", text: "烛，提起你的灯。雾林深处，一扇沉睡的石门正等着这点微光。", next: "踏入雾林", bg: "assets/styled-07.png" }
  ];

  let index = 0;
  let typing = null;
  let typedFull = "";
  let lastFocused = null;

  /* ---------- 1. 整窗等比缩放：逻辑尺寸锁定，仅整体缩放适配视口 ---------- */
  function fitGame() {
    const pad = 32;
    const scale = Math.min(
      1,
      (window.innerWidth - pad * 2) / 1280,
      (window.innerHeight - pad * 2) / 720
    );
    game.style.setProperty("--game-scale", Math.max(0.3, scale).toFixed(4));
  }
  window.addEventListener("resize", fitGame);
  fitGame();

  /* ---------- 进度点 ---------- */
  DATA.forEach(function (_, i) {
    const dot = document.createElement("button");
    dot.className = "hud__dot";
    dot.type = "button";
    dot.setAttribute("aria-label", "跳到 " + (i === 0 ? "封面" : i === DATA.length - 1 ? "尾声" : "第 " + i + " 幕"));
    dot.addEventListener("click", function () { goTo(i); });
    hudProgress.appendChild(dot);
  });

  /* ---------- 1b. 封面入口面板：幕次 / 影像 ---------- */
  const CHAPTER_NAMES = ["封面", "执念生雾", "记忆碎裂", "困于自我", "引光者", "雾中寻忆", "拼凑真相", "和解新生", "尾声"];
  const THUMBS = [
    "assets/cover.jpg",
    "assets/styled-01.png", "assets/styled-02.png", "assets/styled-03.png",
    "assets/styled-04.png", "assets/styled-05.png", "assets/styled-06.png",
    "assets/styled-07.png", "assets/styled-07.png"
  ];
  const GALLERY_TITLES = ["执念生雾", "记忆碎裂", "困于自我", "引光者", "雾中寻忆", "拼凑真相", "和解新生"];

  CHAPTER_NAMES.forEach(function (name, i) {
    const card = document.createElement("button");
    card.className = "menu-card";
    card.type = "button";
    const no = i === 0 ? "00" : i === CHAPTER_NAMES.length - 1 ? "08" : String(i).padStart(2, "0");
    card.innerHTML =
      '<img src="' + THUMBS[i] + '" alt="">' +
      '<span class="menu-card__label">' +
        '<span class="menu-card__no">' + no + '</span>' +
        '<span class="menu-card__name">' + name + '</span>' +
        '<span class="menu-card__play">进入 ▸</span>' +
      '</span>';
    card.setAttribute("aria-label", "跳到 " + name);
    card.addEventListener("click", function () { closeMenu(); goTo(i); });
    chaptersView.appendChild(card);
  });

  GALLERY_TITLES.forEach(function (title, i) {
    const card = document.createElement("button");
    card.className = "menu-card";
    card.type = "button";
    card.innerHTML =
      '<img src="assets/styled-0' + (i + 1) + '.png" alt="">' +
      '<span class="menu-card__label">' +
        '<span class="menu-card__no">0' + (i + 1) + '</span>' +
        '<span class="menu-card__name">' + title + '</span>' +
        '<span class="menu-card__play">播放 ▷</span>' +
      '</span>';
    card.setAttribute("aria-label", "播放影像 " + title);
    card.addEventListener("click", function () {
      closeMenu();
      openLightbox("assets/s" + (i + 1) + ".mp4", title);
    });
    galleryView.appendChild(card);
  });

  function switchMenuTab(tab) {
    const chapters = tab === "chapters";
    chaptersView.classList.toggle("is-active", chapters);
    galleryView.classList.toggle("is-active", !chapters);
    menuTitle.textContent = chapters ? "幕次选择" : "影像回廊";
    document.querySelectorAll(".menu-tab").forEach(function (btn) {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function openMenu(tab) {
    lastFocused = document.activeElement;
    menuOverlay.classList.add("is-open");
    menuOverlay.setAttribute("aria-hidden", "false");
    switchMenuTab(tab || "chapters");
    menuClose.focus();
  }
  function closeMenu() {
    if (!menuOverlay.classList.contains("is-open")) return;
    menuOverlay.classList.remove("is-open");
    menuOverlay.setAttribute("aria-hidden", "true");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  coverEnter.addEventListener("click", function () { goTo(1); });
  menuClose.addEventListener("click", closeMenu);
  menuOverlay.addEventListener("click", function (event) {
    if (event.target === menuOverlay) closeMenu();
  });
  document.querySelectorAll(".menu-tab").forEach(function (btn) {
    btn.addEventListener("click", function () { switchMenuTab(btn.dataset.tab); });
  });

  /* ---------- 2. 打字机对话 ---------- */
  function typeText(text) {
    if (typing) { window.clearInterval(typing); typing = null; }
    typedFull = text;
    if (reduceMotion) {
      dialogueText.textContent = text;
      dialogueText.classList.remove("is-typing");
      return;
    }
    let i = 0;
    dialogueText.textContent = "";
    dialogueText.classList.add("is-typing");
    typing = window.setInterval(function () {
      i += 1;
      dialogueText.textContent = text.slice(0, i);
      if (i >= text.length) {
        window.clearInterval(typing);
        typing = null;
        dialogueText.classList.remove("is-typing");
      }
    }, 34);
  }

  function finishTyping() {
    if (typing) {
      window.clearInterval(typing);
      typing = null;
      dialogueText.textContent = typedFull;
      dialogueText.classList.remove("is-typing");
      return true;
    }
    return false;
  }

  /* ---------- 3. 场景切换 ---------- */
  function goTo(next) {
    if (next < 0 || next >= scenes.length) return;
    if (lightbox.classList.contains("is-open")) closeLightbox();
    if (menuOverlay.classList.contains("is-open")) closeMenu();
    game.classList.toggle("is-cover", next === 0);

    const direction = next > index ? "forward" : "back";
    scenes[index].classList.remove("is-active");
    scenes[index].classList.add("is-past");
    scenes[next].classList.remove("is-past");
    scenes[next].classList.add("is-active");
    index = next;

    const d = DATA[index];
    hudChapter.textContent = d.chapter;
    dialogueName.textContent = d.name;
    dialogueChapter.textContent = d.chapter;
    nextLabel.textContent = d.next;
    stageBg.style.backgroundImage = "url('" + d.bg + "')";
    typeText(d.text);

    Array.from(hudProgress.children).forEach(function (dot, i) {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });

    manageVideos();
  }

  /* ---------- 4. 视频：仅当前页画片位播放，其余暂停 ---------- */
  function manageVideos() {
    document.querySelectorAll(".scene video").forEach(function (video) {
      const active = video.closest(".scene").classList.contains("is-active");
      if (active && !reduceMotion) {
        const attempt = video.play();
        if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
      } else {
        video.pause();
      }
    });
  }

  /* ---------- 5. 继续按钮：先补全打字，再翻页 ---------- */
  function advance() {
    if (typing) { finishTyping(); return; }
    if (index === DATA.length - 1) {
      enterGame();
      return;
    }
    goTo(index + 1);
  }
  nextBtn.addEventListener("click", advance);

  document.addEventListener("keydown", function (event) {
    if (menuOverlay.classList.contains("is-open")) {
      if (event.key === "Escape") { event.preventDefault(); closeMenu(); }
      return;
    }
    if (lightbox.classList.contains("is-open")) {
      if (event.key === "Escape") closeLightbox();
      return;
    }
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "VIDEO") return;
    switch (event.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        event.preventDefault();
        advance();
        break;
      case "ArrowLeft":
      case "PageUp":
        event.preventDefault();
        goTo(index - 1);
        break;
      case "Home": event.preventDefault(); goTo(0); break;
      case "End": event.preventDefault(); goTo(DATA.length - 1); break;
      default: break;
    }
  });

  /* ---------- 6. 灯箱 ---------- */
  function openLightbox(src, title) {
    lastFocused = document.activeElement;
    lightboxVideo.src = src;
    lightboxCaption.textContent = title;
    lightbox.classList.add("is-open");
    lightboxClose.focus();
    const attempt = lightboxVideo.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(function () {});
  }
  function closeLightbox() {
    if (!lightbox.classList.contains("is-open")) return;
    lightboxVideo.pause();
    lightboxVideo.removeAttribute("src");
    lightboxVideo.load();
    lightbox.classList.remove("is-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }
  document.querySelectorAll("[data-video]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      openLightbox(trigger.dataset.video, trigger.dataset.title || "序章影像");
    });
  });
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (event) {
    if (event.target === lightbox) closeLightbox();
  });

  /* ---------- 7. 微光跟随（限游戏窗口内） ---------- */
  if (finePointer && !reduceMotion) {
    let tx = -1000;
    let ty = -1000;
    let x = tx;
    let y = ty;
    window.addEventListener("pointermove", function (event) {
      tx = event.clientX;
      ty = event.clientY;
    }, { passive: true });
    function follow() {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      const rect = game.getBoundingClientRect();
      const scale = parseFloat(game.style.getPropertyValue("--game-scale")) || 1;
      const gx = (x - rect.left) / scale;
      const gy = (y - rect.top) / scale;
      stageWisp.style.left = gx + "px";
      stageWisp.style.top = gy + "px";
      stageWisp.classList.toggle("is-lit", gx >= 0 && gx <= 1280 && gy >= 0 && gy <= 720);
      window.requestAnimationFrame(follow);
    }
    follow();
  }

  /* ---------- 8. 全屏 ---------- */
  fullscreenBtn.addEventListener("click", function () {
    if (!document.fullscreenElement) {
      if (game.requestFullscreen) game.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });
  document.addEventListener("fullscreenchange", fitGame);

  /* ---------- 9. 进入游戏过渡 ---------- */
  function enterGame() {
    if (nextBtn.disabled) return;
    nextBtn.disabled = true;
    document.body.classList.add("entering-forest");
    window.setTimeout(function () {
      if (window.parent !== window) window.parent.postMessage("weiguang:prologue-complete", "*");
      else window.location.href = "../../index.html?from=prologue";
    }, reduceMotion ? 0 : 700);
  }

  /* ---------- 初始化 ---------- */
  goTo(new URLSearchParams(location.search).get("start") === "1" ? 1 : 0);
})();
