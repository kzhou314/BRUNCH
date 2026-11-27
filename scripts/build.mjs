import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const result = await build({
  entryPoints: ['src/main.tsx'],
  write: false,
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  legalComments: 'inline',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const script = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const style = await readFile('src/styles.css', 'utf8');
const runtimePackages = ['react', 'react-dom', 'scheduler'];
const licenses = await Promise.all(
  runtimePackages.map((name) => readFile(`node_modules/${name}/LICENSE`, 'utf8')),
);
const licenseNotice = [...new Set(licenses)].join('\n');

await writeFile('Brunch.html', `<!doctype html>
<!-- Bundled runtime packages: ${runtimePackages.join(', ')}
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
