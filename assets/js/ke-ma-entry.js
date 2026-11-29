(() => {
  const root = document.documentElement;
  const companionURL = document.currentScript.dataset.companionSrc;
  root.setAttribute('data-campus-entry', '');

  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('[data-campus-intro]');
    const enter = intro.querySelector('[data-campus-enter]');
    let companion;
    function loadCompanion() {
      companion ??= import(companionURL).catch(() => {});
    }
    function showIntro() {
      for (const dialog of document.querySelectorAll('[data-profile-site] dialog[open]')) dialog.close();
      root.removeAttribute('data-campus-entered');
      root.setAttribute('data-campus-entry', '');
      intro.hidden = false;
      window.scrollTo(0, 0);
    }

    enter.addEventListener('click', () => {
      const id = location.hash.slice(1);
      const requested = id && id !== intro.id ? document.getElementById(id) : null;
      const destination = requested ?? document.getElementById('profile');
      const fragment = `#${destination.id}`;

      root.removeAttribute('data-campus-entry');
      root.setAttribute('data-campus-entered', '');
      intro.hidden = true;
      if (location.hash !== fragment) history.replaceState(history.state, '', fragment);
      loadCompanion();
      window.dispatchEvent(new Event('hashchange'));

      destination.scrollIntoView({ block: 'start', behavior: 'instant' });
      const focusTarget = destination.querySelector('h1, h2, h3, h4') ?? destination;
      if (!focusTarget.hasAttribute('tabindex')) {
        focusTarget.tabIndex = -1;
        focusTarget.addEventListener('blur', () => focusTarget.removeAttribute('tabindex'), { once: true });
      }
      focusTarget.focus({ preventScroll: true });
    });
    window.addEventListener('hashchange', () => {
      if (location.hash === '#intro') showIntro();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) showIntro();
    });
  }, { once: true });
})();
