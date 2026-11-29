import { createCompanionSound } from './companion-sound.js';

const companion = document.querySelector('[data-companion]');
if (companion) initializeCompanion(companion);

function initializeCompanion(root) {
  const piece = root.querySelector('[data-companion-piece]');
  const face = piece.firstElementChild;
  const dock = root.querySelector('[data-companion-dock]');
  const summary = dock.querySelector('summary');
  const pause = root.querySelector('[data-companion-pause]');
  const soundToggle = root.querySelector('[data-companion-sound]');
  const status = root.querySelector('[data-companion-status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = document.documentElement.lang === 'zh-CN';
  const text = (en, cn) => zh ? cn : en;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const margin = 10;
  const synthesize = createCompanionSound();
  const soundPreference = 'ke-ma-companion-muted';
  let muted = false;
  try { muted = sessionStorage.getItem(soundPreference) === '1'; } catch { /* The current page still has a mute toggle. */ }
  let position = { x: 0, y: 0 };
  let docked = true;
  let resting = false;
  let dragging;
  let restTimer;
  let rubTimer;
  let breather;
  let frame;
  let reaction;
  let pointerClickConsumed = false;
  let lastTap = -Infinity;
  let tapCount = 0;
  let placing = false;
  let finish = 1;
  let strongThrows = [];

  function play(action, strength) {
    if (!muted || action === 'rub-stop') void synthesize(action, strength);
  }

  function stopRub() {
    clearTimeout(rubTimer);
    play('rub-stop');
  }

  function reflectSoundPreference() {
    soundToggle.setAttribute('aria-pressed', String(!muted));
    soundToggle.textContent = muted ? text('Sound off', '音效已关') : text('Sound on', '音效已开');
  }

  function announce(message) { status.textContent = message; }

  function bounds() {
    const maxX = Math.max(margin, document.documentElement.clientWidth - piece.offsetWidth - margin);
    const maxY = Math.max(margin, innerHeight - piece.offsetHeight - margin);
    const header = document.querySelector('.site-header');
    return { maxX, maxY, minY: Math.min(maxY, (header?.offsetHeight ?? 0) + margin) };
  }

  function move(x, y, limit = bounds()) {
    position = { x: clamp(x, margin, limit.maxX), y: clamp(y, limit.minY, limit.maxY) };
    piece.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
  }

  function stopMotion() {
    cancelAnimationFrame(frame);
    frame = undefined;
    reaction?.cancel();
    piece.removeAttribute('data-tossed');
  }

  function placeNext(active) {
    placing = active;
    piece.toggleAttribute('data-placing', active);
    if (active) announce(text('Choose a free spot to place M.', '点一下页面空白处，可以移动 M。'));
  }

  function setResting(active, notify = true) {
    const changed = resting !== active;
    clearTimeout(breather);
    resting = active;
    piece.toggleAttribute('data-resting', active);
    pause.textContent = active ? text('Wake', '唤醒') : text('Rest', '休息');
    if (active) {
      stopMotion();
      stopRub();
    }
    if (notify && changed) {
      play(active ? 'rest' : 'wake');
      announce(active ? text('M is resting.', 'M 正在休息。') : text('M is awake.', 'M 醒了。'));
    }
  }

  function moveHome() {
    const anchor = summary.getBoundingClientRect();
    move(anchor.right - piece.offsetWidth, anchor.top - piece.offsetHeight - 7);
  }

  function reset(notify = true) {
    stopMotion();
    stopRub();
    if (dragging && piece.hasPointerCapture(dragging.id)) piece.releasePointerCapture(dragging.id);
    dragging = undefined;
    clearTimeout(restTimer);
    piece.removeAttribute('data-held');
    setResting(false, false);
    placeNext(false);
    docked = true;
    strongThrows = [];
    moveHome();
    if (notify) announce(text('M returned to its corner.', 'M 已归位。'));
  }

  function react(big = false) {
    if (reduced.matches) return;
    reaction?.cancel();
    reaction = face.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: big ? 'translateY(-15px) scale(1.15, .87)' : 'translateY(-7px) scale(1.07, .94)' },
      { transform: 'translateY(0) scale(.96, 1.03)' },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 390, easing: 'ease-out', composite: 'add' });
  }

  function toss(x, y, fromHand = false) {
    stopMotion();
    stopRub();
    placeNext(false);
    setResting(false, false);
    docked = false;
    const speed = Math.hypot(x, y);
    play('toss', clamp(speed / 30, .2, 1));
    const now = performance.now();
    strongThrows = strongThrows.filter(time => now - time < 10000);
    if (fromHand && speed >= 18) strongThrows.push(now);
    const needsBreather = strongThrows.length >= 3;
    function settle() {
      frame = undefined;
      piece.removeAttribute('data-tossed');
      play('settle');
      if (needsBreather) {
        strongThrows = [];
        setResting(true, false);
        announce(text('M is taking a short break.', 'M 稍微休息一下。'));
        breather = setTimeout(() => setResting(false, false), 6500);
      }
    }
    if (reduced.matches) {
      move(position.x + x * 3, position.y + y * 3);
      settle();
      return;
    }
    piece.setAttribute('data-tossed', '');
    let previous = now;
    const slide = now => {
      const dt = Math.min(2, (now - previous) / 16.67);
      previous = now;
      const limit = bounds();
      const nextX = position.x + x * dt;
      const nextY = position.y + y * dt;
      move(nextX, nextY, limit);
      const hitX = position.x !== nextX;
      const hitY = position.y !== nextY;
      if ((hitX || hitY) && Math.hypot(x, y) > 3) play('impact', clamp(Math.hypot(x, y) / 28, .2, 1));
      if (hitX) x *= -.43;
      if (hitY) y *= -.43;
      const friction = .9 ** dt;
      x *= friction;
      y *= friction;
      if (Math.hypot(x, y) > .35) frame = requestAnimationFrame(slide);
      else settle();
    };
    frame = requestAnimationFrame(slide);
  }

  function tryToss() {
    toss(position.x > bounds().maxX / 2 ? -17 : 17, -11);
    announce(text('M tossed.', '已轻抛 M。'));
  }

  function scheduleRest(gesture) {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      gesture.rested = true;
      setResting(true);
    }, 850);
  }

  piece.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stopMotion();
    pointerClickConsumed = false;
    dragging = { id: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: position.x, y: position.y, lastX: event.clientX, lastY: event.clientY, time: event.timeStamp,
      vx: 0, vy: 0, moved: false, rested: false };
    piece.setPointerCapture(event.pointerId);
    piece.setAttribute('data-held', '');
    scheduleRest(dragging);
  });

  piece.addEventListener('pointermove', event => {
    if (dragging?.id !== event.pointerId) return;
    const dx = event.clientX - dragging.startX;
    const dy = event.clientY - dragging.startY;
    if (!dragging.moved && Math.hypot(dx, dy) < 5) return;
    if (event.clientX === dragging.lastX && event.clientY === dragging.lastY) return;
    if (!dragging.moved) play('pick');
    const dt = Math.max(event.timeStamp - dragging.time, 8);
    dragging.vx = clamp((event.clientX - dragging.lastX) / dt * 16, -26, 26);
    dragging.vy = clamp((event.clientY - dragging.lastY) / dt * 16, -26, 26);
    dragging.lastX = event.clientX;
    dragging.lastY = event.clientY;
    dragging.time = event.timeStamp;
    dragging.moved = true;
    if (resting) setResting(false, false);
    dragging.rested = false;
    docked = false;
    placeNext(false);
    move(dragging.x + dx, dragging.y + dy);
    play('rub', clamp(Math.hypot(dragging.vx, dragging.vy) / 23, .08, 1));
    clearTimeout(rubTimer);
    rubTimer = setTimeout(stopRub, 125);
    scheduleRest(dragging);
  });

  function endDrag(event) {
    if (dragging?.id !== event.pointerId) return;
    const gesture = dragging;
    dragging = undefined;
    clearTimeout(restTimer);
    stopRub();
    piece.removeAttribute('data-held');
    pointerClickConsumed = gesture.moved || gesture.rested;
    if (event.type === 'pointerup' && gesture.moved && !gesture.rested && event.timeStamp - gesture.time < 100) {
      toss(gesture.vx, gesture.vy, true);
    }
  }

  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) piece.addEventListener(event, endDrag);

  piece.addEventListener('click', event => {
    if (event.shiftKey) return reset();
    if (event.detail && pointerClickConsumed) return;
    if (event.detail) {
      const now = performance.now();
      tapCount = now - lastTap < 330 ? tapCount + 1 : 1;
      lastTap = now;
      if (tapCount === 2) {
        stopMotion();
        placeNext(true);
        return;
      }
      if (tapCount === 3) {
        placeNext(false);
        play('change');
        react(true);
        tapCount = 0;
        return;
      }
    }
    if (resting) setResting(false);
    else play('tap');
    react();
  });

  piece.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = arrows[event.key];
    switch (event.key.toLowerCase()) {
      case 'h':
        setResting(false, resting);
        play('tap');
        react(true);
        break;
      case 't': tryToss(); break;
      case 'p': setResting(!resting); break;
      case 'r': reset(); break;
      default:
        if (!direction) return;
        stopMotion();
        docked = false;
        const distance = event.shiftKey ? 36 : 15;
        move(position.x + direction[0] * distance, position.y + direction[1] * distance);
    }
    event.preventDefault();
  });

  document.addEventListener('keydown', event => {
    if (event.altKey && event.shiftKey && event.code === 'KeyM') {
      event.preventDefault();
      reset();
    }
    if (event.key === 'Escape' && (placing || dock.open)) {
      placeNext(false);
      if (dock.open) {
        dock.open = false;
        summary.focus();
      }
    }
  });

  document.addEventListener('click', event => {
    if (!placing || root.contains(event.target) || event.target.closest('a, button, input, label, select, textarea, summary, [role="button"]')) return;
    placeNext(false);
    docked = false;
    move(event.clientX - piece.offsetWidth / 2, event.clientY - piece.offsetHeight / 2);
    play('settle');
    react();
  });

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || resting || dragging || reduced.matches) return;
    const dx = event.clientX - position.x - piece.offsetWidth / 2;
    const dy = event.clientY - position.y - piece.offsetHeight / 2;
    const near = Math.hypot(dx, dy) <= 130;
    piece.style.setProperty('--tilt-x', `${near ? clamp(-dy / 4, -15, 15) : 0}deg`);
    piece.style.setProperty('--tilt-y', `${near ? clamp(dx / 4, -15, 15) : 0}deg`);
    piece.style.setProperty('--eye-x', `${near ? clamp(dx / 32, -2, 2) : 0}px`);
    piece.style.setProperty('--eye-y', `${near ? clamp(dy / 38, -2, 2) : 0}px`);
  }, { passive: true });

  root.querySelector('[data-companion-toss]').addEventListener('click', tryToss);
  root.querySelector('[data-companion-style]').addEventListener('click', () => {
    finish = finish % 3 + 1;
    piece.dataset.style = String(finish);
    announce(text('M changed finish.', 'M 换了一种外观。'));
    play('change');
    react();
  });
  pause.addEventListener('click', () => setResting(!resting));
  soundToggle.addEventListener('click', () => {
    muted = !muted;
    try { sessionStorage.setItem(soundPreference, muted ? '1' : '0'); } catch { /* The current page keeps its setting. */ }
    reflectSoundPreference();
    if (muted) stopRub();
    else play('tap');
  });
  root.querySelector('[data-companion-reset]').addEventListener('click', () => reset());
  window.addEventListener('resize', () => docked ? moveHome() : move(position.x, position.y));
  reduced.addEventListener('change', stopMotion);
  setInterval(() => {
    if (!document.hidden && docked && !resting && !dragging && !placing && !dock.open && !piece.matches(':hover, :focus-visible')) react();
  }, 12000);
  reflectSoundPreference();
  root.hidden = false;
  reset(false);
}
