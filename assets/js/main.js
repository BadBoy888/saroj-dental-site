/* Saroj Dental Clinic — landing page behaviour
   No dependencies. Motion is scroll-linked (never timed), and every effect
   degrades to a static layout without JS or with prefers-reduced-motion. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- year ---------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- header + hero progress ---------- */
  var head = document.getElementById("siteHead");
  var stage = document.querySelector(".stage");
  var stageP = 0;
  var stageTarget = 0;
  var stageRaf = null;

  function applyStage() {
    if (!stage) return;
    stage.style.setProperty("--p", stageP.toFixed(4));
  }

  function stageLoop() {
    stageP += (stageTarget - stageP) * 0.12;
    if (Math.abs(stageTarget - stageP) < 0.0006) stageP = stageTarget;
    applyStage();
    stageRaf = Math.abs(stageTarget - stageP) > 0.0004
      ? requestAnimationFrame(stageLoop)
      : null;
  }

  function measureStage() {
    if (!stage) return;
    var rect = stage.getBoundingClientRect();
    var total = stage.offsetHeight - window.innerHeight;
    stageTarget = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    if (!stageRaf) stageRaf = requestAnimationFrame(stageLoop);
  }

  function onScroll() {
    var y = window.scrollY;
    var overStage = false;

    if (stage) {
      overStage = y < stage.offsetHeight - window.innerHeight * 0.8;
      if (head) head.classList.toggle("is-dark", overStage);
    }
    if (head) head.classList.toggle("is-stuck", !overStage && y > 24);
    measureStage();
  }

  if (!reduceMotion) {
    // prime the value from the current scroll position on load
    if (stage) {
      var totalP = stage.offsetHeight - window.innerHeight;
      stageTarget = totalP > 0 ? Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / totalP)) : 0;
      stageP = stageTarget;
      applyStage();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  } else {
    if (head) {
      window.addEventListener(
        "scroll",
        function () {
          head.classList.toggle("is-stuck", window.scrollY > 24);
        },
        { passive: true }
      );
    }
  }

  /* ---------- pointer parallax on the hero ---------- */
  if (stage && finePointer && !reduceMotion) {
    stage.addEventListener("pointermove", function (e) {
      var mx = (e.clientX / window.innerWidth - 0.5) * 2;
      var my = (e.clientY / window.innerHeight - 0.5) * 2;
      stage.style.setProperty("--mx", mx.toFixed(3));
      stage.style.setProperty("--my", my.toFixed(3));
    });
    stage.addEventListener("pointerleave", function () {
      stage.style.setProperty("--mx", 0);
      stage.style.setProperty("--my", 0);
    });
  }

  /* ---------- magnetic CTA ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll("[data-magnet]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.16;
        var y = (e.clientY - (r.top + r.height / 2)) * 0.26;
        el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------- custom cursor ---------- */
  var cursor = document.getElementById("cursor");
  if (cursor && finePointer && !reduceMotion) {
    var cx = window.innerWidth / 2;
    var cy = window.innerHeight / 2;
    var tx = cx;
    var ty = cy;
    var cursorRaf = null;

    document.body.classList.add("has-cursor");

    function tickCursor() {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      cursorRaf = Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3
        ? requestAnimationFrame(tickCursor)
        : null;
    }

    document.addEventListener("pointermove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
      if (!cursorRaf) cursorRaf = requestAnimationFrame(tickCursor);
    });

    document.addEventListener("pointerover", function (e) {
      var hot = e.target.closest && e.target.closest("a, button, .svc-row, .rev-card, .trust-card");
      cursor.classList.toggle("is-hot", !!hot);
    });
  }

  /* ---------- mobile menu ---------- */
  var burger = document.getElementById("burger");
  var menu = document.getElementById("menu");
  var menuClose = document.getElementById("menuClose");

  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    document.body.style.overflow = "hidden";
    if (burger) burger.setAttribute("aria-expanded", "true");
    var first = menu.querySelector("a");
    if (first) first.focus();
  }

  function closeMenu() {
    if (!menu) return;
    menu.hidden = true;
    document.body.style.overflow = "";
    if (burger) {
      burger.setAttribute("aria-expanded", "false");
      burger.focus();
    }
  }

  if (burger) burger.addEventListener("click", openMenu);
  if (menuClose) menuClose.addEventListener("click", closeMenu);
  if (menu) {
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu && !menu.hidden) closeMenu();
  });

  /* ---------- reveal on scroll ---------- */
  var revealables = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealables.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---------- highlight today's hours ---------- */
  var hours = document.getElementById("hours");
  if (hours) {
    var today = new Date().getDay(); // 0 = Sunday
    var row = hours.querySelector('tr[data-day="' + today + '"]');
    if (row) row.classList.add("is-today");
  }

  /* ---------- draft / gap panel ---------- */
  var pill = document.getElementById("draftPill");
  var panel = document.getElementById("draftPanel");
  var draftClose = document.getElementById("draftClose");

  function setPanel(open) {
    if (!panel || !pill) return;
    panel.hidden = !open;
    pill.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var items = panel.querySelectorAll(".dp-list li");
      var count = document.getElementById("gapCount");
      if (count) count.textContent = String(items.length);
      var closeBtn = panel.querySelector("#draftClose");
      if (closeBtn) closeBtn.focus();
    }
  }

  if (pill) {
    pill.addEventListener("click", function () {
      setPanel(panel.hidden);
    });
  }
  if (draftClose) draftClose.addEventListener("click", function () { setPanel(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel && !panel.hidden) setPanel(false);
  });
})();
