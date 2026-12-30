export interface SocialLink {
  name: "github" | "email" | "x" | string;
  url: string;
}

export interface GiscusConfig {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
  mapping: string;
}

export interface SiteConfig {
  site: string;
  title: string;
  description: string;
  author: string;
  lang: string;
  homeTitle: string;
  postsPerPage: number;
  homePostsLimit: number;
  social: SocialLink[];
  giscus: GiscusConfig;
}

export const siteConfig: SiteConfig = {
  site: "https://zineyu.github.io/",
  title: "zineyu",
  description: "zineyu 的个人主页与博客：工程实践、Rust、系统设计。",
  author: "zineyu",
  lang: "zh",
  homeTitle: "Hi, I'm Zine Yu",
  postsPerPage: 10,
  homePostsLimit: 6,
  social: [
    {
      name: "github",
      url: "https://github.com/zineyu",
    },
    {
      name: "email",
      url: "mailto:yu.zine.zy@gmail.com",
    },
  ],
  giscus: {
    repo: "zineyu/zineyu.github.io",
    repoId: "R_kgDONMtFbw",
    category: "Announcements",
    categoryId: "DIC_kwDONMtFb84DKKLu",
    mapping: "pathname",
  },
};
