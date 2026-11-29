const portrait = document.querySelector('.native-portrait');
const views = [...document.querySelectorAll('[data-portrait-mode]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
for (const view of views) {
  view.addEventListener('click', () => {
    portrait.dataset.view = view.dataset.portraitMode;
    for (const control of views) control.setAttribute('aria-pressed', String(control === view));
  });
}
portrait.addEventListener('pointermove', event => {
  if (portrait.dataset.view !== 'depth' || reducedMotion.matches || event.pointerType !== 'mouse') return;
  const rect = portrait.getBoundingClientRect();
  portrait.style.setProperty('--portrait-x', `${12 - 24 * (event.clientY - rect.top) / rect.height}deg`);
  portrait.style.setProperty('--portrait-y', `${30 * (event.clientX - rect.left) / rect.width - 15}deg`);
});
portrait.addEventListener('pointerleave', () => {
  portrait.style.removeProperty('--portrait-x');
  portrait.style.removeProperty('--portrait-y');
});

const search = document.querySelector('[data-native-publication-search]');
const groups = [...document.querySelectorAll('.native-publication-group')];
const noResults = document.querySelector('[data-native-publication-empty]');
search.addEventListener('input', () => {
  const query = search.value.trim().toLocaleLowerCase();
  let visible = 0;
  for (const group of groups) {
    let count = 0;
    for (const row of group.querySelectorAll('.native-publication')) {
      row.hidden = !row.textContent.toLocaleLowerCase().includes(query);
      if (!row.hidden) count++;
    }
    group.hidden = !count;
    visible += count;
  }
  noResults.hidden = visible > 0;
});

const nav = [...document.querySelectorAll('.native-nav a')];
function activateAnchor() {
  const anchor = location.hash || '#profile';
  const target = document.getElementById(anchor.slice(1));
  if (target?.matches('.native-project')) {
    target.open = true;
    target.scrollIntoView();
  }
  for (const link of nav) {
    if (link.hash === anchor) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('hashchange', activateAnchor);
activateAnchor();
