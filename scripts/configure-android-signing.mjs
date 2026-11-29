import { readFile, writeFile } from 'node:fs/promises';
const file = 'android/app/build.gradle';
let s = await readFile(file, 'utf8');
if (!s.includes('signingConfigs')) {
  const block = `\n    signingConfigs {\n        release {\n            storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))\n            storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')\n            keyAlias System.getenv('ANDROID_KEY_ALIAS')\n            keyPassword System.getenv('ANDROID_KEY_PASSWORD')\n        }\n    }\n`;
  s = s.replace(/android\s*\{/, match => match + block);
}
if (!s.includes('signingConfig signingConfigs.release')) {
  s = s.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{)/, `$1\n            signingConfig signingConfigs.release`);
}
await writeFile(file, s);
console.log('Release signing configured from GitHub Actions secrets.');
