import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const result = await build({
  entryPoints: ['src/main.tsx', 'src/styles.css'],
  outdir: 'dist',
  write: false,
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  legalComments: 'inline',
  loader: { '.woff2': 'dataurl' },
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const script = result.outputFiles.find((file) => file.path.endsWith('.js')).text.replace(/<\/script/gi, '<\\/script');
const style = result.outputFiles.find((file) => file.path.endsWith('.css')).text;
const runtimePackages = ['react', 'react-dom', 'scheduler'];
const licenseFiles = [
  ...runtimePackages.map((name) => `node_modules/${name}/LICENSE`),
  'src/fonts/fraunces-OFL.txt',
  'src/fonts/dm-sans-OFL.txt',
];
const licenses = await Promise.all(licenseFiles.map((path) => readFile(path, 'utf8')));
const licenseNotice = [...new Set(licenses)].join('\n');

await writeFile('Brunch.html', `<!doctype html>
<!-- Bundled runtime packages: ${runtimePackages.join(', ')}. Bundled fonts: Fraunces and DM Sans.
${licenseNotice}-->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Practice reviewing AI-written changes for a fictional online shop.">
  <title>Brunch · AI change review</title>
  <style>${style}</style>
</head>
<body>
  <div id="root"></div>
  <noscript>Enable JavaScript to open the Brunch practice workspace.</noscript>
  <script>${script}</script>
</body>
</html>
`);
console.log('Built Brunch.html. Open it directly in your browser.');
