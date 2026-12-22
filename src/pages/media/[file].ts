import type { APIRoute, GetStaticPaths } from 'astro';
import { mediaFiles } from '../../lib/media.mjs';

interface Props {
  render: () => Promise<Buffer>;
}

export const getStaticPaths = (async () =>
  (await mediaFiles()).map(({ file, render }) => ({
    params: { file },
    props: { render },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await props.render()), {
    headers: { 'Content-Type': 'image/webp' },
  });
