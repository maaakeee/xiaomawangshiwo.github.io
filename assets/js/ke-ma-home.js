import { initResearchMap } from './ke-ma-research-map.mjs';

const portrait = document.querySelector('.native-portrait');
const reviewTrigger = document.querySelector('[data-review-open]');
const reviewDialog = document.querySelector('#native-review-dialog');
if (reviewTrigger && typeof reviewDialog?.showModal === 'function') {
  reviewTrigger.addEventListener('click', () => reviewDialog.showModal());
  reviewDialog.addEventListener('click', event => {
    if (event.target === reviewDialog) reviewDialog.close();
  });
  reviewDialog.addEventListener('close', () => reviewTrigger.focus({ preventScroll: true }));
}

const views = [...document.querySelectorAll('[data-portrait-mode]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const portraitSwitch = portrait.querySelector('[data-portrait-switch]');

function showPortrait(photo) {
  const label = photo === 'casual' ? portraitSwitch.dataset.showFormal : portraitSwitch.dataset.showCasual;
  portrait.dataset.photo = photo;
  portraitSwitch.setAttribute('aria-label', label);
  portraitSwitch.title = label;
}

function followThemePortrait() {
  const mode = document.documentElement.dataset.themeMode;
  showPortrait(mode === 'afternoon' || mode === 'evening' ? 'casual' : 'formal');
}

portraitSwitch.addEventListener('click', () => {
  showPortrait(portrait.dataset.photo === 'casual' ? 'formal' : 'casual');
});
window.addEventListener('siteThemeChange', followThemePortrait);
window.addEventListener('siteTimeChange', event => {
  if (event.detail.committed) followThemePortrait();
});
followThemePortrait();
portraitSwitch.disabled = false;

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

const researchMap = document.querySelector('[data-research-map]');
if (researchMap) initResearchMap(researchMap);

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

const main = document.querySelector('#main');
const header = document.querySelector('.native-header');
const rail = document.querySelector('[data-reading-rail]');
const languageSwitch = document.querySelector('.native-language');
const links = [...document.querySelectorAll('.native-nav a, [data-reading-rail] a')];
const sections = [...main.querySelectorAll(':scope > section[id]')];
const cvSections = [...main.querySelectorAll('.native-cv-content > section[id]')];
const cvLinks = [...main.querySelectorAll('.native-cv-links a')];
const cvMenu = main.querySelector('.native-cv-menu');
let current;
let currentCv;
let scrollFrame = 0;

function markSection(section) {
  if (!section || section === current) return;
  current = section;
  for (const link of links) {
    if (link.hash === `#${section.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  rail.style.setProperty('--reading-index', sections.indexOf(section));
}

function markCvSection(section) {
  if (!section || section === currentCv) return;
  currentCv = section;
  for (const link of cvLinks) {
    if (link.hash === `#${section.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function followReadingPosition() {
  scrollFrame = 0;
  if (document.documentElement.hasAttribute('data-campus-entry')) return;
  const headerEdge = header.getBoundingClientRect().bottom;
  const line = headerEdge + Math.min(140, (innerHeight - headerEdge) * .28);
  markSection(sections.findLast(section => section.getBoundingClientRect().top <= line) || sections[0]);
  if (current?.id === 'cv') {
    markCvSection(cvSections.findLast(section => section.getBoundingClientRect().top <= line) || cvSections[0]);
  }

  const railSize = rail.offsetHeight;
  if (!railSize) return;
  const topLimit = headerEdge + railSize / 2 + 12;
  const footerLimit = main.getBoundingClientRect().bottom - railSize / 2 - 14;
  const middle = (innerHeight + headerEdge) / 2;
  rail.toggleAttribute('data-over-footer', footerLimit < topLimit);
  rail.style.setProperty('--rail-center', `${Math.max(topLimit, Math.min(middle, footerLimit))}px`);
}

function scheduleReadingPosition() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(followReadingPosition);
}

function activateAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (languageSwitch) languageSwitch.hash = target && target.id !== 'intro' ? target.id : 'profile';
  if (document.documentElement.hasAttribute('data-campus-entry')) return;
  updateReadingLayout();
  if (target?.matches('.native-project')) {
    target.open = true;
    target.scrollIntoView();
  }
  markSection((target ?? sections[0])?.closest('#main > section[id]'));
  markCvSection(target?.closest('.native-cv-content > section[id]'));
}

function updateReadingLayout() {
  const height = header.offsetHeight;
  if (height) document.documentElement.style.setProperty('--profile-anchor-offset', `${Math.max(100, height + 22)}px`);
  scheduleReadingPosition();
}

for (const link of links) {
  link.addEventListener('click', () => {
    markSection(document.getElementById(link.hash.slice(1)));
  });
}
cvMenu?.addEventListener('click', event => {
  if (event.target.closest('a')) cvMenu.open = false;
});
window.addEventListener('scroll', scheduleReadingPosition, { passive: true });
window.addEventListener('resize', updateReadingLayout);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(updateReadingLayout);
  for (const element of [header, main]) {
    observer.observe(element);
  }
}
window.addEventListener('hashchange', activateAnchor);
activateAnchor();
