// @ts-check
import { execFileSync } from 'node:child_process';

const CONTENT_DIR = 'src/content';

/**
 * Last commit date of every content file, keyed by URL path without slashes at
 * the ends (`posts/draftmux`). Needs full history, so CI checks out with
 * `fetch-depth: 0` — in a shallow clone every file would share one date.
 *
 * Plain .mjs because astro.config.mjs imports it before Vite can strip types.
 */
function readContentDates() {
  const log = execFileSync(
    'git',
    ['-c', 'core.quotepath=off', 'log', '--format=@%cI', '--name-only', '--', CONTENT_DIR],
    { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 },
  );
  /** @type {Map<string, Date>} */
  const dates = new Map();
  let committed = new Date(0);
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) {
      committed = new Date(line.slice(1));
      continue;
    }
    const path = line.slice(CONTENT_DIR.length + 1).replace(/\.\w+$/, '');
    if (path && !dates.has(path)) dates.set(path, committed);
  }
  return dates;
}

const contentDates = readContentDates();

/** @param {string} pathname */
export function lastModified(pathname) {
  const path = decodeURIComponent(pathname).replace(/^\/|\/$/g, '');
  return contentDates.get(path);
}
