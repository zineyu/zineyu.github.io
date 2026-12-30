{ pkgs, ... }:

{
  # 站点构建使用 Astro 7（Node + pnpm）+ Pagefind（Rust 单二进制）。
  packages = [
    pkgs.nodejs_24
    pkgs.pnpm
    pkgs.pagefind
    pkgs.just
    pkgs.git
    pkgs.jujutsu
  ];

  enterShell = ''
    echo "node $(node --version)  ·  pnpm $(pnpm --version)  ·  pagefind $(pagefind --version | cut -d' ' -f2)  ·  just $(just --version | cut -d' ' -f2)"
    echo "本地开发: just serve    构建+索引: just build    检查: just check    预览: just preview"
  '';
}
