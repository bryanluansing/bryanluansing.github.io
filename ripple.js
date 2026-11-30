// Tap or click anywhere: a ripple spreads out from that spot and the page
// changes to a random colour. The colour resets when the page is reloaded.

(() => {
  "use strict";

  // Edit these lists to change the colours. Light colours need dark text
  // and dark colours need light text, so keep each list to its own kind.
  const LIGHT = [
    "#cad7c5", // sage
    "#c6d4e1", // dusty blue
    "#e6c2ae", // clay
    "#f2e2a7", // butter
    "#d8cfe6", // lavender
    "#edd2d0", // blush
  ];
  const DARK = [
    "#16343a", // deep teal
    "#1d3326", // forest
    "#33213a", // plum
    "#18233a", // navy
    "#3b1e1a", // oxblood
    "#2b3020", // moss
  ];

  const FILL_MS = 800;   // how long the colour takes to spread
  const RING_MS = 1000;  // how long each ripple ring lasts

  const root = document.documentElement;
  const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
  themeMetas.forEach((m) => { m.dataset.original = m.content; });

  let current = null; // null = the starting white (or black in dark mode)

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

  function ripple(x, y) {
    const colour = pickColour();
    current = colour;

    if (reduceMotion.matches) {
      setColour(colour);
      return;
    }

    // Distance from the tap to the farthest corner of the screen.
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // The new colour, growing as a circle from the tap point.
    const fill = document.createElement("div");
    fill.className = "ripple-fill";
    fill.style.background = colour;
    document.body.append(fill);
    fill.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: FILL_MS, easing: "cubic-bezier(0.25, 0.7, 0.3, 1)" }
    ).finished.then(() => {
      setColour(colour);
      fill.remove();
    });

    // Two thin rings spreading out, like a drop hitting water.
    [0, 140].forEach((delay) => {
      const ring = document.createElement("div");
      ring.className = "ripple-ring";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      document.body.append(ring);
      const size = `${radius * 2.1}px`;
      ring.animate(
        { width: ["0px", size], height: ["0px", size], opacity: [0.45, 0] },
        { duration: RING_MS, delay, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)", fill: "backwards" }
      ).finished.then(() => ring.remove());
    });
  }

  document.addEventListener("pointerup", (e) => {
    if (!e.isPrimary || e.button !== 0) return;       // main finger or left click only
    if (String(window.getSelection())) return;        // don't fire while selecting text
    ripple(e.clientX, e.clientY);
  });

  // If the device switches between light and dark mode, go back to the start.
  darkMode.addEventListener("change", () => {
    current = null;
    setColour(null);
  });
})();
