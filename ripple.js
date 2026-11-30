// Tap or click anywhere: a ripple spreads out from that spot and the page
// changes to a random colour. The colour resets when the page is reloaded.
// Taps that come too quickly get a small, faint "plip" instead of a new colour.

(() => {
  "use strict";

  // Edit these lists to change the colours. Light colours need dark text
  // and dark colours need light text, so keep each list to its own kind.
  // "page" fills the screen; "line" is a darker version for the thin rings.
  const LIGHT = [
    { page: "#cad7c5", line: "#77956b" }, // sage
    { page: "#c6d4e1", line: "#678fb2" }, // dusty blue
    { page: "#e6c2ae", line: "#ae7351" }, // clay
    { page: "#f2e2a7", line: "#b39c3f" }, // butter
    { page: "#d8cfe6", line: "#9482af" }, // lavender
    { page: "#edd2d0", line: "#b8807d" }, // blush
  ];
  const DARK = [
    { page: "#16343a", line: "#000f14" }, // deep teal
    { page: "#1d3326", line: "#010f06" }, // forest
    { page: "#33213a", line: "#100416" }, // plum
    { page: "#18233a", line: "#020617" }, // navy
    { page: "#3b1e1a", line: "#160202" }, // oxblood
    { page: "#2b3020", line: "#090d03" }, // moss
  ];

  // Timing (in milliseconds). Bigger numbers = slower.
  const FILL_MS = 800;           // how long the colour takes to spread
  const RING_MS = 2200;          // how long each ripple ring lasts
  const RING_DELAYS = [0, 220];  // when each ring starts after the tap
  const RING_FADE_IN_MS = 100;   // how quickly each ring becomes visible
  const COOLDOWN_MS = 650;       // shortest gap between colour changes
  const PLIP_MS = 700;           // how long the "too soon" plip lasts

  // How strong the thin lines look at their clearest (0 = invisible, 1 = solid).
  const LINE_OPACITY = 0.7;

  // The colour starts as a smaller circle, then quickly catches up.
  // The rings appear right away, then drift calmly outward.
  const FILL_EASING = "cubic-bezier(0.35, 0.45, 0.3, 1)";
  const RING_EASING = "cubic-bezier(0.3, 0.15, 0.3, 1)";

  const root = document.documentElement;
  const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
  themeMetas.forEach((m) => { m.dataset.original = m.content; });

  let current = null; // null = the starting white (or black in dark mode)
  let ready = true;   // false during the cooldown

  // Pick a random colour that isn't the one already showing.
  function pickColour() {
    const choices = (darkMode.matches ? DARK : LIGHT).filter((c) => c !== current);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  // Apply a colour to the page and the phone's browser bar (null = reset).
  function setColour(colour) {
    if (colour) {
      root.style.setProperty("--bg", colour);
    } else {
      root.style.removeProperty("--bg");
    }
    themeMetas.forEach((m) => { m.content = colour || m.dataset.original; });
  }

  // Make a circle centred on the tap.
  function spawn(className, x, y) {
    const el = document.createElement("div");
    el.className = className;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.append(el);
    return el;
  }

  // A line colour with some see-through added (0 = invisible, 1 = solid).
  // The thin lines fade by changing their colour, not the "opacity" of the
  // whole circle, because fading the whole circle makes thin lines blurry.
  const fade = (hex, strength) =>
    hex + Math.round(strength * 255).toString(16).padStart(2, "0");

  // Grow the colour fill by scaling it, which phones can do smoothly
  // without redrawing the page. (Rings grow by size instead, so their
  // thin lines stay crisp.)
  const grow = (from, to) => [
    `translate(-50%, -50%) scale(${from})`,
    `translate(-50%, -50%) scale(${to})`,
  ];

  function ripple(x, y) {
    const colour = pickColour();
    current = colour;

    if (reduceMotion.matches) {
      setColour(colour.page);
      return;
    }

    // Distance from the tap to the farthest corner of the screen.
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // The new colour, growing as a circle from the tap point.
    const fill = spawn("ripple-fill", x, y);
    fill.style.width = `${radius * 2}px`;
    fill.style.height = `${radius * 2}px`;
    fill.style.background = colour.page;
    fill.animate(
      { transform: grow(0, 1) },
      { duration: FILL_MS, easing: FILL_EASING, fill: "forwards" }
    ).finished.then(() => {
      setColour(colour.page);
      fill.remove();
    });

    // Two faint rings drifting outward, like a drop landing on still water.
    // The size and the fade are separate animations, so a ring can show up
    // right after the tap and still grow at its own calm pace.
    RING_DELAYS.forEach((delay) => {
      const ring = spawn("ripple-ring", x, y);
      const clear = fade(colour.line, 0);
      const strong = fade(colour.line, LINE_OPACITY);
      const size = ["0px", `${radius * 2.1}px`];
      ring.animate(
        { width: size, height: size },
        { duration: RING_MS, delay, easing: RING_EASING, fill: "both" }
      );
      ring.animate(
        [
          { borderColor: clear },
          { borderColor: strong, offset: RING_FADE_IN_MS / RING_MS, easing: "ease-out" },
          { borderColor: clear },
        ],
        { duration: RING_MS, delay, fill: "both" }
      ).finished.then(() => ring.remove());
    });
  }

  // Too soon for a new colour: a small, faint ring that fades right away,
  // so the tap still feels noticed.
  function plip(x, y) {
    if (reduceMotion.matches || !current) return;
    const el = spawn("ripple-plip", x, y);
    const clear = fade(current.line, 0);
    const strong = fade(current.line, LINE_OPACITY);
    el.animate(
      [
        { width: "14px", height: "14px", borderColor: clear },
        { borderColor: strong, offset: 0.2 },
        { width: "40px", height: "40px", borderColor: clear },
      ],
      { duration: PLIP_MS, easing: "ease-out", fill: "both" }
    ).finished.then(() => el.remove());
  }

  document.addEventListener("pointerup", (e) => {
    if (!e.isPrimary || e.button !== 0) return;  // main finger or left click only
    if (String(window.getSelection())) return;   // don't fire while selecting text

    if (!ready) {
      plip(e.clientX, e.clientY);
      return;
    }
    ready = false;
    setTimeout(() => { ready = true; }, COOLDOWN_MS);
    ripple(e.clientX, e.clientY);
  });

  // Stop double- and triple-clicks from highlighting text.
  // Dragging to select text still works.
  document.addEventListener("mousedown", (e) => {
    if (e.detail > 1) e.preventDefault();
  });

  // If the device switches between light and dark mode, go back to the start.
  darkMode.addEventListener("change", () => {
    current = null;
    setColour(null);
  });
})();
