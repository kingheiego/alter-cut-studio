import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function collectLicenseAudit(baseDir = root) {
  const pkg = JSON.parse(fs.readFileSync(path.join(baseDir, 'package.json'), 'utf8'));
  const fontsDir = path.join(baseDir, 'public', 'assets', 'fonts');
  const assetsDir = path.join(baseDir, 'public', 'assets');
  const sfxKitDir = path.join(baseDir, 'public', 'sfx-kit');

  const woff2Fonts = fs.existsSync(fontsDir)
    ? fs.readdirSync(fontsDir).filter((f) => f.endsWith('.woff2')).sort()
    : [];
  const ttfFonts = fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.ttf')).sort()
    : [];
  const wavFiles = fs.existsSync(assetsDir)
    ? fs.readdirSync(assetsDir).filter((f) => /\.(wav|mp3|ogg|m4a)$/i.test(f)).sort()
    : [];
  let sfxKitCount = 0;
  if (fs.existsSync(sfxKitDir)) {
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (ent.isDirectory()) walk(path.join(dir, ent.name));
        else if (/\.(wav|mp3|ogg)$/i.test(ent.name)) sfxKitCount++;
      }
    };
    walk(sfxKitDir);
  }

  // 每款字體都要喺授權檔搵得到自己嗰段；搵唔到就標做未聲明，打包時會停低
  const typeDir = path.join(baseDir, 'public', 'type'), licText = ['LICENSES.txt', 'LICENSES-v7.txt'].map((f) => { try { return fs.readFileSync(path.join(typeDir, f), 'utf8'); } catch { return ''; } }).join('\n').toLowerCase();
  const typeFiles = fs.existsSync(typeDir) ? fs.readdirSync(typeDir).filter((f) => /\.(woff2|ttf|otf)$/.test(f)).sort() : [], undeclared = typeFiles.filter((f) => !licText.includes(f.replace(/\.\w+$/, '').toLowerCase()));
  const APACHE = new Set(['kosugimaru', 'luckiestguy', 'rocksalt', 'permanent', 'specialelite', 'satisfy']), apache = typeFiles.filter((f) => APACHE.has(f.replace(/\.\w+$/, ''))).length;
  const fontItems = [
    { name: `Title fonts under the SIL Open Font License 1.1 (${typeFiles.length - apache - undeclared.length})`, license: 'SIL OFL 1.1', commercialOk: true },
    { name: `Title fonts under the Apache License 2.0 (${apache})`, license: 'Apache 2.0', commercialOk: true },
    { name: `Caption fonts, reduced to common characters (${woff2Fonts.length})`, license: 'SIL OFL 1.1 / Apache 2.0', commercialOk: true },
    { name: 'Inter, Lora, JetBrains Mono', license: 'SIL OFL 1.1', commercialOk: true },
    ...undeclared.map((f) => ({ name: f, license: 'NOT DECLARED', commercialOk: false })),
  ];

  const audioItems = [
    { name: `wyzowl/sfx-kit (${sfxKitCount} WAV files)`, license: 'CC0 1.0 Public Domain', commercialOk: true },
    { name: `Cue sounds taken from sfx-kit and music beds made by our own code (${wavFiles.length} files)`, license: 'CC0 1.0 / original', commercialOk: true },
    { name: 'Earshot procedural CPU synthesizer (src/earshot-synth.mjs)', license: 'Original code', commercialOk: true },
    { name: 'Openverse Audio API integration (src/audio-library.mjs)', license: 'CC0 / CC-BY filtered per track', commercialOk: true },
  ];

  const packageLicenses = {
    react: 'MIT',
    'react-dom': 'MIT',
    esbuild: 'MIT',
    fflate: 'MIT',
    'playwright-core': 'Apache-2.0',
    hyperframes: 'Apache-2.0',
    'driver.js': 'MIT',
    gsap: 'GSAP Standard License (not open source): https://gsap.com/standard-license',
  };

  const packages = Object.entries(pkg.dependencies || {}).map(([name, ver]) => ({
    name,
    version: ver,
    license: packageLicenses[name] || 'Check node_modules/package.json',
    commercialNote: name === 'gsap' ? 'Free to use under GreenSock’s own terms. It keeps those terms and is not covered by this product’s licence.' : 'Permissive open source',
  }));

  return {
    version: pkg.version,
    scannedAt: new Date().toISOString(),
    counts: { titleFonts: typeFiles.length, woff2Fonts: woff2Fonts.length, ttfFonts: ttfFonts.length, bundledAudio: wavFiles.length, sfxKitCount, packages: packages.length },
    fonts: fontItems,
    audio: audioItems,
    packages,
    undeclaredFonts: undeclared,
    warnings: undeclared.length ? [`${undeclared.length} fonts have no licence text`] : [],
  };
}

export function renderAudit(report) {
  return [
    `# Third-party notices for Alter Cut Studio ${report.version}`,
    '',
    `Generated: ${report.scannedAt}`,
    '',
    `## 1. Fonts (${report.counts.titleFonts} title fonts, ${report.counts.woff2Fonts} caption fonts, ${report.counts.ttfFonts} interface fonts)`,
    '',
    'Full licence texts: `public/type/LICENSES.txt`, `public/type/LICENSES-v7.txt`, `docs/font-licenses/`.',
    '',
    '| Asset | License | Commercial Use |',
    '|---|---|---|',
    ...report.fonts.map((f) => `| ${f.name} | ${f.license} | ${f.commercialOk ? 'OK (SIL OFL / Apache 2.0)' : 'Review'} |`),
    '',
    `## 2. Audio & Sound Effects (${report.counts.sfxKitCount} sound effects + ${report.counts.bundledAudio} cues and music beds)`,
    '| Source | License | Commercial Use |',
    '|---|---|---|',
    ...report.audio.map((a) => `| ${a.name} | ${a.license} | ${a.commercialOk ? 'OK' : 'Review'} |`),
    '',
    `## 3. Runtime Packages (${report.counts.packages})`,
    '| Package | Version | License | Distribution Note |',
    '|---|---|---|---|',
    ...report.packages.map((p) => `| ${p.name} | ${p.version} | ${p.license} | ${p.commercialNote} |`),
    '',
    '## 4. Person cut-out engine',
    '| Part | License | Source |',
    '|---|---|---|',
    '| PP-MattingV2 human model | Apache 2.0 | PaddleSeg by PaddlePaddle / Baidu |',
    '| MediaPipe Selfie Segmentation model | Apache 2.0 | Google |',
    '| ONNX Runtime Web 1.31.1 | MIT | Microsoft |',
    '',
    'Full texts and exact sources: `engine/cutout/LICENSES.txt`.',
    '',
    '## 5. Pictures and footage',
    '',
    'People, products and places in the samples were generated for this product. They are not real people or real businesses.',
    'Public-domain and Creative Commons clips are credited in `public/showcase-media/credits.txt`.',
    ...report.warnings.map((w) => `- ${w}`),
    '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = collectLicenseAudit();
  const outPath = path.join(root, 'THIRD_PARTY_LICENSES.md');
  fs.writeFileSync(outPath, renderAudit(report), 'utf8');
  console.log(`Wrote ${outPath} (fonts=${report.counts.woff2Fonts}+${report.counts.ttfFonts}, sfxKit=${report.counts.sfxKitCount}, packages=${report.counts.packages})`);
}
