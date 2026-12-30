# zineyu 的个人主页与博客

纯静态站点：Markdown / MDX 写内容，[Astro](https://astro.build/) 7 在构建时渲染成 HTML，[Pagefind](https://pagefind.app/) 在构建期生成中文友好的静态搜索索引，托管在 GitHub Pages。

没有数据库、没有后端服务，默认零前端框架运行时 JS。

## 技术栈

| 关注点 | 方案 | 说明 |
| --- | --- | --- |
| 框架 | Astro 7（静态输出） | Content Collections + strict TypeScript |
| 内容 | Markdown / MDX + YAML frontmatter | `src/content.config.ts`（Zod 校验） |
| 样式 | 手写 CSS（`src/styles/global.css`） | 单文件；设计语言参考 PaperMod：中性灰阶、白卡片、无强调色 |
| 高亮 | Shiki 单主题（`github-dark`） | 构建期高亮，代码块始终为暗色 |
| 搜索 | Pagefind（Rust 单二进制） | 构建期生成分片索引，按需加载，中文友好 |
| 订阅 / 站点地图 | `@astrojs/rss` + `@astrojs/sitemap` | 输出 `/rss.xml` 与 `/sitemap-index.xml` |
| 评论 | giscus（GitHub Discussions） | 进入视口才加载，主题跟随站点 |
| 环境 | `devenv.nix`（node 24 + pnpm + pagefind + just） | NixOS 本地可直接构建与索引 |
| 部署 | GitHub Actions → GitHub Pages | `pnpm check` + `pnpm build` + `pagefind` |

## 快速开始

```bash
devenv shell          # 进入环境（node / pnpm / pagefind / just / git / jj）
pnpm install          # 安装依赖
just serve            # 本地开发预览 http://localhost:4321（含草稿、热重载）
just build            # 构建静态站点并生成 Pagefind 索引到 dist/
just preview          # 构建并本地预览（含站内搜索）
just check            # 运行 astro check 类型与模板检查
just ci               # check + build，等价于 CI 行为
```

> 提示：`astro dev` 开发模式下未生成 `/pagefind/` 静态索引；需要测试搜索请运行 `just preview`。

## 目录结构

```
astro.config.mjs              # Astro 配置：site、trailingSlash、集成与 Markdown 管线
package.json                  # 依赖与脚本
tsconfig.json                 # TypeScript strict 配置
public/
  favicon.svg                 # 站点图标（支持亮/暗模式）
  robots.txt                  # 爬虫与 sitemap 声明
src/
  site.config.ts              # 站点配置：域名、标题、社交链接、giscus、分页
  content.config.ts           # Content Collections Schema 定义
  content/
    pages/
      home.md                 # 首页简介文案
      about.md                # 关于页
    blog/
      *.md / *.mdx            # 博客文章
  layouts/
    BaseLayout.astro          # 页面骨架（列表页 / 单页两种 body class）
  components/                 # Header / Footer / PostList / Pagination / Toc / Comments / SearchModal
  pages/
    index.astro               # 首页：简介卡片 + 最新文章卡片
    about.astro               # 关于页
    404.astro                 # 404 页面
    rss.xml.ts                # RSS 订阅源
    blog/
      [...page].astro         # 博客列表与分页
      [slug].astro            # 文章详情页
    tags/
      index.astro             # /tags/
      [tag].astro             # /tags/<tag>/
  styles/
    global.css                # 全部样式
  scripts/
    site.ts                   # 主题切换 + Pagefind 搜索 + 评论懒加载
  utils/
    blog.ts                   # 集合查询、字数统计、阅读时长、标签聚合、目录构建
.github/workflows/deploy.yml  # CI 构建与 Pages 部署
```

## 写文章

```bash
just new my-post-title    # 生成 src/content/blog/<日期>-my-post-title.md
```

或者手写一个文件（支持 `.md` 与 `.mdx`）：

```markdown
---
title: 文章标题
description: 一句话摘要，会出现在列表、搜索结果和 meta description 里。
date: 2026-11-02
tags: ["Rust", "工程实践"]
# draft: true
---

正文从这里开始。
```

约定：

- `title`、`description`、`date` 必填，构建期由 Zod Schema 校验。
- 列表按日期倒序排列；`draft: true` 的文章只在开发模式显示，生产构建会被过滤。
- 站内链接统一使用以 `/` 结尾的路径，例如 `[为什么这个站点是静态的](/blog/hello-zola/)`。
- 支持 GitHub 风格提示块（`> [!NOTE]` / `> [!TIP]` / `> [!WARNING]` 等）与标题右侧锚点。

## 需要改的配置

大部分在 `src/site.config.ts`（修改域名时同步更新 `astro.config.mjs` 的 `site` 与 `public/robots.txt`）：

1. **`site`**：完整域名（结尾带斜杠），例如 `https://zineyu.github.io/`。
2. **站点标题 / 简介 / 作者**：`title`、`description`、`author`。
3. **首页文案**：标题在 `src/site.config.ts` 的 `homeTitle`，正文在 `src/content/pages/home.md`。
4. **社交链接**：`social` 数组（`name` 决定图标，支持 `github` / `email` / `x`；RSS 图标固定渲染）。
5. **评论**：见下一节。

## 评论（giscus）

默认在 `src/site.config.ts` 的 `giscus` 字段配置，填好 `repo` / `repoId` / `categoryId` 才渲染：

1. 仓库保持 public，并在 **Settings → General → Features** 勾选 **Discussions**。
2. 安装 [giscus app](https://github.com/apps/giscus) 到该仓库。
3. 打开 <https://giscus.app>，填仓库名，选择 `Announcements` 分类和 `pathname` 映射，复制生成的 ID 填入 `src/site.config.ts`。

评论只在博客文章页出现，且滚动到附近才加载脚本。

## 部署

推送到 `main` 分支即触发 `.github/workflows/deploy.yml`：

1. `pnpm install --frozen-lockfile`
2. `pnpm check`
3. `pnpm build`
4. `pnpm dlx pagefind --site dist`
5. 上传 `./dist` 并部署到 GitHub Pages。

## 实现说明

- **主题**：`prefers-color-scheme` + 手动三态（跟随系统 / 亮 / 暗），存 `localStorage`；配色用 CSS `light-dark()`，切换只改 `color-scheme`。列表页浅灰底 + 白色卡片，单页白底，和 PaperMod 一致。
- **布局**：`--main-width: 720px`、`--nav-width: 1024px`、`--gap: 24px`，正文 18px / 行高 1.6。
- **搜索**：构建期 Pagefind 扫描 `dist/` 中带有 `data-pagefind-body` 的页面（博客文章与关于页），生成静态分片索引；客户端按需加载 `/pagefind/pagefind.js`，支持中文分词。按 `/`、`Alt+/` 或 `Ctrl+K` 打开。
