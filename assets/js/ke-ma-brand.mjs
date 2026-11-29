const brand = document.querySelector('[data-brand-region]');
const label = brand.querySelector('[data-brand-label]');
const button = document.createElement('button');
button.type = 'button';
button.className = label.className;
button.setAttribute('aria-label', label.dataset.brandAction);
button.append(...label.childNodes);
label.replaceWith(button);

const story = button.querySelector('.native-brand-story');
const name = button.querySelector('.native-brand-name');
name.setAttribute('aria-hidden', 'true');
let order = 0;
for (const line of [name, ...story.children]) {
  const letters = Array.from(line.textContent, character => {
    if (character === ' ') return document.createTextNode(character);
    const letter = document.createElement('span');
    letter.className = 'native-brand-letter';
    letter.style.setProperty('--letter-order', order++);
    letter.textContent = character;
    return letter;
  });
  line.replaceChildren(...letters);
}

const canvas = brand.querySelector('canvas');
const context = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
let dwell = 0;
let frame = 0;
let lastFrame = 0;
let elapsed = 0;
let visible = false;
let pulseAt = -Infinity;

function settle() {
  brand.dataset.brandState = 'settled';
  button.setAttribute('aria-label', label.dataset.brandActiveAction);
}

function paintWater() {
  if (!context) return;
  const unit = canvas.width / 34;
  context.setTransform(unit, 0, 0, unit, 0, 0);
  context.clearRect(0, 0, 34, 9);
  const night = document.documentElement.dataset.themeMode === 'evening';
  const phase = elapsed * 2 * Math.PI / 5.6;
  const sincePulse = elapsed - pulseAt;
  const surge = Number.isFinite(sincePulse) ? .45 * Math.exp(-sincePulse * 2.7) * Math.sin(sincePulse * 8) : 0;
  context.lineCap = 'round';
  for (const [left, right, y, amplitude, color, width, offset] of [
    [1, 33, 2, 1.05, night ? '#9dbab6' : '#537b76', 1, 0],
    [5, 29, 4.2, .48, '#b5a473', .65, .85],
    [8, 25, 6.6, .61, night ? '#8cadb4' : '#769795', .68, 1.7],
  ]) {
    context.beginPath();
    for (let x = left; x <= right; x++) {
      const height = y + (amplitude + surge) * Math.sin(x / 3.8 - phase + offset);
      if (x === left) context.moveTo(x, height);
      else context.lineTo(x, height);
    }
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }
}

function animate(now) {
  if (lastFrame === 0 || now - lastFrame >= 30) {
    if (lastFrame) elapsed += Math.min(.1, (now - lastFrame) / 1000);
    lastFrame = now;
    paintWater();
  }
  frame = requestAnimationFrame(animate);
}

function syncMotion() {
  const calm = reducedMotion.matches || Boolean(window.siteMotion?.paused);
  if (calm && brand.dataset.brandState) settle();
  brand.toggleAttribute('data-brand-paused', document.hidden || !visible || calm);
  cancelAnimationFrame(frame);
  frame = 0;
  lastFrame = 0;
  if (brand.dataset.brandState) paintWater();
  if (brand.dataset.brandState && context && visible && !document.hidden && !calm) frame = requestAnimationFrame(animate);
}

function discover() {
  if (brand.dataset.brandState) {
    pulseAt = elapsed;
    return;
  }
  brand.dataset.brandState = 'discovering';
  syncMotion();
}

brand.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || !finePointer.matches || dwell || brand.dataset.brandState) return;
  if (!event.movementX && !event.movementY) return;
  dwell = window.setTimeout(discover, 120);
});
brand.addEventListener('pointerleave', () => {
  window.clearTimeout(dwell);
  dwell = 0;
});
brand.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible')) discover();
});
button.addEventListener('click', discover);
name.addEventListener('animationend', event => {
  if (event.animationName === 'ke-ma-brand-drift') settle();
});

if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(brand);
} else {
  visible = true;
  syncMotion();
}
reducedMotion.addEventListener('change', syncMotion);
document.addEventListener('visibilitychange', syncMotion);
window.addEventListener('siteMotionChange', syncMotion);
