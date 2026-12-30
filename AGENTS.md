# homepage —— 开发约定

个人主页 + 博客的纯静态站点（Astro 7 + MDX + Pagefind）。仓库根 `AGENTS.md` 的通用规范同样适用。

## 硬约束

- **工具链由 `devenv.nix` 管理**：本地使用 `devenv shell`（`nodejs_24`、`pnpm`、`pagefind`、`just`、`git`、`jujutsu`），不要在 `package.json` 里安装 `pagefind`（NixOS 下 npm 下载的预编译二进制缺少动态链接器，本地用 `pkgs.pagefind`，CI 用 `pnpm dlx pagefind`）。
- **包管理器固定为 `pnpm`**，通过 `package.json` 的 `packageManager` 字段与 `pnpm-lock.yaml` 锁定。
- **默认零前端框架运行时**：站点输出纯静态 HTML，样式集中在 `src/styles/global.css`，交互脚本集中在 `src/scripts/site.ts`。引入前端 UI 框架或第三方运行时 JS 前先说明理由。
- **视觉基准**：中性灰阶 + 白色卡片 + 无强调色（参考 PaperMod）。颜色全部走 `:root` 里的 `light-dark()` 变量，不要在组件里写死色值；尺寸走 `--gap` / `--main-width` / `--radius`。
- **代码高亮**：Shiki 单主题 `github-dark`，代码块在所有配色下都是暗色。
- **内容集合**：配置文件位于 `src/content.config.ts`（Astro 7 约定，从 `astro/loaders` 导入 `glob`，从 `astro/zod` 导入 `z`）。
- **URL 约定**：`trailingSlash: "always"`，站内链接一律以 `/` 结尾（如 `/blog/hello-zola/`、`/about/`）。

## 结构约定

- `src/content/blog/` 存放博客文章（`.md` / `.mdx`），frontmatter 必需 `title`、`description`、`date`，可选 `tags`、`draft`。
- `src/content/pages/` 存放独立页面内容（`home.md`、`about.md`）。
- `src/site.config.ts` 集中维护站点元数据、社交链接、giscus 配置，不要在组件或页面里硬编码名字、域名、社交链接。
- `src/layouts/` 存放页面骨架；`src/components/` 一个组件一件事；`src/utils/` 放纯函数工具。
- `public/` 是源码静态目录（`favicon.svg`、`robots.txt`），纳入版本控制；`dist/` 是构建产物，不提交。

## 提交前

```bash
just ci        # pnpm check + pnpm build + pagefind --site dist，必须全绿
```

- 用 `jj` 管理改动，commit 保持原子化（中文标题，可带 `feat:` / `fix:` / `docs:` 前缀）。
- `dist/`、`node_modules/`、`.astro/` 是产物或依赖目录，不提交。
