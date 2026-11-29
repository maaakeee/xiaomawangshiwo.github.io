(() => {
  const navigationKey = 'ke-ma:profile-navigation';
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[data-profile-transition]');
    if (!link || (link.target && link.target !== '_self')) return;
    try {
      sessionStorage.setItem(navigationKey, JSON.stringify({ url: link.href, time: Date.now() }));
    } catch {
      // Navigation remains available when storage is blocked.
    }
  });

  // The AI view uses this script only to mark links back to the human view.
  const companionURL = document.currentScript.dataset.companionSrc;
  if (!companionURL) return;

  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  let fromSite = false;
  try {
    const transition = JSON.parse(sessionStorage.getItem(navigationKey));
    sessionStorage.removeItem(navigationKey);
    fromSite = navigationType !== 'reload' && transition?.url === location.href && Date.now() - transition.time < 60000;
  } catch {
    // A fresh load still shows the intro without storage.
  }
  const skipIntro = navigationType === 'back_forward' || fromSite;
  const unfinishedHistoryEntry = navigationType === 'back_forward' && history.state?.keMaIntroPending;
  const root = document.documentElement;
  if (!skipIntro) {
    root.setAttribute('data-campus-entry', '');
    history.replaceState({ ...history.state, keMaIntroPending: true }, '');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('[data-campus-intro]');
    const enter = intro.querySelector('[data-campus-enter]');
    let companion;
    function loadCompanion() {
      companion ??= import(companionURL).catch(() => {});
    }
    function revealProfile() {
      root.removeAttribute('data-campus-entry');
      intro.hidden = true;
      loadCompanion();
    }

    function enterProfile(animate) {
      const id = location.hash.slice(1);
      const requested = id && id !== intro.id ? document.getElementById(id) : null;
      const destination = requested ?? document.getElementById('profile');
      const fragment = `#${destination.id}`;

      revealProfile();
      root.toggleAttribute('data-campus-entered', animate);
      const { keMaIntroPending, ...state } = history.state ?? {};
      if (keMaIntroPending || location.hash !== fragment) history.replaceState(state, '', fragment);
      window.dispatchEvent(new Event('hashchange'));

      destination.scrollIntoView({ block: 'start', behavior: 'instant' });
      if (!animate) return;
      const focusTarget = destination.querySelector('h1, h2, h3, h4') ?? destination;
      if (!focusTarget.hasAttribute('tabindex')) {
        focusTarget.tabIndex = -1;
        focusTarget.addEventListener('blur', () => focusTarget.removeAttribute('tabindex'), { once: true });
      }
      focusTarget.focus({ preventScroll: true });
    }

    if (skipIntro) revealProfile();
    enter.addEventListener('click', () => enterProfile(true));
    window.addEventListener('pageshow', event => {
      if (event.persisted) {
        root.removeAttribute('data-campus-entered');
        if (root.hasAttribute('data-campus-entry')) enterProfile(false);
      } else if (unfinishedHistoryEntry) {
        requestAnimationFrame(() => enterProfile(false));
      }
    });
  }, { once: true });
})();
