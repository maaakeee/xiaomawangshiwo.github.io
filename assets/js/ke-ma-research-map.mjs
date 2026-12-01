export function initResearchMap(map) {
  const nodes = [...map.querySelectorAll('[data-research-select]')];
  const panels = [...map.querySelectorAll('[data-research-panel]')];
  let selected = nodes.find(node => node.getAttribute('aria-pressed') === 'true');
  let hovered;
  let focused;
  const redraw = drawResearchField(map, nodes, () => hovered || focused || selected);

  for (const node of nodes) {
    node.addEventListener('click', () => {
      selected = node;
      for (const control of nodes) control.setAttribute('aria-pressed', String(control === node));
      for (const panel of panels) panel.hidden = panel.dataset.researchPanel !== node.dataset.researchSelect;
      redraw();
    });
    node.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = node;
      redraw();
    });
    node.addEventListener('pointerleave', () => {
      hovered = undefined;
      redraw();
    });
    node.addEventListener('focus', () => {
      focused = node;
      redraw();
    });
    node.addEventListener('blur', () => {
      focused = undefined;
      redraw();
    });
  }
}

function drawResearchField(map, nodes, activeNode) {
  const orbit = map.querySelector('.native-research-orbit');
  const canvas = orbit.querySelector('canvas');
  const core = orbit.querySelector('.native-research-core');
  const ink = canvas.getContext('2d');
  if (!ink) return () => {};

  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let width = 0;
  let height = 0;
  let center;
  let routes = [];
  let colors;
  let visible = false;
  let frame = 0;
  let lastTick;
  let phase = 0;

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function layout() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ink.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    const position = element => {
      const rect = element.getBoundingClientRect();
      return { x: rect.left - bounds.left + rect.width / 2, y: rect.top - bounds.top + rect.height / 2 };
    };
    center = position(core);
    routes = nodes.map(node => {
      const end = position(node);
      const dx = end.x - center.x;
      const dy = end.y - center.y;
      const length = Math.hypot(dx, dy) || 1;
      const spread = Math.min(length * .45, width * .083);
      const curves = Array.from({ length: 9 }, (_, index) => {
        const bend = (index - 4) * spread / 4;
        return { x: center.x + dx * .46 - dy * bend / length, y: center.y + dy * .46 + dx * bend / length };
      });
      return { node, end, curves, weight: Number(node === activeNode()) };
    });
    orbit.setAttribute('data-field-ready', '');
    updateColors();
  }

  function updateColors() {
    const style = getComputedStyle(canvas);
    colors = [style.color, style.getPropertyValue('--map-echo').trim()];
    schedule();
  }

  function spark(route, curveIndex, progress, direction, color, intensity) {
    const control = route.curves[curveIndex];
    ink.fillStyle = color;
    for (let trail = 6; trail >= 0; trail--) {
      const t = progress - trail * .012 * direction;
      if (t <= 0 || t >= 1) continue;
      const oneMinusT = 1 - t;
      const x = oneMinusT ** 2 * center.x + 2 * oneMinusT * t * control.x + t ** 2 * route.end.x;
      const y = oneMinusT ** 2 * center.y + 2 * oneMinusT * t * control.y + t ** 2 * route.end.y;
      ink.globalAlpha = intensity * Math.sin(Math.PI * t) * (1 - trail / 7);
      ink.beginPath();
      ink.arc(x, y, trail ? 1.7 : 3, 0, Math.PI * 2);
      ink.fill();
    }
  }

  function paint(now) {
    frame = 0;
    if (!width) return;
    const running = visible && !document.hidden && !reducedMotion.matches && root.dataset.motion !== 'paused';
    const step = running && lastTick !== undefined ? Math.min(now - lastTick, 50) : 0;
    lastTick = running ? now : undefined;
    phase = (phase + step / 3100) % 1;
    ink.clearRect(0, 0, width, height);
    ink.strokeStyle = colors[0];
    ink.lineWidth = 1;
    for (const radius of [.24, .33, .40]) {
      ink.globalAlpha = radius === .40 ? .13 : .09;
      ink.beginPath();
      ink.ellipse(center.x, center.y, width * radius, height * radius, 0, 0, Math.PI * 2);
      ink.stroke();
    }

    const active = activeNode();
    for (const route of routes) {
      const target = Number(route.node === active);
      route.weight = running ? target + (route.weight - target) * Math.exp(-step / 135) : target;
      route.curves.forEach((control, index) => {
        ink.strokeStyle = colors[index < 4 ? 0 : 1];
        ink.lineWidth = index === 4 ? 1.3 : .85;
        ink.globalAlpha = (index === 4 ? .18 : .10) + route.weight * (index === 4 ? .42 : .30);
        ink.beginPath();
        ink.moveTo(center.x, center.y);
        ink.quadraticCurveTo(control.x, control.y, route.end.x, route.end.y);
        ink.stroke();
      });
      if (running && route.weight > .08) {
        spark(route, 2, (1.4 - phase) % 1, -1, colors[0], route.weight);
        spark(route, 6, (phase + .12) % 1, 1, colors[1], route.weight);
      }
    }
    ink.globalAlpha = 1;
    if (running) schedule();
  }

  new ResizeObserver(layout).observe(orbit);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(orbit);
  new MutationObserver(updateColors).observe(root, {
    attributes: true,
    attributeFilter: ['data-motion', 'data-theme', 'data-theme-mode', 'data-art-style'],
  });
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', schedule);
  return schedule;
}
