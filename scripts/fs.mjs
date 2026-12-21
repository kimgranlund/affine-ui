// Where the repo is and how a file in it is read: the root, `at`, `read` and `sha256`. The build and the check share them.
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const at = (...parts) => join(root, ...parts);
export const read = (...parts) => readFile(at(...parts), 'utf8');
export const sha256 = (text) => createHash('sha256').update(text).digest('hex');
