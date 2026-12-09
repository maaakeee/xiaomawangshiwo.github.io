const pageLanguage = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
const text = (locale, en, zh) => locale === 'zh' ? zh : en;
const label = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.en ?? '';
const base = (document.body.dataset.siteBase ?? '').replace(/\/+$/, '');
const endpoint = document.body.dataset.assistantEndpoint;
const singlePage = document.body.hasAttribute('data-single-page');
const nativeProfile = Boolean(document.querySelector('[data-profile-site]'));
function topicUrl(locale, route, fragment = '') {
  if (nativeProfile) {
    const pathname = locale === pageLanguage ? location.pathname : `${base}/${locale}/`;
    return `${pathname}#${fragment || (route === 'about' ? 'profile' : route)}`;
  }
  if (locale === 'zh') return `${base}/zh/#${fragment || route}`;
  return `${base}/${route}/${fragment ? '#' + fragment : ''}`;
}

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.website-nav');
function toggleMenu(open) {
  nav.dataset.collapsed = String(!open);
  menu.setAttribute('aria-expanded', String(open));
}

if (menu && nav) {
  toggleMenu(false);
  menu.addEventListener('click', () => {
    toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
  });
}

function followsLink(event) {
  return !event.defaultPrevented && event.button === 0 && !event.metaKey
    && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

const search = document.querySelector('[data-publication-search]');
const type = document.querySelector('[data-publication-type]');
if (search && type) {
  const groups = [...document.querySelectorAll('.publication-group')];
  const empty = document.querySelector('[data-publication-empty]');
  const normalize = value => value.trim().toLowerCase().normalize('NFKC');
  function updatePapers() {
    const query = normalize(search.value);
    let total = 0;
    for (const group of groups) {
      let count = 0;
      for (const paper of group.querySelectorAll('.publication')) {
        const match = (!type.value || type.value === group.dataset.type)
          && normalize(paper.textContent).includes(query);
        paper.hidden = !match;
        if (match) count += 1;
      }
      group.hidden = count === 0;
      total += count;
    }
    empty.hidden = total > 0;
  }
  search.addEventListener('input', updatePapers);
  type.addEventListener('change', updatePapers);
}

const galleries = [...document.querySelectorAll('[data-gallery]')];
if (!galleries.length && document.querySelector('[data-gallery-main]')) galleries.push(document);
for (const root of galleries) {
  const gallery = root.querySelector('[data-gallery-main]');
  if (!gallery) continue;
  const thumbs = [...root.querySelectorAll('[data-image]')];
  for (const button of thumbs) {
    button.addEventListener('click', () => {
      gallery.src = button.dataset.image;
      for (const thumb of thumbs) thumb.setAttribute('aria-pressed', String(thumb === button));
    });
  }
}

if (singlePage && nav) {
  const header = document.querySelector('.site-header');
  const entries = [...nav.querySelectorAll('a[href^="#"]')].flatMap(link => {
    const section = document.getElementById(link.hash.slice(1));
    return section ? [{ link, section }] : [];
  });
  let current;
  let scheduled = false;

  function markCurrent(entry) {
    if (!entry || entry === current) return;
    for (const item of entries) {
      if (item === entry) item.link.setAttribute('aria-current', 'location');
      else item.link.removeAttribute('aria-current');
    }
    current = entry;
  }

  function fragmentTarget(hash) {
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch {
      return null;
    }
  }

  function revealTarget(target) {
    if (target.matches('details[id^="work-"]:not([open])')) {
      target.open = true;
      return true;
    }
    if (search && type && target.closest('.publication[hidden], .publication-group[hidden]')) {
      search.value = '';
      type.value = '';
      search.dispatchEvent(new Event('input'));
      return true;
    }
    return false;
  }

  function markVisible() {
    scheduled = false;
    const headerEdge = header?.getBoundingClientRect().bottom ?? 0;
    const pageBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const visible = pageBottom
      ? entries.at(-1)
      : entries.findLast(({ section }) => section.getBoundingClientRect().top <= headerEdge + 26);
    markCurrent(visible ?? entries[0]);
  }

  function handleHash() {
    const target = fragmentTarget(location.hash);
    if (!target) {
      markVisible();
      return;
    }
    const revealed = revealTarget(target);
    markCurrent(entries.find(({ section }) => section.contains(target)));
    if (revealed) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href*="#"]');
    if (!link || !followsLink(event)) return;
    if (link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return;
    if (menu && nav.contains(link)) toggleMenu(false);
    const target = fragmentTarget(link.hash);
    if (target) revealTarget(target);
  });
  window.addEventListener('hashchange', handleHash);
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(markVisible);
  }, { passive: true });
  handleHash();
}

let contentPromise;
function previewContent() {
  contentPromise ??= fetch(`${base}/assets/content.json`).then(response => {
    if (!response.ok) throw new Error('content_unavailable');
    return response.json();
  }).catch(error => {
    contentPromise = undefined;
    throw error;
  });
  return contentPromise;
}

function previewTopic(question) {
  const rules = [
    ['publications', /\b(paper|papers|publications?|articles?|journals?|doi|patents?|conference)\b|论文|文献|期刊|发表|出版|专利|成果/iu],
    ['portfolio', /\b(design work|designs?|portfolio|stove|lamp|beverage|drawing|product design)\b|作品|案例|饮料|环保灶|瓷灯|绘图|设计项目/iu],
    ['teaching', /\b(teach\w*|courses?|lecture|workshop|class)\b|教学|课程|助教|工作坊/iu],
    ['research', /\b(research|interests?|methods?|hci|aging|older adults|projects?)\b|研究|方向|课题|适老|老年|方法|人机交互/iu],
    ['about', /\b(education|biography|background|phd|degree|university|milan|milano|career|study|cv)\b|学历|履历|背景|博士|就读|学校|米兰|经历|简历/iu],
    ['contact', /\b(email|contact|collaborat\w*)\b|联系|邮件|邮箱|合作/iu],
  ];
  return rules.find(([, match]) => match.test(question))?.[0];
}

function previewAnswer(data, question, locale) {
  const topic = previewTopic(question);
  const sourceLocale = singlePage ? 'zh' : locale;
  const name = label(data.profile.name, locale);
  const here = (label, path) => ({ label, url: path });
  const row = item => `• ${label(item.title, locale)}`;
  const rows = items => items.map(row).join('\n');
  if (topic === 'research') {
    return {
      answer: data.research.map(item => `• ${label(item.title, locale)} — ${label(item.text, locale)}`).join('\n'),
      sources: [here(text(locale, 'Research', '研究'), topicUrl(sourceLocale, 'research'))],
    };
  }
  if (topic === 'publications') {
    const patents = /\bpatents?\b|专利/iu.test(question);
    const items = data.publications.filter(item => patents ? item.type === 'patent' : item.selected).slice(0, 3);
    return {
      answer: items.map(item => `${row(item)} (${item.venue}${item.year ? `, ${item.year}` : ''})`).join('\n'),
      sources: items.map(item => {
        const paper = topicUrl(sourceLocale, 'publications', `paper-${item.id}`);
        return here(label(item.title, locale), sourceLocale === 'zh' ? paper : item.url || paper);
      }),
    };
  }
  if (topic === 'portfolio') {
    const selections = data.portfolio.filter(item => item.selected);
    const examples = (selections.length ? selections : data.portfolio).slice(0, 3);
    return {
      answer: rows(examples),
      sources: examples.map(item => {
        const project = nativeProfile || sourceLocale === 'zh'
          ? topicUrl(sourceLocale, 'portfolio', `work-${item.id}`)
          : `${topicUrl('en', 'portfolio')}${item.id}/`;
        return here(label(item.title, locale), project);
      }),
    };
  }
  if (topic === 'teaching') {
    return {
      answer: data.teaching.map(item => `${row(item)} — ${label(item.text, locale)}`).join('\n'),
      sources: [here(text(locale, 'Teaching', '教学'), topicUrl(sourceLocale, 'teaching'))],
    };
  }
  if (topic === 'about') {
    return {
      answer: label(data.profile.bio, locale),
      sources: [here(text(locale, 'Academic profile and CV', '学术履历与简历'), topicUrl(sourceLocale, 'about'))],
    };
  }
  if (topic === 'contact') {
    return {
      answer: text(locale, `You can contact ${name} at ${data.profile.email}.`, `可以通过 ${data.profile.email} 联系${name}。`),
      sources: [here(text(locale, 'Contact', '联系'), topicUrl(sourceLocale, 'contact'))],
    };
  }
  return { answer: text(locale, 'The materials on this website do not provide an answer to that question.', '网站资料中没有提供这个问题的答案。'), sources: [] };
}

function conversationReply(question, locale) {
  const phrase = question.normalize('NFKC').trim().toLowerCase()
    .replaceAll('’', "'").replace(/[!?.。！？~～…]+$/u, '').trim();
  const introduction = text(locale,
    'I’m the AI Academic Assistant for Ke Ma’s website.',
    '我是马可个人主页的 AI 学术助手。');
  const capabilities = endpoint
    ? text(locale,
      'Ask me a general question, or ask about Ke Ma’s research, papers, design projects, teaching, and contact information.',
      '可以问我通用问题，也可以查询马可的研究、论文、设计项目、教学和联系信息。')
    : text(locale,
      'I can help you find Ke Ma’s research, papers, design projects, teaching, and contact information.',
      '我可以帮你了解马可的研究方向、论文、设计项目和教学，也可以帮你找到她的联系方式。');

  if (/^(?:你好(?:呀|啊)?|您好|嗨|哈喽|早上好|下午好|晚上好|(?:hi|hello|hey)(?: there)?|good (?:morning|afternoon|evening))$/u.test(phrase)) {
    return text(locale, 'Hello! ', '你好！') + introduction + text(locale, ' How can I help?', '有什么想了解的吗？');
  }
  if (/^(?:你叫什么(?:名字)?|你是谁|你的名字(?:是什么)?|介绍一下你自己|请?自我介绍(?:一下)?|who are you|what(?: is|'s) your name|introduce yourself)$/u.test(phrase)) {
    return introduction + text(locale, ' ', '') + capabilities;
  }
  if (/^(?:你(?:能|可以)(?:做什么|回答什么(?:问题)?|帮我什么|帮我做什么)|你会做什么|what can you (?:do|answer|help (?:me )?with)|what (?:questions|topics) can you answer)$/u.test(phrase)) {
    return capabilities;
  }
}

async function ask(question, locale, history) {
  const reply = conversationReply(question, locale);
  if (reply) return { answer: reply, sources: [] };
  if (!endpoint) return previewAnswer(await previewContent(), question, locale);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, locale, history }),
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 429) throw new Error('quota_exceeded');
  if (!response.ok) throw new Error('assistant_unavailable');
  const payload = await response.json();
  if (typeof payload.answer !== 'string' || !Array.isArray(payload.sources)) throw new Error('invalid_answer');
  return payload;
}

const dialog = document.querySelector('.assistant-dialog');
if (dialog) {
  const form = dialog.querySelector('form');
  const input = form.elements.question;
  const send = form.querySelector('button');
  const conversation = dialog.querySelector('.conversation');
  const historyPane = dialog.querySelector('.dialog-content');
  const history = [];
  let pending = false;

  function showMessage(text, className, sources = []) {
    const message = document.createElement('div');
    message.className = `message ${className}`;
    message.textContent = text;
    const lines = document.createElement('ul');
    for (const source of sources) {
      if (!source || typeof source.url !== 'string' || typeof source.label !== 'string') continue;
      const link = new URL(source.url, location.href);
      if (!['https:', 'http:'].includes(link.protocol)) continue;
      const item = document.createElement('li');
      const anchor = document.createElement('a');
      anchor.href = link.href;
      anchor.textContent = source.label;
      if (nativeProfile && link.origin === location.origin && [`${base}/`, `${base}/zh/`, `${base}/en/`].includes(link.pathname)) {
        anchor.dataset.profileTransition = '';
      }
      if (link.origin === location.origin && link.pathname === location.pathname && link.hash) {
        anchor.addEventListener('click', event => {
          if (followsLink(event)) dialog.close();
        });
      }
      item.append(anchor);
      lines.append(item);
    }
    if (lines.childElementCount) message.append(lines);
    conversation.append(message);
    historyPane.scrollTop = historyPane.scrollHeight;
    return message;
  }

  async function submit(question) {
    if (!question || pending || question.length > 500) return;
    const locale = /\p{Script=Han}/u.test(question) ? 'zh' : 'en';
    pending = true;
    input.value = '';
    send.disabled = true;
    showMessage(question, 'question');
    const waitingText = endpoint
      ? text(locale, 'Thinking…', '正在思考…')
      : text(locale, 'Looking up website sources…', '正在查找网站资料…');
    const waiting = showMessage(waitingText, 'waiting');
    try {
      const result = await ask(question, locale, history);
      history.push(
        { role: 'user', content: question },
        { role: 'assistant', content: [...result.answer].slice(0, 700).join('') },
      );
      if (history.length > 4) history.splice(0, 2);
      waiting.remove();
      showMessage(result.answer, 'answer', result.sources);
    } catch (error) {
      waiting.remove();
      showMessage(error.message === 'quota_exceeded'
        ? text(locale, 'The assistant has reached its request limit. Please try again later.', '学术助手已达到请求限额，请稍后再试。')
        : text(locale, 'The assistant is temporarily unavailable. You can still browse the website.', '学术助手暂时无法回答，仍可浏览网站资料。'), 'answer');
    } finally {
      pending = false;
      send.disabled = false;
    }
  }

  for (const trigger of document.querySelectorAll('[data-open-assistant]')) {
    trigger.addEventListener('click', () => {
      if (!dialog.open) dialog.showModal();
      if (trigger.dataset.question) submit(trigger.dataset.question);
      input.focus();
    });
  }
  for (const button of dialog.querySelectorAll('[data-question]')) {
    button.addEventListener('click', () => submit(button.dataset.question));
  }
  dialog.querySelector('[data-close-dialog]').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', event => {
    event.preventDefault();
    submit(input.value.trim());
  });
}
