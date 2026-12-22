import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CollectionEntry } from 'astro:content';
import satori from 'satori';
import sharp from 'sharp';
import { categoryLabel } from './categories';
import { croppedDataUri } from './media.mjs';
import { firstImage } from './postThumbnail';
import { SITE } from './site';

export const SHARE_IMAGE = { width: 1200, height: 630 };

const ART_WIDTH = 460;
const MAX_LANES = 5;
const LONG_TITLE = 34;
const BEAMS = ['#e4f222', '#7b9ee8', '#d9809a', '#f0883e', '#b78ad0', '#6fc7b5'];

const font = readFile(join(process.cwd(), 'src/assets/fonts/Pretendard-Regular.otf'));

type Style = Record<string, string | number>;
interface Node {
  type: string;
  props: Record<string, unknown>;
}

const box = (style: Style, children?: Node[] | string): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

/** The same category-to-tags curves the generated post covers use. */
function lanes(tags: string[]): Node {
  const shown = tags.slice(0, MAX_LANES);
  const { height } = SHARE_IMAGE;
  const top = height * 0.2;
  const step = shown.length > 1 ? (height - top * 2) / (shown.length - 1) : 0;
  const rows = shown.map((tag, index) => ({
    tag,
    color: BEAMS[index % BEAMS.length],
    y: shown.length > 1 ? top + step * index : height / 2,
  }));
  return box({ position: 'relative', flexShrink: 0, width: ART_WIDTH, height, background: '#101010' }, [
    {
      type: 'svg',
      props: {
        width: ART_WIDTH,
        height,
        viewBox: `0 0 ${ART_WIDTH} ${height}`,
        children: rows.flatMap(({ color, y }) => [
          {
            type: 'path',
            props: {
              d: `M0 ${height / 2} C90 ${height / 2} 90 ${y} 180 ${y}`,
              fill: 'none',
              stroke: color,
              'stroke-width': 2,
            },
          },
          { type: 'circle', props: { cx: 180, cy: y, r: 5, fill: color } },
        ]),
      },
    },
    ...rows.map(({ tag, color, y }) =>
      box({ position: 'absolute', left: 200, top: y - 17, color, fontSize: 26 }, tag),
    ),
  ]);
}

async function art(post: CollectionEntry<'posts'>): Promise<Node> {
  const image = firstImage(post.body);
  const { height } = SHARE_IMAGE;
  const src = image && (await croppedDataUri(image, ART_WIDTH, height));
  return src
    ? { type: 'img', props: { src, width: ART_WIDTH, height, style: { flexShrink: 0 } } }
    : lanes(post.data.tags);
}

export async function renderShareImage(post: CollectionEntry<'posts'>): Promise<Buffer> {
  const { title, category } = post.data;
  const tree = box({ width: '100%', height: '100%', background: '#000', color: '#fff' }, [
    box(
      {
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: SHARE_IMAGE.width - ART_WIDTH,
        padding: 64,
      },
      [
        box({ alignItems: 'center', fontSize: 28 }, [
          box({ width: 14, height: 14, marginRight: 16, borderRadius: 7, background: '#e4f222' }),
          box({}, categoryLabel(category)),
        ]),
        box(
          {
            fontSize: [...title].length > LONG_TITLE ? 52 : 64,
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
            wordBreak: 'keep-all',
          },
          title,
        ),
        box({ color: '#999', fontSize: 28 }, SITE.name),
      ],
    ),
    await art(post),
  ]);

  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    ...SHARE_IMAGE,
    fonts: [{ name: 'Pretendard', data: await font, weight: 400, style: 'normal' }],
  });
  return sharp(Buffer.from(svg)).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer();
}
