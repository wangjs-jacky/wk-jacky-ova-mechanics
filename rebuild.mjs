import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuildCli } from './source/engine/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
runBuildCli(__dirname, process.argv.slice(2));
