// Fetches the pipeline's board.json into src/data/live/ before the build.
// Runs as "prebuild". The source is the public records branch of the pipeline
// repository. BOARD_URL overrides it (e.g. the dryrun board for a local
// rehearsal, with SHOW_REHEARSAL=1); GITHUB_TOKEN, if set, is sent for a private
// repository. Any failure leaves no board.json, and the site then shows its
// "no results yet" notice instead of the board.
import { mkdir, rm, writeFile } from 'node:fs/promises';

const DEFAULT_URL = 'https://raw.githubusercontent.com/n-levy/aqforecasts-pipeline/records/board/board.json';
const url = process.env.BOARD_URL || DEFAULT_URL;
const target = new URL('../src/data/live/board.json', import.meta.url);

try {
  const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const board = await res.json();
  if (typeof board !== 'object' || !board.generated_utc) throw new Error('not a board.json');
  await mkdir(new URL('.', target), { recursive: true });
  await writeFile(target, JSON.stringify(board));
  console.log(`board.json: ${board.mode}, generated ${board.generated_utc}, from ${url}`);
} catch (err) {
  await rm(target, { force: true });
  console.log(`board.json: not available (${err.message}); the board shows its notice`);
}
