const pages = {
  profile: { en: 'Academic profile', zh: '学术简介', anchor: 'profile' },
  education: { en: 'Education', zh: '教育经历', anchor: 'education' },
  appointments: { en: 'Appointments', zh: '任职经历', anchor: 'cv-appointments' },
  research: { en: 'Research interests', zh: '研究方向', anchor: 'research' },
  projects: { en: 'Research projects', zh: '研究项目', anchor: 'research-projects' },
  publications: { en: 'Publications', zh: '出版物', anchor: 'publications' },
  portfolio: { en: 'Design portfolio', zh: '设计作品', anchor: 'portfolio' },
  teaching: { en: 'Teaching', zh: '教学', anchor: 'teaching' },
  awards: { en: 'Honors and service', zh: '获奖与学术服务', anchor: 'awards' },
  contact: { en: 'Contact', zh: '联系方式', anchor: 'contact' },
  news: { en: 'News', zh: '近期动态', anchor: 'news' },
};

const formerSiteOrigin = 'https://maaaakeeee.com';
const teachingRoles = {
  lead: { en: 'Lead instructor', zh: '主讲' },
  support: { en: 'Supporting instructor', zh: '辅讲' },
  lead_support: { en: 'Lead and supporting instruction', zh: '主讲 / 辅讲' },
};
const teachingLevels = {
  undergraduate: { en: 'Undergraduate', zh: '本科' },
  graduate: { en: 'Graduate', zh: '研究生' },
};

const topics = {
  profile: /\b(who|bio|biography|profile|affiliation|position|lecturer)\b|简介|介绍|是谁|履历|任职|在哪任教/i,
  education: /\b(education|studied|study|phd|degree|doctorate|exchange|graduate|background|university)\b|教育|学位|博士|硕士|本科|毕业|交流|学历/i,
  appointments: /\b(appointments?|posts?|director|lecturer|positions?)\b|任职|职务|讲师|副主任|就职/i,
  research: /\b(research|researches|focus|interests?|methods?|themes?)\b|研究方向|研究兴趣|研究领域|研究方法|研究什么|研究重点/i,
  projects: /\b(projects?|grants?|funding)\b|项目|课题|基金/i,
  publications: /\b(papers?|publications?|published|journals?|articles?|doi|conference|patents?)\b|论文|出版|期刊|发表|会议|专利/i,
  portfolio: /\b(design works?|portfolio|case stud(?:y|ies)|design projects?|prototypes?)\b|设计作品|设计项目|作品集|案例|原型/i,
  teaching: /\b(teaches?|teaching|taught|courses?|classes?|students?|curriculum)\b|教学|教过|课程|授课|上课|学生/i,
  awards: /\b(awards?|honou?rs?|reviewer|reviewing|service)\b|获奖|奖项|审稿|学术服务/i,
  contact: /\b(contact|e-?mail|collaborat(?:e|ion))\b|联系|邮箱|电邮|合作/i,
  news: /\b(news|updates?|activities|events?)\b|新闻|动态|活动/i,
};

const stopWords = new Set('a an and are as at be by can could did do does for from has have her how i in is it ke ma me of on or please she that the their this to was were what when where which who will with would you your'.split(' '));

const unknown = {
  en: 'I couldn’t find that information in Ke Ma’s published academic materials.',
  zh: '马可已公开的学术资料中没有这方面的信息。',
};

export function questionLanguage(question, fallback) {
  const han = (question.match(/\p{Script=Han}/gu) || []).length;
  const latin = (question.match(/\p{Script=Latin}/gu) || []).length;
  if (han && han * 4 >= latin) return 'zh';
  if (latin) return 'en';
  return fallback === 'zh' ? 'zh' : 'en';
}

export function unknownAnswer(locale) {
  return { answer: unknown[locale], sources: [] };
}

function localized(value, locale) {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map((item) => localized(item, locale)).filter(Boolean).join(' · ');
  if (value && typeof value === 'object') return localized(value[locale] || value.en || value.zh, locale);
  return '';
}

function safeLink(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function sourceUrl(entry, locale, base) {
  const original = entry.url ? new URL(entry.url) : null;
  if (original && original.origin !== base.origin && original.origin !== formerSiteOrigin) return original.href;
  const target = new URL(locale === 'zh' ? 'zh/' : 'en/', base);
  target.hash = entry.anchor;
  return target.href;
}

function localizeRecords(fields) {
  return Object.fromEntries(['en', 'zh'].map((locale) => [
    locale,
    [...new Set(fields.map((field) => localized(field, locale)).filter(Boolean))].join(' — '),
  ]));
}

function tokens(value) {
  const parts = (value.normalize('NFKC').toLowerCase().match(/[a-z0-9]+|\p{Script=Han}+/gu) || []);
  const words = new Set();
  for (const part of parts) {
    if (/^[a-z0-9]/.test(part)) {
      if (part.length > 1 && !stopWords.has(part)) words.add(part);
      continue;
    }
    const characters = [...part];
    for (let index = 1; index < characters.length; index += 1) {
      words.add(characters[index - 1] + characters[index]);
    }
  }
  return words;
}

export function makeKnowledge(content) {
  const entries = [];
  const add = (section, heading, fields, originalLink, anchor = pages[section].anchor) => {
    const text = localizeRecords(fields);
    if (!text.en && !text.zh) return;
    const title = localizeRecords([heading]);
    entries.push({
      id: String(entries.length + 1),
      section,
      title,
      text,
      url: safeLink(originalLink),
      anchor,
      headingTokens: tokens(title.en + ' ' + title.zh),
      detailTokens: tokens(text.en + ' ' + text.zh),
    });
  };

  const profile = content.profile || {};
  add('profile', profile.name, [
    profile.name, profile.role, profile.affiliation, profile.location, profile.hero?.focus,
    profile.bio, profile.hero?.education, profile.hero?.credentials, profile.intro,
  ], profile.source);
  add('contact', pages.contact, [profile.email], profile.source);
  for (const { label, url } of profile.links || []) {
    if (safeLink(url)) add('contact', label, [label], url);
  }

  for (const item of content.education || []) {
    const anchor = item.kind === 'exchange' ? 'cv-exchanges' : 'education';
    add('education', item.school, [item.school, item.title, item.period || item.date, item.unit, item.note || item.detail], item.source, anchor);
  }
  for (const item of content.cvAppointments || []) {
    const date = item.period || (item.current && item.startDate ? {
      en: `${item.startDate} to present`, zh: `${item.startDate} 至今`,
    } : item.startDate);
    add('appointments', item.title, [item.title, item.institution, item.unit, item.location, date, item.note]);
  }
  for (const item of content.research || []) {
    add('research', item.title, [item.title, item.text, item.tags], item.source);
  }
  for (const item of content.researchContexts || []) {
    add('research', item.title, [item.title, { en: 'Research question', zh: '研究问题' }, item.question]);
  }
  for (const item of content.projects || []) {
    const anchor = item.id ? 'research-project-' + item.id : undefined;
    add('projects', item.title, [item.title, item.year, item.text], item.source || item.url, anchor);
  }
  for (const item of content.publications || []) {
    const status = item.type === 'working' ? { en: 'Working paper', zh: '工作论文' } : item.type;
    const anchor = item.id ? 'paper-' + item.id : undefined;
    add('publications', item.title, [
      item.title, item.originalTitle, item.year, item.authors, item.venue, status, item.text,
    ], item.url || item.source, anchor);
  }
  for (const item of content.portfolio || []) {
    const anchor = item.id ? 'work-' + item.id : undefined;
    add('portfolio', item.title, [item.title, item.year, item.category, item.text, item.detail], item.source, anchor);
  }
  for (const item of content.teaching || []) {
    add('teaching', item.title, [item.title, item.term, item.text], item.source);
  }
  for (const term of content.teachingTerms || []) {
    for (const course of term.courses || []) {
      const weeks = course.weeks?.length ? {
        en: 'Teaching weeks ' + course.weeks.join(', '),
        zh: '教学周次 ' + course.weeks.join('、'),
      } : undefined;
      add('teaching', course.title, [
        course.title, term.title, teachingLevels[course.level], teachingRoles[course.role],
        course.code, course.groups, weeks,
      ], null, term.id ? 'teaching-' + term.id : undefined);
    }
  }
  for (const item of content.awards || []) {
    add('awards', item.title, [item.title, item.date, item.text], item.source);
  }
  for (const item of content.homepageZh?.news || []) {
    add('news', item.title || item.date, [
      item.title, item.date, item.event, item.role, item.venue, { en: item.textEn, zh: item.text },
    ], item.url);
  }

  const frequencies = new Map();
  for (const entry of entries) {
    for (const term of entry.detailTokens) frequencies.set(term, (frequencies.get(term) || 0) + 1);
  }

  return function search(question, locale, siteBase) {
    const base = new URL(siteBase);
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    const terms = [...tokens(question)];
    const sections = new Set(Object.keys(topics).filter((section) => topics[section].test(question)));
    const score = (entry) => {
      let total = sections.has(entry.section) ? 3 : 0;
      for (const term of terms) {
        if (!entry.detailTokens.has(term)) continue;
        const weight = 1 + Math.log((entries.length + 1) / (1 + (frequencies.get(term) || 0)));
        total += entry.headingTokens.has(term) ? weight * 2 : weight;
      }
      return total;
    };

    const candidates = entries.map((entry) => ({ entry, score: score(entry) }))
      .filter((item) => item.score >= 2)
      .sort((first, second) => second.score - first.score)
      .slice(0, 12);

    return candidates.map(({ entry }) => {
      const page = pages[entry.section];
      return {
        id: entry.id,
        title: entry.title[locale] || page[locale],
        evidence: (entry.text[locale] || entry.text.en || entry.text.zh).slice(0, 950),
        url: sourceUrl(entry, locale, base),
      };
    });
  };
}
