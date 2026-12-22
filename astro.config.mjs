// @ts-check
import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import { visit } from 'unist-util-visit';

import sitemap from '@astrojs/sitemap';

import { lastModified } from './src/lib/contentDates.mjs';
import { rehypeUploads } from './src/lib/media.mjs';

/**
 * ```mermaid fenced code blocks would otherwise go through Shiki like any
 * other code sample, which loses the plain-text `.mermaid` structure the
 * client-side renderer (see PostLayout) looks for. Swap them for a raw HTML
 * node instead, before Shiki ever sees them — the same source still renders
 * natively as a diagram when viewed as a plain .md file on GitHub.
 */
function remarkMermaid() {
  /** @param {import('mdast').Root} tree */
  return (tree) => {
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'mermaid' || !parent || typeof index !== 'number') return;
      parent.children[index] = {
        type: 'html',
        value: `<div class="mermaid">\n${node.value}\n</div>`,
      };
    });
  };
}

/** @type {URL} */
let outDir;

/** Pages opt out of search themselves, so the sitemap follows what they rendered. */
function isIndexable(/** @type {string} */ page) {
  const file = new URL(`.${decodeURIComponent(new URL(page).pathname)}index.html`, outDir);
  return !/<meta name="robots" content="noindex/.test(readFileSync(file, 'utf-8'));
}

/*
 * Stamp the build once, here, before any page renders — src/lib/buildId.ts
 * reads this same variable, so the meta tag baked into each page and the
 * version.json written below always match. In CI the commit SHA makes the id
 * meaningful; locally a timestamp is enough.
 */
process.env.PUBLIC_BUILD_ID ??=
  process.env.GITHUB_SHA?.slice(0, 7) ?? String(Date.now());

/** Emits the file the client polls to detect that a new deploy has landed. */
function buildVersionFile() {
  return {
    name: 'build-version-file',
    hooks: {
      /** @param {{ dir: URL }} context */
      'astro:build:done': ({ dir }) => {
        outDir = dir;
        writeFileSync(
          new URL('version.json', dir),
          JSON.stringify({ build: process.env.PUBLIC_BUILD_ID }),
        );
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: 'https://dltmddyd321.github.io',
  // GitHub Pages redirects slashless paths. Dev rejects them so links can't regress.
  trailingSlash: 'always',
  // The archive page outgrew its old Tistory-only name once KeyFlow posts were
  // added. It was already in the submitted sitemap, so keep the old path working.
  redirects: {
    '/tistory': '/archives/',
    // Published briefly under the timestamp slug that a Korean-only title
    // falls back to, before being renamed — keep the old link working.
    '/posts/post-1787111131692': '/posts/ai-rewrite-prompt/',
  },
  markdown: {
    remarkPlugins: [remarkMermaid],
    rehypePlugins: [rehypeUploads],
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
  integrations: [
    buildVersionFile(),
    sitemap({
      filter: isIndexable,
      serialize: (item) => ({
        ...item,
        lastmod: lastModified(new URL(item.url).pathname)?.toISOString(),
      }),
    }),
  ],
});
