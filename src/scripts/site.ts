/* 站点交互：主题切换、站内搜索（Pagefind）、评论懒加载。 */

interface PagefindResultItem {
  id: string;
  data: () => Promise<PagefindResultData>;
}

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta?: {
    title?: string;
  };
}

interface PagefindModule {
  init: () => Promise<void>;
  search: (query: string) => Promise<{ results: PagefindResultItem[] }>;
}

interface SearchHit {
  url: string;
  title: string;
  excerpt: string;
}

(() => {
  "use strict";

  /* ============================================================
     主题：auto / light / dark，存 localStorage
     ============================================================ */

  const STORAGE_KEY = "theme";
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const THEMES = ["auto", "light", "dark"] as const;
  type Theme = (typeof THEMES)[number];

  function isDarkTheme(t: Theme): boolean {
    return t === "dark" || (t === "auto" && media.matches);
  }

  function syncGiscusTheme(mode: "dark" | "light"): void {
    const frame = document.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage(
      { giscus: { setConfig: { theme: mode } } },
      "https://giscus.app"
    );
  }

  function applyTheme(t: Theme): void {
    root.dataset.theme = t;
    syncGiscusTheme(isDarkTheme(t) ? "dark" : "light");
  }

  let theme: Theme = "auto";
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (stored && (THEMES as readonly string[]).includes(stored)) theme = stored;
  } catch {
    // ignore storage errors
  }
  applyTheme(theme);

  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      theme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // ignore storage errors
      }
      applyTheme(theme);
    });
  }

  media.addEventListener("change", () => {
    if (theme === "auto") applyTheme("auto");
  });

  /* ============================================================
     站内搜索：Pagefind 驱动，首次打开弹窗时按需加载
     ============================================================ */

  const MAX_RESULTS = 8;

  const modal = document.getElementById("search-modal");
  const input = document.getElementById("search-input") as HTMLInputElement | null;
  const statusEl = document.getElementById("search-status");
  const resultsEl = document.getElementById("search-results");

  let pagefind: PagefindModule | null = null;
  let pagefindLoading = false;
  let pagefindFailed = false;
  let results: SearchHit[] = [];
  let active = 0;
  let debounceTimer = 0;
  let searchSeq = 0;

  function setStatus(message: string): void {
    if (statusEl) statusEl.textContent = message || "";
  }

  async function ensurePagefind(): Promise<PagefindModule | null> {
    if (pagefind) return pagefind;
    if (pagefindLoading || pagefindFailed) return null;

    pagefindLoading = true;
    try {
      const url = "/pagefind/pagefind.js";
      const mod = (await import(/* @vite-ignore */ url)) as PagefindModule;
      await mod.init();
      pagefind = mod;
    } catch {
      pagefindFailed = true;
      setStatus("开发模式下请先运行 just build 生成搜索索引，或使用 just preview 预览。");
    } finally {
      pagefindLoading = false;
    }
    return pagefind;
  }

  function renderResults(): void {
    if (!resultsEl) return;
    resultsEl.innerHTML = "";

    results.forEach((hit, index) => {
      const li = document.createElement("li");
      li.className = "search-result";
      if (index === active) li.classList.add("is-active");

      const link = document.createElement("a");
      link.href = hit.url;

      const title = document.createElement("span");
      title.className = "search-result-title";
      title.textContent = hit.title || hit.url;
      link.appendChild(title);

      if (hit.excerpt) {
        const span = document.createElement("span");
        span.className = "search-result-snippet";
        span.innerHTML = hit.excerpt;
        link.appendChild(span);
      }

      li.appendChild(link);
      resultsEl.appendChild(li);
    });
  }

  async function runSearch(query: string): Promise<void> {
    const trimmed = query.trim();
    const currentSeq = ++searchSeq;

    if (!trimmed) {
      results = [];
      renderResults();
      setStatus(pagefindFailed ? "开发模式下请先运行 just build 生成搜索索引，或使用 just preview 预览。" : "输入关键词开始搜索");
      return;
    }

    const pf = await ensurePagefind();
    if (currentSeq !== searchSeq || !pf) return;

    const searchRes = await pf.search(trimmed);
    const items = await Promise.all(
      searchRes.results.slice(0, MAX_RESULTS).map((r) => r.data())
    );
    if (currentSeq !== searchSeq) return;

    results = items.map((item) => ({
      url: item.url,
      title: item.meta?.title || item.url,
      excerpt: item.excerpt || "",
    }));
    active = 0;
    renderResults();
    setStatus(results.length ? `找到 ${results.length} 篇` : "没有匹配的文章");
  }

  function openSearch(): void {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    if (input) {
      input.value = "";
      input.focus();
    }
    setStatus(pagefindFailed ? "开发模式下请先运行 just build 生成搜索索引，或使用 just preview 预览。" : "输入关键词开始搜索");
    results = [];
    renderResults();
    void ensurePagefind();
  }

  function closeSearch(): void {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  const searchOpen = document.getElementById("search-open");
  const searchClose = document.getElementById("search-close");
  if (searchOpen) searchOpen.addEventListener("click", openSearch);
  if (searchClose) searchClose.addEventListener("click", closeSearch);
  if (modal) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeSearch();
    });
  }

  if (input) {
    input.addEventListener("input", () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(() => void runSearch(input.value), 120);
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!results.length) return;
        event.preventDefault();
        active = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
        renderResults();
        resultsEl?.children[active]?.scrollIntoView({ block: "nearest" });
      } else if (event.key === "Enter") {
        const target = results[active];
        if (target) window.location.href = target.url;
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
    const key = event.key;

    if (key === "Escape" && modal && !modal.hidden) {
      closeSearch();
    } else if (event.altKey && (key === "t" || key === "T")) {
      event.preventDefault();
      themeToggle?.click();
    } else if (event.altKey && key === "/") {
      event.preventDefault();
      openSearch();
    } else if ((key === "k" || key === "K") && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      openSearch();
    } else if (key === "/" && !typing) {
      event.preventDefault();
      openSearch();
    }
  });

  /* ============================================================
     评论：giscus 进入视口才加载，主题跟随站点
     ============================================================ */

  function loadGiscus(container: HTMLElement): void {
    if (container.dataset.loaded) return;
    container.dataset.loaded = "1";

    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";

    const attributes: Record<string, string | undefined> = {
      "data-repo": container.dataset.repo,
      "data-repo-id": container.dataset.repoId,
      "data-category": container.dataset.category,
      "data-category-id": container.dataset.categoryId,
      "data-mapping": container.dataset.mapping || "pathname",
      "data-lang": container.dataset.lang || "zh-CN",
      "data-theme": isDarkTheme(theme) ? "dark" : "light",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": "top",
      "data-loading": "lazy",
    };

    for (const [key, value] of Object.entries(attributes)) {
      if (value) script.setAttribute(key, value);
    }

    container.innerHTML = "";
    container.appendChild(script);
  }

  const giscus = document.querySelector<HTMLElement>(".giscus[data-repo]");
  if (giscus) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              loadGiscus(entry.target as HTMLElement);
              observer.disconnect();
            }
          }
        },
        { rootMargin: "400px" }
      );
      observer.observe(giscus);
    } else {
      loadGiscus(giscus);
    }
  }
})();
