// Routes use the uncropped artwork as their coordinate system. Walker heights are fractions
// of the artwork height, and the smaller value belongs to the far end of each route.
const scenes = {
  landscape: {
    rocket: { nozzle: [0.893, 0.164], scale: 0.087, angle: -0.02 },
    flights: [
      { from: [0.46, 0.29], to: [0.86, 0.21], arc: -0.025, start: 0.39, speed: 0.052, size: 0.063, kind: "shuttle" },
      { from: [0.98, 0.29], to: [0.47, 0.398], arc: -0.043, start: 0.28, speed: 0.045, size: 0.036, kind: "drone" },
      { from: [0.51, 0.401], to: [0.87, 0.367], arc: -0.043, start: 0.68, speed: 0.042, size: 0.030, kind: "drone" },
    ],
    walkways: [
      { from: [0.375, 0.859], to: [0.477, 0.812], size: [0.075, 0.057], pace: 0.113, phase: 0.22, coat: 0 },
      { from: [0.65, 0.827], to: [0.746, 0.794], size: [0.063, 0.052], pace: 0.123, phase: 1.42, coat: 1 },
      { from: [0.95, 0.854], to: [0.85, 0.811], size: [0.071, 0.056], pace: 0.10, phase: 0.56, coat: 2 },
      { from: [0.535, 0.855], to: [0.636, 0.85], size: [0.054, 0.052], pace: 0.14, phase: 0.44, robot: true },
    ],
  },
  portrait: {
    rocket: { nozzle: [0.855, 0.129], scale: 0.133, angle: 0.035 },
    flights: [
      { from: [0.35, 0.195], to: [0.81, 0.11], arc: -0.024, start: 0.31, speed: 0.063, size: 0.090, kind: "shuttle" },
      { from: [0.98, 0.235], to: [0.34, 0.284], arc: -0.027, start: 0.42, speed: 0.054, size: 0.056, kind: "drone" },
      { from: [0.36, 0.355], to: [0.94, 0.289], arc: -0.031, start: 0.62, speed: 0.041, size: 0.043, kind: "shuttle" },
    ],
    walkways: [
      { from: [0.402, 0.664], to: [0.49, 0.651], size: [0.030, 0.023], pace: 0.23, phase: 0.32, coat: 0 },
      { from: [0.575, 0.664], to: [0.502, 0.652], size: [0.029, 0.024], pace: 0.21, phase: 0.55, coat: 1 },
      { from: [0.855, 0.883], to: [0.697, 0.86], size: [0.066, 0.061], pace: 0.19, phase: 0.58, coat: 2 },
      { from: [0.24, 0.89], to: [0.57, 0.872], size: [0.061, 0.054], pace: 0.137, phase: 0.42, robot: true },
    ],
  },
};

const sparks = Array.from({ length: 22 }, (_, index) => ({
  age: (index * 0.61803) % 1,
  spread: Math.sin(index * 2.39996),
  pace: 0.8 + (index % 5) * 0.21,
  radius: 0.36 + (index % 4) * 0.22,
}));

function glow(context, x, y, radius, color, intensity) {
  const light = context.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgb(${color} / ${intensity})`);
  light.addColorStop(0.45, `rgb(${color} / ${intensity * 0.34})`);
  light.addColorStop(1, `rgb(${color} / 0)`);
  context.fillStyle = light;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawExhaust(context, rocket, width, height, time) {
  const [x, y] = rocket.nozzle;
  const scale = Math.min(width, height) * rocket.scale / 60;
  const pulse = Math.sin(time * 21) * 0.05 + Math.sin(time * 37) * 0.03;

  context.save();
  context.translate(x * width, y * height);
  context.rotate(rocket.angle ?? 0);
  context.scale(scale, scale);
  context.globalCompositeOperation = "lighter";
  glow(context, 0, 7, 16, "255 135 50", 0.5 + pulse);
  glow(context, 0, 21, 24, "250 100 27", 0.2 + pulse * 0.5);

  const flame = context.createLinearGradient(0, 0, 0, 64);
  flame.addColorStop(0, "rgba(255, 225, 168, .94)");
  flame.addColorStop(0.15, "rgba(255, 164, 57, .92)");
  flame.addColorStop(0.42, "rgba(250, 103, 33, .42)");
  flame.addColorStop(1, "rgba(212, 69, 12, 0)");
  context.fillStyle = flame;
  context.beginPath();
  context.moveTo(-3.8, 0);
  context.bezierCurveTo(-4, 12, -7.5 - pulse * 13, 29, -4, 43);
  context.quadraticCurveTo(-1, 56, 4 + pulse * 24, 64);
  context.bezierCurveTo(0, 47, 9 + pulse * 13, 23, 3.8, 0);
  context.closePath();
  context.fill();

  const core = context.createLinearGradient(0, 0, 0, 29);
  core.addColorStop(0, "rgba(255, 250, 223, .94)");
  core.addColorStop(0.3, "rgba(255, 212, 103, .6)");
  core.addColorStop(1, "rgba(255, 143, 38, 0)");
  context.fillStyle = core;
  context.beginPath();
  context.moveTo(-2, 0);
  context.quadraticCurveTo(-3.6, 20, 0.9 + pulse * 10, 31);
  context.quadraticCurveTo(4.1, 18, 2, 0);
  context.closePath();
  context.fill();

  for (const spark of sparks) {
    const life = (spark.age + spark.pace * time) % 1;
    const drift = spark.spread * (2 + life * 10) + life * life * 5;
    context.fillStyle = `rgb(255 162 67 / ${0.69 * (1 - life) ** 2})`;
    context.beginPath();
    context.ellipse(drift, 3 + life * 66, spark.radius, spark.radius * (1.25 + life * 1.1), -0.1, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawAircraft(context, flight, width, height, time) {
  const { from, to, arc, start, speed, size, kind } = flight;
  const progress = (start + speed * time) % 1;
  const direction = Math.sign(to[0] - from[0]);
  const x = from[0] + (to[0] - from[0]) * progress;
  const banking = Math.cos(Math.PI * progress);
  const y = from[1] + (to[1] - from[1]) * progress + arc * Math.sin(Math.PI * progress);
  const scale = Math.min(width, height) * size / 40;
  const shuttle = kind === "shuttle";

  context.save();
  context.translate(x * width, y * height + Math.sin(time * 2.5 + start * 11) * scale);
  context.rotate(direction * (0.03 + banking * 0.072));
  context.scale(scale * direction, scale);
  context.globalAlpha = Math.min(1, progress * 12, (1 - progress) * 12);

  context.fillStyle = "#233947";
  context.beginPath();
  context.moveTo(-13, -1.5);
  context.lineTo(-19.4, -7);
  context.lineTo(-15.9, -7.7);
  context.lineTo(-3, -4.8);
  context.lineTo(7, -2.1);
  context.closePath();
  context.fill();

  const shell = context.createLinearGradient(0, -6, 0, 4);
  shell.addColorStop(0, shuttle ? "#8b9da5" : "#5c7c86");
  shell.addColorStop(0.52, "#324a59");
  shell.addColorStop(1, "#091524");
  context.fillStyle = shell;
  context.beginPath();
  context.moveTo(-20, 0);
  context.quadraticCurveTo(-11, -2, -3, -4.1);
  context.quadraticCurveTo(8, -7, 14.3, -3.8);
  context.quadraticCurveTo(19.4, -2, 20, 0);
  context.quadraticCurveTo(17, 2.9, 8, 3.7);
  context.lineTo(-12, 2);
  context.closePath();
  context.fill();

  context.fillStyle = shuttle ? "#72b6c5" : "#438da4";
  context.beginPath();
  context.moveTo(5.4, -4.4);
  context.quadraticCurveTo(12, -5.1, 17, -2.1);
  context.lineTo(8, -2.4);
  context.closePath();
  context.fill();

  const nacelle = shuttle ? -7 : -10;
  context.fillStyle = "#647d89";
  context.beginPath();
  context.moveTo(-1, -0.2);
  context.lineTo(nacelle - 9, 4.6);
  context.lineTo(nacelle - 3, 6.3);
  context.lineTo(11, 0.2);
  context.closePath();
  context.fill();
  context.fillStyle = "#152a3b";
  context.beginPath();
  context.ellipse(nacelle, 3.6, shuttle ? 9 : 7, 2.25, -0.12, 0, Math.PI * 2);
  context.fill();
  if (!shuttle) {
    context.beginPath();
    context.ellipse(9.2, 2.6, 5.2, 1.85, -0.17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#6bbbc9";
    context.fillRect(6.8, 2.8, 2.5, 0.7);
  }
  glow(context, nacelle - 5, 4.1, 5.5, "84 223 248", 0.45);
  context.fillStyle = "#a6f4ff";
  context.fillRect(nacelle - 7, 3.45, 3.9, 0.95);

  const flash = Math.max(0, Math.sin((time + start) * 3.9)) ** 12;
  glow(context, -15.5, -7.4, 3.1, "255 158 84", 0.21 + 0.52 * flash);
  context.fillStyle = "#ffa962";
  context.fillRect(-16.2, -7.8, 1.2, 0.7);
  context.restore();
}

const pedestrianColors = [
  { jacket: ["#9da5a0", "#4c6467", "#293d49"], trousers: ["#34404e", "#25323f"], bag: "#26394a", skin: "#be9980", visor: "#8dd9ed" },
  { jacket: ["#b6a68e", "#7c6d5c", "#4c4446"], trousers: ["#555d63", "#353d48"], bag: "#3c4855", skin: "#d1a78a", visor: "#badeef" },
  { jacket: ["#968688", "#615963", "#393642"], trousers: ["#303b4a", "#232d39"], bag: "#303345", skin: "#b99179", visor: "#9de4e7" },
];

function limb(context, points, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.stroke();
}

function drawFigure(context, walker, phase) {
  const robot = walker.robot;
  const colors = robot
    ? { jacket: ["#e5e6de", "#a1aeb5", "#485a6c"], trousers: ["#6e8190", "#415262"] }
    : pedestrianColors[walker.coat];
  const bodyBob = Math.abs(Math.sin(phase)) * (robot ? 1.6 : 2.5);
  const stride = robot ? 14 : 16;
  context.lineCap = "round";
  context.lineJoin = "round";
  for (const side of [1, 0]) {
    const swing = phase + side * Math.PI;
    const foot = Math.sin(swing) * stride;
    const lift = Math.max(0, Math.cos(swing)) * (robot ? 7 : 8);
    const hip = [side ? -2.5 : 2, -46 - bodyBob];
    const knee = [foot * .48 + lift * .95, -25 - lift * .75];
    const ankle = [foot, -4 - lift];
    const shoe = [foot + (robot ? 7 : 6), -2 - lift];
    limb(context, [hip, knee, ankle], colors.trousers[side], robot ? 6.7 : 6.3);
    limb(context, [ankle, shoe], robot ? "#657885" : "#26313e", robot ? 4.4 : 3.6);
    if (robot) {
      limb(context, [knee, ankle], side ? "#718089" : "#9fb4bc", 2.6);
      context.fillStyle = "#354654";
      context.beginPath();
      context.arc(...knee, 3.2, 0, Math.PI * 2);
      context.fill();
    }
  }

  context.translate(0, -bodyBob);
  const armSwing = Math.sin(phase) * 11;
  limb(context, [[-2, -72], [1 - armSwing * .55, -60], [4 - armSwing, -52]], colors.jacket[2], robot ? 4.4 : 5);
  if (!robot) {
    context.fillStyle = colors.bag;
    context.beginPath();
    context.roundRect(-13, -74, 8, 23, 3.2);
    context.fill();
  }

  const torso = context.createLinearGradient(-10, -75, 11, -48);
  colors.jacket.forEach((color, index) => torso.addColorStop(index / 2, color));
  context.fillStyle = torso;
  context.beginPath();
  context.moveTo(-8, -72);
  context.quadraticCurveTo(-7, -79, 4, -78);
  context.quadraticCurveTo(10, -77, 11, -69);
  context.lineTo(robot ? 7 : 5, -46);
  context.quadraticCurveTo(-1, -43, -8, -47);
  context.quadraticCurveTo(-10, -60, -8, -72);
  context.fill();

  const hand = [5 + armSwing, -52];
  limb(context, [[1, -72], [2 + armSwing * .55, -61], hand], colors.jacket[1], robot ? 4.8 : 5.8);
  limb(context, [hand, [hand[0] + 1.1, hand[1] + 2.6]], robot ? "#b6c3c4" : colors.skin, robot ? 3.8 : 3.5);
  if (robot) {
    limb(context, [[-1, -65], [7, -66]], "#79e2eb", 1.4);
    context.fillStyle = "#bac6ca";
    context.beginPath();
    context.roundRect(-7, -95, 23, 16, [6, 7, 6, 6]);
    context.fill();
    context.fillStyle = "#233f51";
    context.beginPath();
    context.roundRect(1, -92, 14, 7, 2.8);
    context.fill();
    limb(context, [[7, -88.5], [12.5, -88.5]], "#a1f7fb", 1.55);
  } else {
    context.fillStyle = colors.skin;
    context.beginPath();
    context.ellipse(3.6, -86.5, 6.5, 8, .16, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#23252d";
    context.beginPath();
    context.ellipse(1.4, -90.5, 7, 5.4, .17, Math.PI * .88, Math.PI * 2.03);
    context.fill();
    limb(context, [[3, -89], [11, -88]], "#273b4b", 3.8);
    limb(context, [[5, -89.9], [11, -89.1]], colors.visor, 1.2);
  }
}

function walkerPose(walker, width, height, time) {
  const travel = (walker.phase + time * walker.pace) % 2;
  const towardGate = travel < 1;
  const progress = .5 - .5 * Math.cos(Math.PI * travel);
  const [x0, y0] = walker.from;
  const [x1, y1] = walker.to;
  const x = (x0 + (x1 - x0) * progress) * width;
  const y = (y0 + (y1 - y0) * progress) * height;
  const size = (walker.size[0] + (walker.size[1] - walker.size[0]) * progress) * height;
  const distance = Math.hypot((x1 - x0) * width, (y1 - y0) * height);
  const traveled = (towardGate ? progress : 2 - progress) * distance;
  const phase = traveled / (height * (walker.size[0] + walker.size[1]) * .2) * Math.PI * 2;
  const direction = Math.sign(x1 - x0) * (towardGate ? 1 : -1);
  return { walker, x, y, size, phase, direction };
}

function drawWalkers(context, walkways, width, height, time) {
  const poses = walkways.map(walker => walkerPose(walker, width, height, time))
    .sort((a, b) => a.y - b.y);
  for (const { walker, x, y, size, phase, direction } of poses) {
    context.save();
    context.translate(x, y);
    context.scale(size / 100, size / 100);
    context.fillStyle = "rgba(8, 17, 29, .28)";
    context.beginPath();
    context.ellipse(0, 1.8, 16, 3.6, -.04, 0, Math.PI * 2);
    context.fill();
    if (walker.robot) glow(context, 2, 5, 10, "92 224 243", .16);
    context.scale(direction, 1);
    drawFigure(context, walker, phase);
    context.restore();
  }
}

function mountCampus(intro, canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const portrait = window.matchMedia("(max-aspect-ratio: 4/5)");
  let inView = !("IntersectionObserver" in window);
  let context = null;
  let fitted = false;
  let artWidth = 0;
  let artHeight = 0;
  let frame = 0;
  let previous = 0;
  let seconds = 0;

  function paint() {
    const scene = scenes[portrait.matches ? "portrait" : "landscape"];
    context.clearRect(0, 0, artWidth, artHeight);
    drawExhaust(context, scene.rocket, artWidth, artHeight, seconds);
    for (const flight of scene.flights) drawAircraft(context, flight, artWidth, artHeight, seconds);
    drawWalkers(context, scene.walkways, artWidth, artHeight, seconds);
  }

  function shouldAnimate() {
    return fitted && inView && !intro.hidden && !document.hidden && !reduced.matches && !window.siteMotion?.paused;
  }

  function tick(now) {
    frame = 0;
    if (!shouldAnimate()) {
      previous = 0;
      return;
    }
    if (!previous) previous = now;
    if (now - previous >= 30) {
      seconds += Math.min(now - previous, 75) / 1000;
      previous = now;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (shouldAnimate()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
  }

  function fit() {
    fitted = false;
    if (intro.hidden && context) {
      canvas.width = 0;
      canvas.height = 0;
      context = null;
      seconds = 0;
    }
    if (inView && !intro.hidden && !document.hidden) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width && height) {
        context ??= canvas.getContext("2d");
        if (context) {
          const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
          const pixelWidth = Math.max(1, Math.round(width * ratio));
          const pixelHeight = Math.max(1, Math.round(height * ratio));
          if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
          if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
          artWidth = width;
          artHeight = height;
          context.setTransform(pixelWidth / artWidth, 0, 0, pixelHeight / artHeight, 0, 0);
          fitted = true;
          paint();
        }
      }
    }
    sync();
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      fit();
    }).observe(intro);
  }
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(canvas);
  new MutationObserver(fit).observe(intro, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", fit);
  window.addEventListener("siteMotionChange", sync);
  document.addEventListener("visibilitychange", fit);
  reduced.addEventListener("change", sync);
  portrait.addEventListener("change", fit);
  fit();
}

for (const intro of document.querySelectorAll("[data-campus-intro]")) {
  const canvas = intro.querySelector("canvas[data-campus-motion]");
  if (canvas) mountCampus(intro, canvas);
}
