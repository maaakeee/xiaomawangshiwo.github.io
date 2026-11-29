(() => {
  const root = document.documentElement;
  const companionURL = document.currentScript.dataset.companionSrc;
  const shouldShowIntro = !location.hash || location.hash === '#intro';
  if (shouldShowIntro) root.setAttribute('data-campus-entry', '');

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

    if (!shouldShowIntro) revealProfile();
    enter.addEventListener('click', () => {
      revealProfile();
      root.setAttribute('data-campus-entered', '');
      history.replaceState(history.state, '', '#profile');
      window.dispatchEvent(new Event('hashchange'));
      window.scrollTo(0, 0);
      document.getElementById('native-title').focus({ preventScroll: true });
    });
    window.addEventListener('hashchange', () => {
      if (!root.hasAttribute('data-campus-entry') || !location.hash || location.hash === '#intro') return;
      revealProfile();
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    });
  }, { once: true });
})();
