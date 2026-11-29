import { cp, mkdir, rm } from 'node:fs/promises';
await rm('www', { recursive: true, force: true });
await mkdir('www', { recursive: true });
for (const item of ['index.html', 'css', 'js']) await cp(item, `www/${item}`, { recursive: true });
console.log('Web assets copied to www/');
