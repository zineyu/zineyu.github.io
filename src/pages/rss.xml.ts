import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { siteConfig } from "../site.config";
import { getPostUrl, getPublishedPosts } from "../utils/blog";

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site: context.site ?? siteConfig.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: getPostUrl(post.id),
    })),
    customData: `<language>${siteConfig.lang}</language>`,
  });
}
