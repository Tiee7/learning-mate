import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = name => readFileSync(root + name, 'utf8');
const names = Array.from(read('index.html').matchAll(/<script src="(.*?)"><\/script>/g), match => match[1]);
const code = names.filter(name => !name.endsWith('reader.js')).map(read).join('\n');
export const { Chinese, Study, extensions, passages, decisions, writingGuides } = runInNewContext(code + '\n({Chinese, Study, extensions, passages, decisions, writingGuides})', {}, { timeout:3000 });
