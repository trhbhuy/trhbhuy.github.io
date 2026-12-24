export interface LocaleMessages {
  common: {
    all: string;
    copyToClipboard: string;
  };
  navigation: {
    openMainMenu: string;
    skipToContent: string;
    backToTop: string;
  };
  search: {
    open: string;
    placeholder: string;
    noResults: string;
    error: string;
    kinds: Record<'page' | 'pdf' | 'news' | 'publication', string>;
  };
  theme: {
    system: string;
    light: string;
    dark: string;
    currentTheme: string;
    darkMode: string;
  };
  profile: {
    email: string;
    location: string;
    workAddress: string;
    click: string;
    googleMap: string;
    send: string;
    sendEmail: string;
    researchInterests: string;
    like: string;
    liked: string;
    thanks: string;
  };
  home: {
    about: string;
    news: string;
    selectedPublications: string;
    viewAll: string;
    researchAreas: string;
    experience: string;
    academic: string;
    industry: string;
    education: string;
    thesis: string;
    supervisor: string;
  };
  publications: {
    searchPlaceholder: string;
    filters: string;
    year: string;
    type: string;
    noResults: string;
    bibtex: string;
    code: string;
    paper: string;
    papers: string;
    of: string;
    clearFilters: string;
    allTopics: string;
    allTypes: string;
    allYears: string;
    downloadBibtex: string;
    googleScholar: string;
    freePdf: string;
    pdf: string;
    publisherPage: string;
    perYear: string;
    typeLabels: Record<string, string>;
  };
}

const en: LocaleMessages = {
  common: {
    all: 'All',
    copyToClipboard: 'Copy to clipboard',
  },
  navigation: {
    openMainMenu: 'Open main menu',
    skipToContent: 'Skip to content',
    backToTop: 'Back to top',
  },
  search: {
    open: 'Search this site',
    placeholder: 'Search papers, news and CV',
    noResults: 'Nothing found. Try fewer or shorter words.',
    error: 'The search could not be loaded. Reload the page and try again.',
    kinds: { page: 'Page', pdf: 'PDF', news: 'News', publication: 'Publication' },
  },
  theme: {
    system: 'System',
    light: 'Light',
    dark: 'Dark',
    currentTheme: 'Current theme',
    darkMode: 'Dark mode',
  },
  profile: {
    email: 'Email',
    location: 'Location',
    workAddress: 'Work Address',
    click: 'Click',
    googleMap: 'Google Map',
    send: 'Send',
    sendEmail: 'Send Email',
    researchInterests: 'Research Interests',
    like: 'Like',
    liked: 'Liked',
    thanks: 'Thanks!',
  },
  home: {
    about: 'About',
    news: 'News',
    selectedPublications: 'Selected Publications',
    viewAll: 'View All',
    researchAreas: 'Research',
    experience: 'Experience',
    academic: 'Academic',
    industry: 'Industry',
    education: 'Education',
    thesis: 'Thesis',
    supervisor: 'Supervisor',
  },
  publications: {
    searchPlaceholder: 'Search titles, authors, journals',
    filters: 'Filters',
    year: 'Year',
    type: 'Type',
    noResults: 'No publications found matching your criteria.',
    bibtex: 'BibTeX',
    code: 'Code',
    paper: 'paper',
    papers: 'papers',
    of: 'of',
    clearFilters: 'Clear filters',
    allTopics: 'All topics',
    allTypes: 'All types',
    allYears: 'All years',
    downloadBibtex: 'Download BibTeX',
    googleScholar: 'Google Scholar',
    freePdf: 'Free PDF',
    pdf: 'PDF',
    publisherPage: 'Publisher page',
    perYear: 'Publications per year',
    typeLabels: {
      journal: 'Journal',
      conference: 'Conference',
      workshop: 'Workshop',
      'book-chapter': 'Book chapter',
      book: 'Book',
      preprint: 'Preprint',
      thesis: 'Thesis',
      'technical-report': 'Technical report',
      patent: 'Patent',
    },
  },
};

const zh: LocaleMessages = {
  common: {
    all: '全部',
    copyToClipboard: '复制到剪贴板',
  },
  navigation: {
    openMainMenu: '打开主菜单',
    skipToContent: '跳到正文',
    backToTop: '返回顶部',
  },
  search: {
    open: '搜索本站',
    placeholder: '搜索论文、新闻和简历',
    noResults: '没有找到结果，请尝试更少或更短的关键词。',
    error: '搜索加载失败，请刷新页面后重试。',
    kinds: { page: '页面', pdf: 'PDF', news: '新闻', publication: '论文' },
  },
  theme: {
    system: '跟随系统',
    light: '浅色',
    dark: '深色',
    currentTheme: '当前主题',
    darkMode: '深色模式',
  },
  profile: {
    email: '邮箱',
    location: '地址',
    workAddress: '办公地址',
    click: '点击',
    googleMap: '谷歌地图',
    send: '发送',
    sendEmail: '发送邮件',
    researchInterests: '研究兴趣',
    like: '点赞',
    liked: '已点赞',
    thanks: '感谢支持！',
  },
  home: {
    about: '关于我',
    news: '动态',
    selectedPublications: '精选论文',
    viewAll: '查看全部',
    researchAreas: '研究',
    experience: '工作经历',
    academic: '学术',
    industry: '产业',
    education: '教育经历',
    thesis: '论文',
    supervisor: '导师',
  },
  publications: {
    searchPlaceholder: '搜索论文...',
    filters: '筛选',
    year: '年份',
    type: '类型',
    noResults: '没有找到符合条件的论文。',
    bibtex: 'BibTeX',
    code: '代码',
    paper: '篇论文',
    papers: '篇论文',
    of: '/',
    clearFilters: '清除筛选',
    allTopics: '全部主题',
    allTypes: '全部类型',
    allYears: '全部年份',
    downloadBibtex: '下载 BibTeX',
    googleScholar: 'Google Scholar',
    freePdf: '免费 PDF',
    pdf: 'PDF',
    publisherPage: '出版社页面',
    perYear: '每年发表数量',
    typeLabels: {
      journal: '期刊',
      conference: '会议',
      workshop: '研讨会',
      'book-chapter': '书籍章节',
      book: '书籍',
      preprint: '预印本',
      thesis: '学位论文',
      'technical-report': '技术报告',
      patent: '专利',
    },
  },
};

export const messages: Record<string, LocaleMessages> = {
  en,
  zh,
};

export function getMessages(locale: string): LocaleMessages {
  return messages[locale] || en;
}
