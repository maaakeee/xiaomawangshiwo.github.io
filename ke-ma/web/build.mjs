import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const web = path.dirname(fileURLToPath(import.meta.url));
const repository = path.dirname(web);
const origin = 'https://maaakeee.github.io';
const projectPath = '/xiaomawangshiwo.github.io';
const locales = ['en', 'zh'];
const navigation = [
  ['home', { en: 'Home', zh: '首页' }],
  ['about', { en: 'About', zh: '关于' }],
  ['research', { en: 'Research', zh: '研究' }],
  ['publications', { en: 'Publications', zh: '出版物' }],
  ['portfolio', { en: 'Portfolio', zh: '作品集' }],
  ['teaching', { en: 'Teaching', zh: '教学' }],
  ['contact', { en: 'Contact', zh: '联系' }],
];
const chineseNavigationOrder = ['home', 'research', 'publications', 'portfolio', 'teaching', 'about', 'contact'];
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const label = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.en ?? '';
const segmentPath = value => value.split('/').map(encodeURIComponent).join('/');
const safeExternal = value => /^https:\/\/|^http:\/\/|^mailto:/i.test(value ?? '') ? escape(value) : '';
const artifactId = value => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error(`Invalid content id: ${value}`);
  return value;
};
const typeNames = {
  journal: { en: 'Journal articles', zh: '期刊论文' },
  conference: { en: 'Conference papers', zh: '会议论文' },
  thesis: { en: 'Doctoral dissertation', zh: '博士论文' },
  patent: { en: 'Patents', zh: '专利' },
  working: { en: 'Working papers', zh: '工作论文' },
};
const questions = [
  { en: 'What does Ke Ma research?', zh: '马可的研究方向是什么？' },
  { en: 'Which papers should I start with?', zh: '有哪些代表性论文可以先读？' },
  { en: 'What design projects can I explore?', zh: '有哪些设计项目可以了解？' },
];

export async function buildSite({
  out = path.join(web, 'dist'),
  production = false,
  basePath = production ? projectPath : '',
  assistantEndpoint = '',
} = {}) {
  if (basePath && !/^\/[a-z0-9._/-]+$/i.test(basePath)) throw new Error('SITE_BASE_PATH must be a root-relative path');
  if (assistantEndpoint && !/^https:\/\/|^http:\/\/(?:localhost|127\.0\.0\.1)(?=[:/])/i.test(assistantEndpoint)) {
    throw new Error('ASSISTANT_ENDPOINT must use HTTPS or a local development server');
  }

  const data = JSON.parse(await readFile(path.join(web, 'content/site.json'), 'utf8'));
  const base = basePath.replace(/\/+$/, '');
  const canonical = publicPath => `${origin}${base || projectPath}${publicPath.slice(base.length)}`;
  const assets = new Set();
  const asset = value => {
    if (!/^(images|files)\/[^/]+$/.test(value) || /[\\\u0000]/.test(value) || value.endsWith('/..') || value.endsWith('/.')) {
      throw new Error(`Invalid public asset: ${value}`);
    }
    assets.add(value);
    return escape(`${base}/${segmentPath(value)}`);
  };
  const siteMark = asset('images/ke-ma-mark.svg');
  const url = (locale, page = 'home', id = '') =>
    `${base}/${locale === 'zh' ? 'zh/' : ''}${page === 'home' ? '' : `${page}/`}${id ? `${artifactId(id)}/` : ''}`;
  const chineseAnchor = (page, id) => id ? `work-${artifactId(id)}` : page === 'home' ? 'profile' : page;
  const chineseUrl = (anchor) => `${url('zh')}#${anchor}`;
  const publicationRows = (records, locale, heading = 'h3') => records.map(item => {
    const title = escape(label(item.title, locale));
    const link = safeExternal(locale === 'zh' ? item.url : item.url || item.source);
    const secondaryTitle = item.originalTitle && item.originalTitle !== label(item.title, locale)
      ? `<p class="original-title">${escape(item.originalTitle)}</p>` : '';
    return `<article class="publication" id="paper-${artifactId(item.id)}">
      <div class="publication-year">${escape(item.year ?? '')}</div>
      <div>
        <${heading}>${link ? `<a href="${link}">${title} <span class="outbound" aria-hidden="true">↗</span></a>` : title}</${heading}>
        ${secondaryTitle}<p class="byline">${escape(item.authors)}</p>
        <p class="venue">${escape(label(item.venue, locale))}</p>
      </div>
    </article>`;
  }).join('');

  const researchCards = (records, locale) => records.map(item => `<article class="research-card">
    <h3>${escape(label(item.title, locale))}</h3><p>${escape(label(item.text, locale))}</p>
    ${item.tags?.length ? `<ul class="tags">${item.tags.map(tag => `<li>${escape(label(tag, locale))}</li>`).join('')}</ul>` : ''}
  </article>`).join('');
  const timeline = (records, locale, heading = 'h3') => `<div class="timeline">${records.map(item => `<article${item.id ? ` id="${artifactId(item.id)}"` : ''}>
    <p class="time">${escape(item.date ?? item.term ?? item.year ?? '')}</p>
    <div><${heading}>${escape(label(item.school ?? item.title, locale))}</${heading}>
    <p>${escape(label(item.detail ?? item.text, locale))}</p></div>
  </article>`).join('')}</div>`;

  const text = (locale, en, zh) => locale === 'en' ? en : zh;
  const cvLink = (locale, language = locale) => `<a class="button secondary" href="${asset(data.profile.cv[language])}">${text(locale, language === 'en' ? 'CV · English' : 'CV · 中文', language === 'zh' ? '下载中文简历' : '下载英文简历')} <span aria-hidden="true">↗</span></a>`;
  const openAssistant = (locale, name, extra = '') => `<button type="button" class="button ${extra}" data-open-assistant><span class="assistant-mark" aria-hidden="true">✦</span> ${name || text(locale, 'Ask the assistant', '问学术助手')}</button>`;
  const sectionHead = (heading, destination = '', linkLabel = '') => `<div class="section-heading"><h2>${heading}</h2>${destination ? `<a href="${destination}" class="text-link">${linkLabel} <span aria-hidden="true">↗</span></a>` : ''}</div>`;
  const selectPapers = data.publications.filter(item => item.selected && item.type !== 'working').slice(0, 3);
  const papers = selectPapers.length ? selectPapers : data.publications.filter(item => item.type === 'journal').slice(0, 3);
  const featured = ['beverage-machine', 'oulin-screen', 'moonlit-mountains'];
  const chosenWorks = featured.map(id => data.portfolio.find(item => item.id === id)).filter(Boolean);
  const portfolioWorks = [...chosenWorks, ...data.portfolio.filter(item => !featured.includes(item.id))];

  function publicationDirectory(locale, groupHeading = 'h2', paperHeading = 'h3') {
    return `<div class="publication-tools">
        <label>${text(locale, 'Search publications', '搜索出版物')}<input type="search" data-publication-search placeholder="${text(locale, 'Title, author, year…', '标题、作者、年份…')}"></label>
        <label>${text(locale, 'Publication type', '类别')}<select data-publication-type><option value="">${text(locale, 'All types', '全部类别')}</option>${Object.entries(typeNames).map(([id, pair]) => `<option value="${id}">${pair[locale]}</option>`).join('')}</select></label>
      </div>
      <p class="empty-state" data-publication-empty hidden aria-live="polite">${text(locale, 'No publications match this search.', '没有符合条件的出版物。')}</p>
      ${Object.entries(typeNames).map(([type, pair]) => {
        const records = data.publications.filter(item => item.type === type);
        return records.length ? `<section class="inner-section publication-group" data-type="${type}" id="${type}"><${groupHeading}>${pair[locale]}</${groupHeading}><div class="publication-list">${publicationRows(records, locale, paperHeading)}</div></section>` : '';
      }).join('')}`;
  }

  const contactLinks = locale => `<ul class="contact-links">${data.profile.links.filter(link => safeExternal(link.url)).map(link => `<li><a href="${safeExternal(link.url)}">${escape(label(link.label, locale))} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>`;
  const chineseSection = (id, title, body) => `<section class="zh-profile-section zh-main-section" id="${id}" aria-labelledby="${id}-title">
    <h2 id="${id}-title">${title}</h2>
    ${body}
  </section>`;
  const workCards = (records, locale) => `<div class="work-list">${records.map(item => {
    const name = escape(label(item.title, locale));
    const category = [label(item.category, locale), item.year].filter(Boolean).join(' · ');
    return `<details class="work-preview" id="${chineseAnchor('portfolio', item.id)}" data-gallery>
      <summary>
        <span class="work-preview-image"><img src="${asset(item.images[0])}" alt="" loading="lazy" decoding="async"></span>
        <span class="work-preview-copy"><span class="work-preview-category">${escape(category)}</span><strong>${name}</strong><span>${escape(label(item.text, locale))}</span></span>
        <span class="work-preview-toggle" aria-hidden="true"></span>
      </summary>
      <div class="work-preview-details">
        ${projectGallery(item, locale, true)}
        ${locale === 'en' ? `<a class="text-link" href="${url(locale, 'portfolio', item.id)}">Open project page <span aria-hidden="true">↗</span></a>` : ''}
      </div>
    </details>`;
  }).join('')}</div>`;

  function homeHero(locale) {
    const name = escape(label(data.profile.name, locale));
    const destination = page => locale === 'zh' ? `#${page}` : url(locale, page);
    return `<section class="research-hero" id="profile" aria-labelledby="home-title">
      <div class="research-hero-copy">
        <p class="research-hero-identity"><strong>${name}</strong><span>${escape(label(data.profile.affiliation, locale))}</span></p>
        <h1 id="home-title">${text(locale, 'How do people adopt and keep using technology?', '<span class="research-hero-line">人们如何接受</span><span class="research-hero-line">并持续使用<span class="research-hero-phrase">交互产品？</span></span>')}</h1>
        <p class="research-hero-intro">${escape(label(data.profile.intro, locale))}</p>
        <div class="actions research-hero-actions">
          <a class="button primary" href="${destination('research')}">${text(locale, 'Explore my research', '查看研究')} <span aria-hidden="true">↓</span></a>
          <a class="button secondary" href="${destination('portfolio')}">${text(locale, 'View design projects', '查看设计项目')}</a>
          <a class="text-link" href="${destination('publications')}">${text(locale, 'Publications', '学术论文')} <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <figure class="research-hero-portrait">
        <img src="${asset(label(data.profile.photo, 'zh'))}" alt="${name}" width="960" height="1440" fetchpriority="high" decoding="async">
        <figcaption>${escape(label(data.profile.role, locale))}</figcaption>
      </figure>
    </section>`;
  }

  function chineseHome() {
    const news = [...data.homepageZh.news].sort((a, b) => b.date.localeCompare(a.date));
    return `<div class="wrap zh-profile-page">
      ${homeHero('zh')}
      ${chineseSection('research', '研究方向', `
        <div class="research-grid">${researchCards(data.research, 'zh')}</div>
        <section class="zh-subsection" id="projects"><h3>研究项目</h3>${timeline(data.projects, 'zh', 'h4')}</section>
      `)}
      ${chineseSection('publications', '出版物', publicationDirectory('zh', 'h3', 'h4'))}
      ${chineseSection('portfolio', '设计项目', workCards(portfolioWorks, 'zh'))}
      ${chineseSection('teaching', '教学', timeline(data.teaching, 'zh'))}
      ${chineseSection('about', '学术履历', `
        <div class="zh-bio">${data.homepageZh.introduction.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>
        <div class="actions zh-cv-links" id="cv">${cvLink('zh', 'zh')}${cvLink('zh', 'en')}</div>
        <section class="zh-subsection"><h3>教育与学术经历</h3>${timeline(data.education, 'zh', 'h4')}</section>
        ${data.awards.length ? `<section class="zh-subsection" id="awards"><h3>获奖与任职</h3>${timeline(data.awards, 'zh', 'h4')}</section>` : ''}
      `)}
      <section class="zh-profile-section" id="news" aria-labelledby="news-title">
        <h2 id="news-title">近期动态</h2>
        <ul class="zh-news">
          ${news.map(item => `<li><time datetime="${escape(item.date)}">${escape(item.date.replaceAll('-', '.'))}</time><a href="${safeExternal(item.url)}">${escape(item.text)}</a></li>`).join('')}
        </ul>
      </section>
      ${chineseSection('contact', '联系', `
        <p>如有研究交流或合作意向，欢迎通过<a href="mailto:${escape(data.profile.email)}">${escape(data.profile.email)}</a>联系我。</p>
        ${contactLinks('zh')}
      `)}
    </div>`;
  }

  const render = {
    home: locale => `<div class="wrap">${homeHero(locale)}</div>
    <section class="wrap page-section home-research">
      ${sectionHead(text(locale, 'Research', '研究方向'), url(locale, 'research'), text(locale, 'Explore research', '查看全部'))}
      <div class="research-grid">${researchCards(data.research, locale)}</div>
    </section>
    <section class="wrap page-section">
      ${sectionHead(text(locale, 'Selected publications', '精选论文'), url(locale, 'publications'), text(locale, 'All publications', '全部出版物'))}
      <div class="publication-list">${publicationRows(papers, locale)}</div>
    </section>
    <section class="wrap page-section">
      ${sectionHead(text(locale, 'Selected design work', '精选设计作品'), url(locale, 'portfolio'), text(locale, 'Full portfolio', '完整作品集'))}
      ${workCards(chosenWorks, locale)}
    </section>
    <section class="wrap assistant-band" aria-labelledby="assistant-intro">
      <div class="assistant-band-main"><span aria-hidden="true" class="assistant-glyph">✦</span><div><h2 id="assistant-intro">${text(locale, 'AI Academic Assistant', 'AI 学术助手')}</h2>
      <p>${text(locale, 'Ask about my research, papers, and design work.', '可以用自然语言了解我的研究、论文和设计作品。')}</p></div></div>
      <div class="quick-questions">${questions.map(question => `<button type="button" data-open-assistant data-question="${escape(question[locale])}">${escape(question[locale])}</button>`).join('')}</div>
      ${openAssistant(locale, text(locale, 'Start a question', '开始提问'), 'assistant-cta')}
    </section>`,
    about: locale => `<div class="wrap page-body">
      <div class="about-intro"><div><p class="affiliation"><span></span>${escape(label(data.profile.affiliation, locale))}</p>
        <h1>${text(locale, 'About Ke Ma', '关于马可')}</h1>
        <p class="lede">${escape(label(data.profile.bio, locale))}</p><div class="actions" id="cv">${cvLink(locale, 'en')}${cvLink(locale, 'zh')}</div></div>
        <img class="about-image" src="${asset(label(data.profile.photo, locale))}" alt="${escape(label(data.profile.name, locale))}" decoding="async">
      </div>
      <section class="inner-section"><h2>${text(locale, 'Education and academic experience', '教育与学术经历')}</h2>${timeline(data.education, locale)}</section>
      ${data.awards.length ? `<section class="inner-section" id="awards"><h2>${text(locale, 'Awards and appointments', '获奖与任职')}</h2>${timeline(data.awards, locale)}</section>` : ''}
    </div>`,
    research: locale => `<div class="wrap page-body">
      <h1>${text(locale, 'Research', '研究')}</h1>
      <p class="lede">${text(locale, 'I study how people experience and use technology, and how those insights can guide design.', '我关注人如何体验和使用技术，以及如何将这些研究发现用于设计。')}</p>
      <div class="research-grid inner-section">${researchCards(data.research, locale)}</div>
      <section class="inner-section" id="projects"><h2>${text(locale, 'Research projects', '研究项目')}</h2>${timeline(data.projects, locale)}</section>
    </div>`,
    publications: locale => `<div class="wrap page-body">
      <h1>${text(locale, 'Publications', '出版物')}</h1>
      ${publicationDirectory(locale)}
    </div>`,
    portfolio: locale => `<div class="wrap page-body">
      <h1>${text(locale, 'Portfolio', '作品集')}</h1>
      <p class="lede">${text(locale, 'Selected projects in product and interaction design.', '产品设计与交互设计项目。')}</p>
      <div class="inner-section">${workCards(portfolioWorks, locale)}</div>
    </div>`,
    teaching: locale => `<div class="wrap page-body">
      <h1>${text(locale, 'Teaching', '教学')}</h1>
      <p class="lede">${text(locale, 'Courses and teaching experience in design.', '设计课程与教学经历。')}</p>
      <section class="inner-section"><h2>${text(locale, 'Courses and teaching roles', '课程与教学职责')}</h2>${timeline(data.teaching, locale)}</section>
    </div>`,
    contact: locale => `<div class="wrap page-body">
      <h1>${text(locale, 'Contact', '联系')}</h1>
      <p class="lede">${text(locale, 'For questions about my work or potential research collaborations, please get in touch by email.', '如有研究交流或合作意向，欢迎通过邮件联系。')}</p>
      <div class="contact-panel"><h2>${escape(label(data.profile.name, locale))}</h2>
      <p>${escape(label(data.profile.affiliation, locale))}</p><a class="email" href="mailto:${escape(data.profile.email)}">${escape(data.profile.email)}</a></div>
      <section class="inner-section"><h2>${text(locale, 'Elsewhere', '学术平台')}</h2>
      ${contactLinks(locale)}</section>
    </div>`,
  };

  function projectGallery(item, locale, embedded = false) {
    const name = escape(label(item.title, locale));
    return `<figure class="project-gallery"><img data-gallery-main src="${asset(item.images[0])}" alt="${name}" ${embedded ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></figure>
      ${item.images.length > 1 ? `<div class="gallery-thumbs" aria-label="${text(locale, 'Project images', '项目图片')}">${item.images.map((image, index) => `<button type="button" data-image="${asset(image)}" aria-pressed="${index === 0}" aria-label="${text(locale, 'Show image', '查看图片')} ${index + 1}"><img src="${asset(image)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      <div class="project-details">${(item.detail ?? []).map(paragraph => `<p>${escape(label(paragraph, locale))}</p>`).join('')}</div>`;
  }

  function projectPage(item, locale) {
    const name = escape(label(item.title, locale));
    return `<div class="wrap page-body" data-gallery>
      <a class="text-link back-link" href="${url(locale, 'portfolio')}">← ${text(locale, 'Portfolio', '作品集')}</a>
      <p class="affiliation">${escape(label(item.category, locale))}${item.year ? ` · ${escape(item.year)}` : ''}</p>
      <h1>${name}</h1><p class="lede">${escape(label(item.text, locale))}</p>
      ${projectGallery(item, locale)}
    </div>`;
  }

  function shell(content, locale, page, detail, singlePage = false) {
    const siteName = label(data.profile.name, locale);
    const pageName = detail ? label(detail.title, locale) : label(navigation.find(([key]) => key === page)[1], locale);
    const title = page === 'home' ? siteName : `${pageName} · ${siteName}`;
    const currentPath = url(locale, page, detail?.id);
    const chinesePath = page === 'home' ? url('zh') : chineseUrl(chineseAnchor(page, detail?.id));
    const headerNavigation = singlePage ? chineseNavigationOrder.map(key => navigation.find(([id]) => id === key)) : navigation;
    const previewNotice = text(locale, 'Preview · Answers are matched to website content. AI responses will be available when the assistant is connected.', '预览模式 · 当前按网站资料匹配回答。接入服务后将启用 AI 回答。');
    return `<!doctype html>
<html lang="${locale === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escape(label(data.profile.intro, locale))}">
<meta name="theme-color" content="${locale === 'zh' ? '#ffffff' : '#f8f7f4'}">
${production ? '' : '<meta name="robots" content="noindex, nofollow">'}
<title>${escape(title)}</title>
<link rel="icon" href="${siteMark}" type="image/svg+xml" sizes="any">
<link rel="canonical" href="${canonical(currentPath)}">
<link rel="alternate" hreflang="en" href="${canonical(url('en', page, detail?.id))}">
<link rel="alternate" hreflang="zh-CN" href="${canonical(chinesePath)}">
<link rel="alternate" hreflang="x-default" href="${canonical(url('en', page, detail?.id))}">
<link rel="stylesheet" href="${base}/assets/site.css">
<link rel="stylesheet" href="${base}/assets/site-companion.css">
${locale === 'zh' ? `<link rel="stylesheet" href="${base}/assets/site-zh.css"><link rel="stylesheet" href="${base}/assets/site-zh-inner.css">` : ''}
<script type="module" src="${base}/assets/site.js"></script>
<script type="module" src="${base}/assets/site-companion.js"></script>
</head>
<body${locale === 'zh' ? ` class="site-zh${singlePage ? ' zh-home" data-single-page' : '"'}` : ''} data-assistant-endpoint="${escape(assistantEndpoint)}" data-site-base="${escape(base)}">
<a class="skip-link" href="#main">${text(locale, 'Skip to content', '跳转到正文')}</a>
<header class="site-header"><div class="wrap header-row">
<a class="logotype header-brand" href="${singlePage ? '#profile' : url(locale)}" aria-label="${escape(siteName)} · ${text(locale, 'Home', '首页')}"><img src="${siteMark}" width="32" height="32" alt=""><span>${escape(siteName)}${locale === 'en' ? '<span class="logotype-dot">.</span>' : ''}</span></a>
<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="website-nav">${text(locale, 'Menu', '菜单')}</button>
<nav class="website-nav" id="website-nav" aria-label="${text(locale, 'Main navigation', '主导航')}">
${headerNavigation.map(([key, pair]) => {
  const name = locale === 'zh' ? ({ home: '简介', about: '学术履历', portfolio: '设计项目' }[key] ?? pair.zh) : pair.en;
  const href = locale === 'en' ? url(locale, key) : singlePage ? `#${chineseAnchor(key)}` : chineseUrl(chineseAnchor(key));
  const current = key === page && (locale === 'en' || singlePage);
  return `<a href="${href}"${current ? ` aria-current="${singlePage ? 'location' : 'page'}"` : ''}>${name}</a>`;
}).join('')}
</nav>
<div class="header-actions">
${locale === 'zh' ? '<button type="button" class="zh-ask-link" data-open-assistant>学术助手</button>' : `<a class="language" href="${chinesePath}" lang="zh-CN" aria-label="Switch to Simplified Chinese"><span class="active-language">EN</span><span aria-hidden="true">/</span><span>中文</span></a>`}
</div></div></header>
<main id="main">${content}</main>
${locale === 'zh'
  ? `<footer class="site-footer"><div class="wrap footer-row"><span>© ${new Date().getUTCFullYear()} ${escape(siteName)}</span><a href="mailto:${escape(data.profile.email)}">${escape(data.profile.email)}</a></div></footer>`
  : `<footer class="site-footer"><div class="wrap footer-row"><div><a class="logotype" href="${url(locale)}">${escape(siteName)}<span class="logotype-dot">.</span></a><p>${escape(label(data.profile.affiliation, locale))}</p></div>
<div><a href="mailto:${escape(data.profile.email)}">${escape(data.profile.email)}</a><p>© ${new Date().getUTCFullYear()} ${escape(siteName)}</p></div></div></footer>`}
${page !== 'home' && locale === 'en' ? openAssistant(locale, 'Ask Ke Ma’s AI', 'floating-assistant') : ''}
<aside class="site-companion" data-companion aria-label="${text(locale, 'Interactive M', 'M 互动挂件')}" hidden>
  <button type="button" class="companion-piece" data-companion-piece aria-label="${text(locale, 'Interact with M', '与 M 挂件互动')}" aria-describedby="companion-instructions">
    <span class="companion-face" aria-hidden="true"><span class="companion-eyes"><span></span><span></span></span></span>
  </button>
  <details class="companion-dock" data-companion-dock>
    <summary>${text(locale, 'Play', '互动')}</summary>
    <div class="companion-controls">
      <p id="companion-instructions">${text(locale, 'Drag and release to toss. Hold still to rest, then tap to wake. Double-tap M, then tap a free spot to place it. Use the arrow keys to move, H to say hello, T to toss, P to pause, and R to reset.', '拖动并松手可抛出，按住不动可休息，轻点唤醒。双击 M 后可点空白处放置。键盘可用方向键移动，H 打招呼，T 抛出，P 暂停，R 归位。')}</p>
      <div class="companion-actions">
        <button type="button" data-companion-toss>${text(locale, 'Toss', '轻抛')}</button>
        <button type="button" data-companion-style>${text(locale, 'Change finish', '换外观')}</button>
        <button type="button" data-companion-pause>${text(locale, 'Rest', '休息')}</button>
        <button type="button" data-companion-reset>${text(locale, 'Reset', '归位')}</button>
        <button type="button" class="companion-sound" data-companion-sound aria-pressed="true" aria-label="${text(locale, 'Companion sounds', '挂件音效')}">${text(locale, 'Sound on', '音效已开')}</button>
      </div>
    </div>
  </details>
  <p class="visually-hidden" data-companion-status role="status"></p>
</aside>
<dialog class="assistant-dialog" aria-labelledby="assistant-title">
  <div class="dialog-header"><div><span class="assistant-mark" aria-hidden="true">✦</span> <h2 id="assistant-title">${text(locale, 'AI Academic Assistant', 'AI 学术助手')}</h2></div><button type="button" data-close-dialog aria-label="${text(locale, 'Close', '关闭')}">×</button></div>
  <div class="dialog-content">
    <p class="dialog-notice">${assistantEndpoint ? text(locale, 'Ask about Ke Ma using the public information on this site.', '根据网站公开资料了解马可。') : previewNotice}</p>
    <div class="quick-questions dialog-questions">${questions.map(question => `<button type="button" data-question="${escape(question[locale])}">${escape(question[locale])}</button>`).join('')}</div>
    <div class="conversation" role="log" aria-live="polite" aria-label="${text(locale, 'Conversation', '对话')}"></div>
  </div>
  <form class="assistant-form"><label class="visually-hidden" for="assistant-input">${text(locale, 'Your question', '你的问题')}</label>
  <input id="assistant-input" name="question" maxlength="500" required autocomplete="off" placeholder="${text(locale, 'Ask a question…', '输入你的问题…')}">
  <button type="submit" class="button primary">${text(locale, 'Send', '发送')}</button></form>
</dialog>
</body></html>`;
  }

  const sitePaths = [];
  const writePage = async (publicPath, content) => {
    const relative = publicPath.slice(base.length).replace(/^\//, '');
    const directory = path.join(out, relative);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, 'index.html'), content);
  };
  for (const [key] of navigation) {
    const publicPath = url('en', key);
    await writePage(publicPath, shell(render[key]('en'), 'en', key));
    sitePaths.push(publicPath);
  }
  for (const item of data.portfolio) {
    const publicPath = url('en', 'portfolio', item.id);
    await writePage(publicPath, shell(projectPage(item, 'en'), 'en', 'portfolio', item));
    sitePaths.push(publicPath);
  }
  await writePage(url('zh'), shell(chineseHome(), 'zh', 'home', undefined, true));
  sitePaths.push(url('zh'));

  const redirects = {
    'projects/': chineseUrl('projects'), 'terms/': chineseUrl('teaching'),
    'cv/': chineseUrl('cv'), 'awards/': chineseUrl('awards'),
    'markdown/': url('en'), 'md/': url('en'), 'sitemap/': `${base}/sitemap.xml`,
  };
  for (const [key] of navigation) {
    if (key !== 'home') redirects[`zh/${key}/`] = chineseUrl(chineseAnchor(key));
  }
  for (const item of data.portfolio) {
    const destination = chineseUrl(chineseAnchor('portfolio', item.id));
    redirects[`zh/portfolio/${artifactId(item.id)}/`] = destination;
    if (/^portfolio\/portfolio-\d+\/$/.test(item.legacyPath ?? '')) {
      redirects[item.legacyPath] = destination;
    }
  }
  for (const [previous, target] of Object.entries(redirects)) {
    const toChinese = target.startsWith(url('zh'));
    const navigation = toChinese
      ? `<script>const next=new URL(${JSON.stringify(target)},location.origin);if(/^#[a-z0-9]+(?:-[a-z0-9]+)*$/.test(location.hash))next.hash=location.hash;location.replace(next);</script><noscript><meta http-equiv="refresh" content="0;url=${escape(target)}"></noscript>`
      : `<meta http-equiv="refresh" content="0;url=${escape(target)}">`;
    await writePage(`${base}/${previous}`, `<!doctype html><html lang="${toChinese ? 'zh-CN' : 'en'}"><meta charset="utf-8"><title>${toChinese ? '页面已移动' : 'Page moved'}</title>${navigation}<link rel="canonical" href="${escape(canonical(target.split('#')[0]))}"><p><a href="${escape(target)}">${toChinese ? '继续访问' : 'Continue'}</a></p></html>`);
  }

  for (const file of assets) {
    await mkdir(path.join(out, path.dirname(file)), { recursive: true });
    await copyFile(path.join(repository, file), path.join(out, file));
  }
  await mkdir(path.join(out, 'assets'), { recursive: true });
  await copyFile(path.join(web, 'client/site.css'), path.join(out, 'assets/site.css'));
  for (const stylesheet of ['site-zh.css', 'site-zh-inner.css']) {
    await copyFile(path.join(web, 'client', stylesheet), path.join(out, 'assets', stylesheet));
  }
  await copyFile(path.join(web, 'client/site.js'), path.join(out, 'assets/site.js'));
  for (const file of ['site-companion.css', 'site-companion.js', 'companion-sound.js']) {
    await copyFile(path.join(web, 'client', file), path.join(out, 'assets', file));
  }
  await writeFile(path.join(out, 'assets/content.json'), JSON.stringify(data));
  await writeFile(path.join(out, '.nojekyll'), '');
  await writeFile(path.join(out, 'robots.txt'), production
    ? `User-agent: *\nAllow: /\nSitemap: ${canonical(`${base}/sitemap.xml`)}\n` : 'User-agent: *\nDisallow: /\n');
  await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitePaths.map(publicPath => `<url><loc>${canonical(publicPath)}</loc></url>`).join('')}</urlset>`);
  for (const locale of locales) {
    const mark = locale === 'en' ? 'Page not found' : '找不到这个页面';
    const markup = shell(`<div class="wrap page-body"><h1>${mark}</h1><a class="button secondary" href="${url(locale)}">${text(locale, 'Return home', '返回首页')}</a></div>`, locale, 'home');
    const directory = path.join(out, locale === 'zh' ? 'zh' : '');
    await writeFile(path.join(directory, '404.html'), markup);
  }
  console.log(`Built ${sitePaths.length} pages and ${assets.size} assets in ${out}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildSite({
    out: process.env.SITE_OUTPUT ? path.resolve(process.env.SITE_OUTPUT) : undefined,
    production: process.env.SITE_PRODUCTION === 'true',
    basePath: process.env.SITE_BASE_PATH,
    assistantEndpoint: process.env.ASSISTANT_ENDPOINT,
  });
}
