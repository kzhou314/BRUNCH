import { build, context } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const options = {
  entryPoints: ['src/main.tsx', 'src/styles.css'],
  outdir: 'src/assets',
  write: false,
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  legalComments: 'inline',
  loader: { '.woff2': 'dataurl' },
};

if (process.argv.includes('--serve')) {
  const development = await context({ ...options, sourcemap: 'inline' });
  await development.watch();
  const { port } = await development.serve({ host: '127.0.0.1', servedir: 'src' });
  console.log(`Brunch is running at http://127.0.0.1:${port}/`);
} else {
  const result = await build({
    ...options,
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
  const template = await readFile('src/index.html', 'utf8');
  const page = template
    .replace('<!doctype html>', () => `<!doctype html>
<!-- Bundled runtime packages: ${runtimePackages.join(', ')}. Bundled fonts: Fraunces and DM Sans.
${licenseNotice}-->`)
    .replace('<link rel="stylesheet" href="/assets/styles.css">', () => `<style>${style}</style>`)
    .replace('<script defer src="/assets/main.js"></script>', () => `<script>${script}</script>`)
    .replace(/  <script id="dev-reload">[^<]*<\/script>\n/, '');
  await writeFile('Brunch.html', page);
  console.log('Built Brunch.html. Open it directly in your browser.');
}
