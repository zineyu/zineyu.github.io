import { getCollection, type CollectionEntry } from "astro:content";
import type { MarkdownHeading } from "astro";

export type BlogPost = CollectionEntry<"blog">;

export interface TocItem {
  depth: number;
  slug: string;
  text: string;
  children: TocItem[];
}

export interface TagGroup {
  name: string;
  posts: BlogPost[];
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection("blog", ({ data }) =>
    import.meta.env.PROD ? !data.draft : true
  );
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const CJK_CHAR_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff]/g;
const WORD_RE = /[A-Za-z0-9_'-]+/g;

export function countWords(body: string): number {
  const stripped = body
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/^```[^\n]*\n?|\n?```$/g, " "))
    .replace(/<[^>]+>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]+/g, " ");

  const cjkMatches = stripped.match(CJK_CHAR_RE) ?? [];
  const withoutCjk = stripped.replace(CJK_CHAR_RE, " ");
  const wordMatches = withoutCjk.match(WORD_RE) ?? [];

  return cjkMatches.length + wordMatches.length;
}

export function estimateReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 300));
}

export function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}年${month}月${day}日`;
}

export function getPostUrl(id: string): string {
  return `/blog/${id}/`;
}

export function getTagUrl(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}/`;
}

export function getAllTags(posts: BlogPost[]): TagGroup[] {
  const map = new Map<string, BlogPost[]>();

  for (const post of posts) {
    for (const tag of post.data.tags) {
      const list = map.get(tag) ?? [];
      list.push(post);
      map.set(tag, list);
    }
  }

  return Array.from(map.entries())
    .map(([name, tagPosts]) => ({ name, posts: tagPosts }))
    .sort((a, b) => {
      if (b.posts.length !== a.posts.length) {
        return b.posts.length - a.posts.length;
      }
      return a.name.localeCompare(b.name, "zh-CN");
    });
}

export function buildTocTree(headings: MarkdownHeading[]): TocItem[] {
  const filtered = headings.filter((h) => h.depth === 2 || h.depth === 3);
  const tree: TocItem[] = [];

  for (const h of filtered) {
    const item: TocItem = {
      depth: h.depth,
      slug: h.slug,
      text: h.text,
      children: [],
    };
    if (h.depth === 2 || tree.length === 0) {
      tree.push(item);
    } else {
      tree[tree.length - 1].children.push(item);
    }
  }

  return tree;
}
