const artWidth = 960;
const artHeight = 320;

// Coordinates are fractions of the original artwork, shared by the image and the overlay.
const lanes = [
  [[-0.04, 0.982], [1.04, 0.982]],
  [[0.72, 0.936], [0.54, 0.936]],
].map(makeTrack);
const sidewalks = [
  [[-0.03, 0.892], [0.42, 0.893], [0.82, 0.890], [1.03, 0.891]],
  [[0.94, 0.876], [0.70, 0.878], [0.51, 0.878], [0.07, 0.879]],
  [[0.163, 0.907], [0.152, 0.954], [0.141, 0.996]],
].map(makeTrack);
const windows = [
  [0.047, 0.271, 0.005, 0.025],
  [0.061, 0.346, 0.006, 0.021],
  [0.169, 0.538, 0.011, 0.026],
  [0.218, 0.425, 0.006, 0.019],
  [0.237, 0.349, 0.006, 0.019],
  [0.269, 0.458, 0.006, 0.019],
  [0.339, 0.325, 0.006, 0.022],
  [0.360, 0.409, 0.007, 0.022],
  [0.405, 0.262, 0.009, 0.035],
  [0.432, 0.371, 0.010, 0.031],
  [0.460, 0.487, 0.010, 0.033],
  [0.420, 0.601, 0.010, 0.033],
  [0.486, 0.600, 0.010, 0.031],
  [0.538, 0.469, 0.007, 0.027],
  [0.545, 0.642, 0.009, 0.029],
  [0.569, 0.696, 0.009, 0.030],
  [0.724, 0.260, 0.006, 0.023],
  [0.789, 0.412, 0.009, 0.024],
  [0.836, 0.521, 0.009, 0.024],
  [0.863, 0.632, 0.009, 0.023],
  [0.904, 0.410, 0.005, 0.020],
  [0.952, 0.467, 0.006, 0.021],
];

// Each actor's start and pace are fractions of a route. Colors and offsets stay fixed on reload.
const cars = [
  { lane: 0, start: 0.14, pace: 0.045, paint: "#d1c7b1", size: 1.76 },
  { lane: 0, start: 0.62, pace: 0.045, paint: "#d8a83e", size: 1.65, roofLamp: true },
  { lane: 1, start: 0.36, pace: 0.16, paint: "#a45843", size: 1.57 },
];
const people = [
  { walk: 0, start: 0.16, pace: 0.013, coat: "#97634c", size: 1.72 },
  { walk: 0, start: 0.46, pace: 0.014, coat: "#355b66", size: 1.83 },
  { walk: 0, start: 0.82, pace: 0.014, coat: "#65745d", size: 1.67 },
  { walk: 1, start: 0.44, pace: 0.013, coat: "#a87656", size: 1.66 },
  { walk: 1, start: 0.74, pace: 0.013, coat: "#526872", size: 1.63 },
  { walk: 2, start: 0.27, pace: 0.105, coat: "#80624e", size: 1.90 },
];

const lightLevel = { morning: 0.26, noon: 0.13, afternoon: 0.67, evening: 1 };
const modeAttribute = "data-theme-mode";

function makeTrack(points) {
  let distance = 0;
  const segments = points.slice(1).map(([endX, endY], index) => {
    const [startX, startY] = points[index];
    const x = startX * artWidth;
    const y = startY * artHeight;
    const dx = endX * artWidth - x;
    const dy = endY * artHeight - y;
    const length = Math.hypot(dx, dy);
    const from = distance;
    distance += length;
    return { x, y, dx, dy, length, from, to: distance, angle: Math.atan2(dy, dx) };
  });
  return { distance, segments };
}

function locate(track, actor, seconds) {
  const progress = (actor.start + seconds * actor.pace) % 1;
  const distance = progress * track.distance;
  const segment = track.segments.find(({ to }) => distance < to) || track.segments.at(-1);
  const along = (distance - segment.from) / segment.length;
  const fade = Math.min(1, progress * 38, (1 - progress) * 38);
  return {
    x: segment.x + along * segment.dx,
    y: segment.y + along * segment.dy,
    angle: segment.angle,
    fade,
  };
}

function drawCar(context, car, seconds, night) {
  const { x, y, angle, fade } = locate(lanes[car.lane], car, seconds);
  const facing = Math.cos(angle) >= 0 ? 1 : -1;
  context.save();
  context.translate(x, y);
  context.rotate(facing > 0 ? angle : angle - Math.PI);
  context.scale(car.size * facing, car.size);
  context.globalAlpha = fade * 0.24;
  context.fillStyle = "#192a2d";
  context.beginPath();
  context.ellipse(0, 1.2, 11, 1.35, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = fade;
  context.fillStyle = "#272f33";
  context.beginPath();
  for (const center of [-5.9, 6.1]) {
    context.moveTo(center + 1.8, 0);
    context.arc(center, 0, 1.8, 0, Math.PI * 2);
  }
  context.fill();
  context.fillStyle = car.paint;
  context.beginPath();
  context.moveTo(-9.3, 0.2);
  context.quadraticCurveTo(-10.1, -3.3, -7, -3.7);
  context.lineTo(-4.2, -4.6);
  context.quadraticCurveTo(-2.6, -6.2, 1.15, -6.15);
  context.quadraticCurveTo(3.4, -6.1, 5.7, -3.9);
  context.quadraticCurveTo(10, -3.7, 9.7, 0.2);
  context.closePath();
  context.fill();
  context.fillStyle = "#41575a";
  context.beginPath();
  context.moveTo(-4.3, -3.9);
  context.quadraticCurveTo(-2.3, -5.85, 1.1, -5.65);
  context.quadraticCurveTo(2.5, -5.5, 4.65, -3.85);
  context.closePath();
  context.fill();
  if (car.roofLamp) {
    context.fillStyle = "#f6ead0";
    context.fillRect(-1.5, -7.45, 3, 1.5);
  }
  context.globalAlpha = fade * (0.42 + 0.56 * night);
  context.fillStyle = "#ffefc1";
  context.fillRect(7.7, -2.8, 1.7, 0.9);
  context.fillStyle = "#ff8f68";
  context.fillRect(-9.4, -2.7, 1.1, 0.9);
  context.restore();
}

function drawPerson(context, person, seconds) {
  const { x, y, angle, fade } = locate(sidewalks[person.walk], person, seconds);
  const stride = Math.sin(seconds * 10 + person.start * 26) * 1.4;
  context.save();
  context.translate(x, y);
  context.scale(person.size, person.size);
  context.globalAlpha = fade;
  context.fillStyle = "rgba(35, 47, 51, 0.29)";
  context.fillRect(-2.2, -0.55, 4.4, 1.9);
  context.strokeStyle = "#303d40";
  context.lineWidth = 0.78;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-0.63, -2.8);
  context.lineTo(-0.63 + stride * Math.cos(angle), 0);
  context.moveTo(0.63, -2.8);
  context.lineTo(0.63 - stride * Math.cos(angle), 0);
  context.stroke();
  context.fillStyle = person.coat;
  context.fillRect(-1.34, -6.15, 2.68, 3.7);
  context.fillStyle = "#d8ae87";
  context.beginPath();
  context.arc(0, -7.25, 1.12, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawWindows(context, seconds, night) {
  windows.forEach(([x, y, width, height], index) => {
    const pulse = 0.69 + Math.sin(seconds * (0.29 + index % 4 * 0.071) + index * 2.3) * 0.29;
    const left = (x - width / 2) * artWidth;
    const top = (y - height / 2) * artHeight;
    const glowWidth = width * artWidth;
    const glowHeight = height * artHeight;
    context.fillStyle = "#eeb95f";
    context.globalAlpha = pulse * night * 0.19;
    context.fillRect(left - 1.1, top - 1.1, glowWidth + 2.2, glowHeight + 2.2);
    context.fillStyle = "#ffdca4";
    context.globalAlpha = pulse * night * 0.62;
    context.fillRect(left, top, glowWidth, glowHeight);
  });
  context.globalAlpha = 1;
}

function mountCity(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let inView = false;
  let frameId = 0;
  let lastFrame = 0;
  let seconds = 0;
  let night = lightLevel[root.getAttribute(modeAttribute)] ?? lightLevel.afternoon;

  function paint() {
    if (!width || !height) return;
    context.clearRect(0, 0, artWidth, artHeight);
    drawWindows(context, seconds, night);
    for (const person of people) if (person.walk === 1) drawPerson(context, person, seconds);
    for (const car of cars) drawCar(context, car, seconds, night);
    for (const person of people) if (person.walk !== 1) drawPerson(context, person, seconds);
  }

  function shouldAnimate() {
    return inView && !document.hidden && !reduced.matches && !window.siteMotion?.paused && width > 0 && height > 0;
  }

  function tick(now) {
    frameId = 0;
    if (!shouldAnimate()) return;
    if (!lastFrame) lastFrame = now;
    const delta = now - lastFrame;
    if (delta >= 30) {
      seconds += Math.min(delta, 75) / 1000;
      lastFrame = now;
      paint();
    }
    frameId = requestAnimationFrame(tick);
  }

  function updateMotion() {
    if (shouldAnimate()) {
      if (!frameId) frameId = requestAnimationFrame(tick);
    } else {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
    }
  }

  function fit() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width && height) {
      const scale = Math.min(window.devicePixelRatio || 1, 1.75);
      const bitmapWidth = Math.max(1, Math.round(width * scale));
      const bitmapHeight = Math.max(1, Math.round(height * scale));
      if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
      if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;
      context.setTransform(bitmapWidth / artWidth, 0, 0, bitmapHeight / artHeight, 0, 0);
      paint();
    }
    updateMotion();
  }

  fit();
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(canvas);
  window.addEventListener("resize", fit);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateMotion();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", updateMotion);
  reduced.addEventListener("change", updateMotion);
  window.addEventListener("siteMotionChange", updateMotion);
  new MutationObserver(() => {
    night = lightLevel[root.getAttribute(modeAttribute)] ?? lightLevel.afternoon;
    paint();
  }).observe(root, { attributes: true, attributeFilter: [modeAttribute] });
}

for (const canvas of document.querySelectorAll("[data-city-scene] canvas[data-city-canvas]")) mountCity(canvas);
