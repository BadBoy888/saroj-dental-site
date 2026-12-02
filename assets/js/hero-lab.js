/* Hero studies — shared behaviour.
   D ("Curve") draws an interactive orthodontic arch: a wire threaded through
   brackets, flexed by the pointer. Static under prefers-reduced-motion. */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header shadow ---------- */
  var head = document.getElementById("siteHead");
  if (head) {
    var onScroll = function () {
      head.classList.toggle("is-stuck", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- D: interactive archwire ---------- */
  var canvas = document.getElementById("hdCanvas");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var W = 0;
  var H = 0;
  var pts = [];
  var raf = null;
  var t = 0;
  var px = -9999;
  var py = -9999;
  var COUNT = 27;
  var palette = {};

  function readPalette() {
    var cs = getComputedStyle(canvas.parentElement);
    var get = function (name, fallback) {
      var v = cs.getPropertyValue(name).trim();
      return v || fallback;
    };
    palette.wire = get("--wire", "rgba(14, 91, 83, 0.58)");
    palette.fill = get("--br-fill", "rgba(247, 243, 236, 1)");
    palette.stroke = get("--br-stroke", "rgba(14, 91, 83, 0.65)");
    palette.slot = get("--slot", "rgba(14, 91, 83, 0.3)");
    palette.hot = get("--hot", "rgba(194, 154, 94, 0.92)");
    palette.hotStroke = get("--hot-stroke", "rgba(140, 104, 48, 0.95)");
  }

  function build() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    readPalette();

    // a quadratic dental arch: high at both molars, lowest at the midline.
    // On narrow screens the arch drops lower so it never crosses the copy.
    var small = W < 700;
    var x0 = W * (small ? 0.05 : 0.02);
    var x2 = W * (small ? 0.95 : 0.98);
    var yEnd = H * (small ? 0.58 : 0.36);
    var ctrl = { x: W * 0.5, y: H * (small ? 0.98 : 1.26) };

    pts = [];
    for (var i = 0; i < COUNT; i++) {
      var u = i / (COUNT - 1);
      var v = 0.05 + u * 0.9;
      var a = (1 - v) * (1 - v);
      var b = 2 * (1 - v) * v;
      var c = v * v;
      pts.push({
        bx: a * x0 + b * ctrl.x + c * x2,
        by: a * yEnd + b * ctrl.y + c * yEnd,
        x: 0,
        y: 0,
        pull: 0
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var i;

    for (i = 0; i < pts.length; i++) {
      var p = pts[i];
      var dx = p.bx - px;
      var dy = p.by - py;
      var d = Math.sqrt(dx * dx + dy * dy);
      var pull = d < 200 ? 1 - d / 200 : 0;
      var wave = Math.sin(p.bx * 0.006 + t) * (3 + pull * 9);

      var ox = 0;
      var oy = 0;
      if (pull > 0 && d > 0.5) {
        ox = (dx / d) * pull * 30;
        oy = (dy / d) * pull * 30;
      }
      p.x = p.bx + ox;
      p.y = p.by + oy + wave;
      p.pull = pull;
    }

    // wire through the brackets
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i].x + pts[i + 1].x) / 2;
      var my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.strokeStyle = palette.wire;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // brackets
    for (i = 0; i < pts.length; i++) {
      var q = pts[i];
      var prev = pts[Math.max(0, i - 1)];
      var next = pts[Math.min(pts.length - 1, i + 1)];
      var ang = Math.atan2(next.y - prev.y, next.x - prev.x);
      var hot = q.pull > 0.12;

      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(ang);

      var bw = W < 700 ? 10 : 12;
      var bh = W < 700 ? 6.6 : 8;

      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 1.6);
      else ctx.rect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = hot ? palette.hot : palette.fill;
      ctx.fill();
      ctx.strokeStyle = hot ? palette.hotStroke : palette.stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // the slot the wire sits in
      ctx.beginPath();
      ctx.moveTo(-bw / 2 + 2.6, 0);
      ctx.lineTo(bw / 2 - 2.6, 0);
      ctx.strokeStyle = palette.slot;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.restore();
    }

    t += 0.014;

    if (!reduceMotion) raf = requestAnimationFrame(draw);
  }

  build();
  draw();

  if (!reduceMotion) {
    window.addEventListener(
      "pointermove",
      function (e) {
        var r = canvas.getBoundingClientRect();
        px = e.clientX - r.left;
        py = e.clientY - r.top;
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", function () {
      px = -9999;
      py = -9999;
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        build();
      }, 140);
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = null;
      } else if (!raf) {
        raf = requestAnimationFrame(draw);
      }
    });
  }
})();
