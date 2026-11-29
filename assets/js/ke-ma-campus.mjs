const artWidth = 960;
const artHeight = 320;

// Artwork coordinates run from 0 to 1. The endpoints follow the campus walkways.
const paths = [
  { from: [-0.02, 0.951], to: [1.02, 0.951] },
  { from: [1.01, 0.969], to: [-0.01, 0.969] },
  { from: [0.556, 0.907], to: [0.514, 0.768] },
  { from: [0.435, 0.903], to: [0.477, 0.771] },
];

const students = [
  { path: 0, start: 0.23, speed: 0.033, coat: "#627f83", bag: "#b89470", skin: "#dcaf8b" },
  { path: 0, start: 0.38, speed: 0.032, coat: "#b66954", bag: "#484d59", skin: "#bc906f" },
  { path: 2, start: 0.19, speed: 0.038, coat: "#d3b174", bag: "#5f665e", skin: "#deb698" },
  { path: 1, start: 0.30, speed: 0.035, coat: "#586f59", bag: "#b29368", skin: "#be9173" },
  { path: 3, start: 0.28, speed: 0.074, coat: "#aa7a86", bag: "#515f6b", skin: "#e6b994" },
  { path: 2, start: 0.46, speed: 0.042, coat: "#78858f", bag: "#494c56", skin: "#d7a881" },
];

function drawStudent(context, student, time) {
  const { from, to } = paths[student.path];
  const progress = (student.start + student.speed * time) % 1;
  const x = (from[0] + (to[0] - from[0]) * progress) * artWidth;
  const depth = from[1] + (to[1] - from[1]) * progress;
  const direction = Math.sign(to[0] - from[0]);
  const step = Math.sin(time * 10 + student.start * 23);
  const swing = step * direction;
  const rise = Math.abs(step) * 0.44;
  const scale = 0.82 + 1.12 * Math.max(0, Math.min(1, (depth - 0.75) / 0.21));
  const fade = Math.min(1, progress * 24, (1 - progress) * 24);

  context.save();
  context.translate(x, depth * artHeight);
  context.scale(scale, scale);
  context.globalAlpha = fade;
  context.fillStyle = "rgba(42, 43, 36, 0.26)";
  context.beginPath();
  context.ellipse(0, 0.28, 2.75, 0.85, -0.15, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#3a3c43";
  context.lineWidth = 0.85;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-0.64, -2.8 - rise);
  context.lineTo(-0.62 + swing * 1.19, -Math.max(step, 0) * 0.8);
  context.moveTo(0.64, -2.8 - rise);
  context.lineTo(0.62 - swing * 1.19, Math.min(step, 0) * 0.8);
  context.stroke();

  context.fillStyle = student.coat;
  context.fillRect(-1.42, -6.35 - rise, 2.84, 3.7);
  context.strokeStyle = student.coat;
  context.beginPath();
  context.moveTo(direction * 0.92, -5.73 - rise);
  context.lineTo(direction * 1.27 - swing, -3.86 - rise);
  context.stroke();
  context.fillStyle = student.bag;
  context.fillRect(-direction * 1.52 - 0.55, -6.19 - rise, 1.1, 2.65);

  context.fillStyle = student.skin;
  context.beginPath();
  context.arc(direction * 0.22, -7.63 - rise, 1.25, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#443c38";
  context.beginPath();
  context.arc(direction * 0.09, -7.94 - rise, 1.18, Math.PI, 2 * Math.PI);
  context.fill();
  context.restore();
}

function mountCampus(intro, canvas) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let inView = !("IntersectionObserver" in window);
  let context = null;
  let fitted = false;
  let frame = 0;
  let previous = 0;
  let seconds = 0;

  function paint() {
    context.clearRect(0, 0, artWidth, artHeight);
    for (const student of students) drawStudent(context, student, seconds);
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
  fit();
}

for (const intro of document.querySelectorAll("[data-campus-intro]")) {
  const canvas = intro.querySelector("canvas[data-campus-motion]");
  if (canvas) mountCampus(intro, canvas);
}
