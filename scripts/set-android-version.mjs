import { readFile, writeFile } from 'node:fs/promises';
const gradle = 'android/app/build.gradle';
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
let s = await readFile(gradle, 'utf8');
const code = Math.max(1, Number(process.env.GITHUB_RUN_NUMBER || 1));
s = s.replace(/versionCode\s+\d+/, `versionCode ${code}`);
s = s.replace(/versionName\s+["'][^"']+["']/, `versionName "${pkg.version}"`);
await writeFile(gradle, s);
console.log(`Android version set to ${pkg.version} (${code})`);
