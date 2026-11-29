const trigger = document.querySelector('[data-site-search-open]');
const dialog = document.querySelector('#native-site-search');

function normalize(value) {
  return value.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

if (trigger && typeof dialog?.showModal === 'function') {
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('[data-site-search-results]');
  const empty = dialog.querySelector('[data-site-search-empty]');
  const template = dialog.querySelector('[data-site-search-index]');
  const index = Array.from(template.content.querySelectorAll('a'), entry => {
    const title = entry.textContent.trim();
    return {
      title,
      titleTerms: normalize(title),
      terms: normalize(`${title} ${entry.dataset.terms}`),
      href: entry.getAttribute('href'),
      kind: entry.dataset.kind,
      year: entry.dataset.year,
      page: entry.hasAttribute('data-page'),
    };
  });

  function render() {
    const query = normalize(input.value);
    const words = query.split(' ');
    const matches = query
      ? index.filter(entry => words.every(word => entry.terms.includes(word)))
      : index.filter(entry => entry.page);

    if (query) {
      const rank = entry => {
        if (entry.titleTerms === query) return 3;
        if (entry.titleTerms.includes(query)) return 2;
        if (words.every(word => entry.titleTerms.includes(word))) return 1;
        return 0;
      };
      matches.sort((a, b) => rank(b) - rank(a));
    }

    const items = matches.slice(0, 20).map(entry => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      const title = document.createElement('span');
      const meta = document.createElement('small');
      link.href = entry.href;
      title.textContent = entry.title;
      meta.textContent = entry.year ? `${entry.kind} · ${entry.year}` : entry.kind;
      link.append(title, meta);
      item.append(link);
      return item;
    });
    results.replaceChildren(...items);
    results.scrollTop = 0;
    empty.hidden = matches.length > 0;
  }

  function open() {
    if (dialog.open) return;
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }

  trigger.hidden = false;
  trigger.addEventListener('click', open);
  input.addEventListener('input', render);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      results.querySelector('a')?.click();
    } else if (event.key === 'ArrowDown') {
      const first = results.querySelector('a');
      if (!first) return;
      event.preventDefault();
      first.focus();
    }
  });
  results.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

    const target = document.getElementById(link.hash.slice(1));
    if (target?.matches('details')) target.open = true;
    if (target?.matches('.native-publication') && target.hidden) {
      const publicationFilter = document.querySelector('[data-native-publication-search]');
      if (publicationFilter) {
        publicationFilter.value = '';
        publicationFilter.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    dialog.close();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    dialog.close();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    if (document.querySelector('dialog[open]') && !dialog.open) return;
    event.preventDefault();
    open();
  });
}
