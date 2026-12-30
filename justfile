# 常用任务：just <recipe>；不带参数默认本地开发
default: serve

# 本地开发预览（含草稿），热重载
serve:
    pnpm dev

# 构建静态站点并生成 Pagefind 搜索索引到 dist/
build:
    pnpm build && pagefind --site dist

# 构建后本地预览（含站内搜索）
preview: build
    pnpm preview

# 类型与模板检查
check:
    pnpm check

# 检查 + 构建 + 搜索索引，等价于 CI 的行为
ci: check build

# 新建一篇文章：just new my-post-title
new slug:
    #!/usr/bin/env bash
    set -euo pipefail
    file="src/content/blog/$(date +%Y-%m-%d)-{{ slug }}.md"
    if [ -e "$file" ]; then
        echo "已存在: $file" >&2
        exit 1
    fi
    cat > "$file" <<EOF
    ---
    title: ""
    description: ""
    date: $(date +%Y-%m-%d)
    tags: []
    ---

    <!-- more -->
    EOF
    echo "已创建: $file"
