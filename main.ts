import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(refusalReport(out, 'game', caps, error));
  process.exitCode = 1;
}

function refusalReport(directory: string, root: 'game', limits: DossierCaps, error: Error): string {
  const notes: string[] = [];
  const tree = join(directory, root);
  const inspect = (relative: string) => {
    for (const entry of readdirSync(relative ? join(tree, relative) : tree, { withFileTypes: true })) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      const fullPath = join(tree, path);
      const info = lstatSync(fullPath);
      if (info.isSymbolicLink() || (!info.isDirectory() && !info.isFile())) notes.push(`dossier: ${root}/${path} is not a plain file or directory`);
      if (Buffer.byteLength(path) > (limits.game_path_max_bytes ?? 1000)) notes.push(`dossier cap: ${root}/${path} exceeds the path limit`);
      if (info.isDirectory()) inspect(path);
    }
  };
  try { inspect(''); } catch { notes.push(`dossier: ${root}/ cannot be read`); }
  const shots = join(directory, 'screenshots');
  try {
    for (const item of readdirSync(shots, { withFileTypes: true }).filter((entry) => entry.isFile())) {
      const descriptor = openSync(join(shots, item.name), 'r');
      try {
        const head = Buffer.alloc(8);
        readSync(descriptor, head, 0, 8, 0);
        if (!(head.equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || (head[0] === 255 && head[1] === 216 && head[2] === 255))) notes.push(`dossier: screenshots/${item.name} is neither PNG nor JPEG`);
      } finally { closeSync(descriptor); }
    }
  } catch { notes.push('dossier: screenshots/ cannot be read'); }
  return [`main.ts: no dossier.json written: ${error.message}`, ...notes].join('\n');
}
