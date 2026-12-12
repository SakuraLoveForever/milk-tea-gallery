import { readFile, writeFile } from 'node:fs/promises';
import { normalize } from './normalize.mjs';

const args = process.argv.slice(2);
const usage = 'Usage: node scripts/export-ratings.mjs <snapshot.json> [new-output.json]\nWithout output, writes JSON to stdout. Existing files are never overwritten.';

if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length < 1 || args.length > 2 || args.some(arg => arg.startsWith('--'))) {
  console.error(usage);
  process.exitCode = 1;
} else {
  try {
    const raw = JSON.parse((await readFile(args[0], 'utf8')).replace(/^\uFEFF/, ''));
    const output = `${JSON.stringify(normalize(raw), null, 2)}\n`;
    if (args[1]) await writeFile(args[1], output, { encoding: 'utf8', flag: 'wx' });
    else process.stdout.write(output);
  } catch (error) {
    console.error(`Ratings export failed: ${error.message}`);
    process.exitCode = 1;
  }
}
