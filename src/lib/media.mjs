// @ts-check
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { visit } from 'unist-util-visit';

/**
 * Resized WebP copies of `public/uploads`, served from `/media`. Originals stay
 * untouched, so /write keeps uploading plain files and old links keep working.
 *
 * Plain .mjs because astro.config.mjs imports it before Vite can strip types.
 */

const UPLOADS_URL = '/uploads/';
const UPLOADS_DIR = join(process.cwd(), 'public/uploads');
const RASTER = /\.(png|jpe?g|webp|gif)$/i;
const WIDTHS = [480, 960, 1440];
const PROSE_SIZES = '(min-width: 48rem) 45rem, calc(100vw - 2.25rem)';

/**
 * @typedef {{ name: string, width: number, height: number, animated: boolean }} Upload
 * @typedef {{ src: string, srcset?: string, sizes?: string, width?: number, height?: number }} ImageAttributes
 */

// The config and the page bundle load separate copies of this module. Sharing
// the results keeps each animation from being encoded twice per build.
const shared = /** @type {{ __uploadCache?: Map<string, Promise<any>> }} */ (globalThis);
const cache = (shared.__uploadCache ??= new Map());

/**
 * @template T
 * @param {string} key
 * @param {() => Promise<T>} load
 * @returns {Promise<T>}
 */
function once(key, load) {
  const cached = cache.get(key);
  if (cached) return cached;
  const pending = load();
  cache.set(key, pending);
  return pending;
}

/** @param {string} src */
function uploadName(src) {
  if (!src.startsWith(UPLOADS_URL) || !RASTER.test(src)) return undefined;
  return decodeURIComponent(src.slice(UPLOADS_URL.length));
}

/**
 * @param {string} name
 * @returns {Promise<Upload>}
 */
function readUpload(name) {
  return once(`meta:${name}`, async () => {
    const meta = await sharp(join(UPLOADS_DIR, name)).metadata();
    const swapped = (meta.orientation ?? 1) >= 5;
    return {
      name,
      width: swapped ? meta.height : meta.width,
      height: swapped ? meta.width : meta.height,
      animated: (meta.pages ?? 1) > 1,
    };
  });
}

/** @param {number} width */
function widthsFor(width) {
  const largest = Math.min(width, WIDTHS[WIDTHS.length - 1]);
  return [...WIDTHS.filter((candidate) => candidate < largest), largest];
}

/**
 * @param {string} name
 * @param {number} width
 */
const stillFile = (name, width) => `${name}.${width}.webp`;
/** @param {string} name */
const animatedFile = (name) => `${name}.anim.webp`;
/** @param {string} file */
const mediaUrl = (file) => `/media/${encodeURIComponent(file)}`;

/**
 * @param {string} name
 * @param {number} width
 * @returns {Promise<Buffer>}
 */
export function renderStill(name, width) {
  return sharp(join(UPLOADS_DIR, name)).rotate().resize({ width }).webp({ quality: 82 }).toBuffer();
}

/**
 * Undefined when WebP comes out larger than the source GIF.
 * @param {string} name
 * @returns {Promise<Buffer | undefined>}
 */
function renderAnimated(name) {
  return once(`anim:${name}`, async () => {
    const path = join(UPLOADS_DIR, name);
    const encoded = await sharp(path, { animated: true }).webp({ quality: 70, effort: 3 }).toBuffer();
    return encoded.length < (await stat(path)).size ? encoded : undefined;
  });
}

/** Every file `/media` has to serve, with a lazy renderer for each. */
export async function mediaFiles() {
  const names = (await readdir(UPLOADS_DIR)).filter((name) => RASTER.test(name));
  const groups = await Promise.all(
    names.map(async (name) => {
      const upload = await readUpload(name);
      const stills = widthsFor(upload.width).map((width) => ({
        file: stillFile(name, width),
        render: () => renderStill(name, width),
      }));
      const animated = upload.animated ? await renderAnimated(name) : undefined;
      return animated
        ? [...stills, { file: animatedFile(name), render: async () => animated }]
        : stills;
    }),
  );
  return groups.flat();
}

/**
 * Attributes for a still thumbnail. Animated sources show their first frame.
 * Anything outside /uploads is passed through as is.
 * @param {string} src
 * @param {string} sizes
 * @returns {Promise<ImageAttributes>}
 */
export async function stillImage(src, sizes) {
  const name = uploadName(src);
  if (!name) return { src };
  const { width, height } = await readUpload(name);
  const widths = widthsFor(width);
  return {
    src: mediaUrl(stillFile(name, widths[widths.length - 1])),
    srcset: widths.map((w) => `${mediaUrl(stillFile(name, w))} ${w}w`).join(', '),
    sizes,
    width,
    height,
  };
}

/**
 * @param {string} src
 * @returns {Promise<ImageAttributes>}
 */
async function proseImage(src) {
  const name = uploadName(src);
  if (!name) return { src };
  const upload = await readUpload(name);
  if (!upload.animated) return stillImage(src, PROSE_SIZES);
  const animated = await renderAnimated(name);
  return {
    src: animated ? mediaUrl(animatedFile(name)) : src,
    width: upload.width,
    height: upload.height,
  };
}

/**
 * JPEG crop as a data URI, for embedding in share images.
 * @param {string} src
 * @param {number} width
 * @param {number} height
 */
export async function croppedDataUri(src, width, height) {
  const name = uploadName(src);
  if (!name) return undefined;
  const buffer = await sharp(await readFile(join(UPLOADS_DIR, name)))
    .rotate()
    .resize({ width, height, fit: 'cover', position: sharp.strategy.attention })
    .flatten({ background: '#101010' })
    .jpeg({ quality: 88 })
    .toBuffer();
  return `data:image/jpeg;base64,${buffer.toString('base64')}`;
}

/** Points markdown images at their `/media` copies and reserves their space. */
export function rehypeUploads() {
  /** @param {import('hast').Root} tree */
  return async (tree) => {
    /** @type {import('hast').Element[]} */
    const images = [];
    visit(tree, 'element', (node) => {
      if (node.tagName === 'img' && typeof node.properties.src === 'string') images.push(node);
    });
    await Promise.all(
      images.map(async (node) => {
        const attributes = await proseImage(String(node.properties.src));
        node.properties = { ...node.properties, ...attributes, loading: 'lazy', decoding: 'async' };
      }),
    );
  };
}
