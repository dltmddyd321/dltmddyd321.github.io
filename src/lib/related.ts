import type { CollectionEntry } from 'astro:content';

type Post = CollectionEntry<'posts'>;

const SAME_CATEGORY_SCORE = 0.5;
const NEARBY_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Posts sharing the most telling tags. A tag used everywhere (`android`) says
 * little, so each shared tag counts for more the rarer it is. Many posts share
 * only such common tags, and there the ones written around the same time win —
 * otherwise a few broadly tagged posts end up suggested everywhere. Posts in the
 * same series are left out: the series pager already links them.
 */
export function relatedPosts(current: Post, posts: Post[], limit: number): Post[] {
  const usage = new Map<string, number>();
  for (const tag of posts.flatMap((post) => post.data.tags)) {
    usage.set(tag, (usage.get(tag) ?? 0) + 1);
  }

  const score = ({ data: { tags, category, pubDate } }: Post) => {
    const shared = tags
      .filter((tag) => current.data.tags.includes(tag))
      .reduce((sum, tag) => sum + Math.log(posts.length / (usage.get(tag) ?? 1)), 0);
    const days = Math.abs(pubDate.valueOf() - current.data.pubDate.valueOf()) / DAY_MS;
    return (
      shared +
      (category === current.data.category ? SAME_CATEGORY_SCORE : 0) +
      NEARBY_DAYS / (NEARBY_DAYS + days)
    );
  };

  return posts
    .filter((post) => post.id !== current.id)
    .filter((post) => !current.data.series || post.data.series !== current.data.series)
    .map((post) => ({ post, score: score(post) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post }) => post);
}
