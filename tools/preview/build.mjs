// Bundles the app for the browser into out/index.html. See README.md.
import {build} from 'esbuild';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';

const here = import.meta.dirname;
const root = join(here, '../..');
const require = createRequire(join(here, 'package.json'));
const NATIVE = /haptic-feedback|notifee|keychain|@sentry|push-notification|image-picker/;

const web = {
  name: 'web',
  setup(b) {
    b.onResolve({filter: /^react-native$/}, () => ({path: join(here, 'react-native.js')}));
    b.onResolve({filter: /^react-native-safe-area-context$/}, () => ({path: join(here, 'safe-area.jsx')}));
    // One copy of React, whoever asks.
    b.onResolve({filter: /^(react|react-dom)(\/.*)?$/}, a => ({path: require.resolve(a.path)}));
    // Never the real server from here.
    b.onResolve({filter: /supabase\/client$/}, a => ({path: a.path, namespace: 'offline'}));
    b.onLoad({filter: /.*/, namespace: 'offline'}, () => ({
      contents: 'export const supabase = null; export const ensureSession = async () => new URLSearchParams(location.search).get("me") ?? "You"; export const clearSession = async () => {};',
    }));
    // Matches live in the browser, so two tabs can play each other.
    b.onResolve({filter: /\/roomService$/}, a => ({path: join(here, 'rooms.js')}));
    b.onResolve({filter: /^real-room-service$/}, () => ({path: join(root, 'src/core/rooms/roomService.ts')}));
    b.onResolve({filter: /\/socialService$/}, a => ({path: join(here, 'friends.js')}));
    b.onResolve({filter: /^real-social-service$/}, () => ({path: join(root, 'src/core/social/socialService.ts')}));
    // Native modules answer everything with nothing.
    b.onResolve({filter: NATIVE}, a => ({path: a.path, namespace: 'native'}));
    b.onLoad({filter: /.*/, namespace: 'native'}, () => ({
      contents: 'module.exports = new Proxy({}, {get: (_, k) => (k === "__esModule" ? false : () => Promise.resolve(null))})',
    }));
  },
};

const {outputFiles} = await build({
  entryPoints: [join(here, 'entry.jsx')],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  jsx: 'automatic',
  nodePaths: [join(root, 'node_modules')],
  plugins: [web],
  mainFields: ['browser', 'module', 'main'],
  resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.json'],
  loader: {'.js': 'jsx', '.png': 'dataurl', '.webp': 'dataurl'},
  define: {__DEV__: 'false', 'process.env.NODE_ENV': '"production"', global: 'window'},
  logLevel: 'error',
});

const font = n =>
  `@font-face{font-family:FunnelSans-${n};src:url(data:font/ttf;base64,${readFileSync(join(root, `assets/fonts/FunnelSans-${n}.ttf`)).toString('base64')})}`;
const html = readFileSync(join(here, 'page.html'), 'utf8')
  .replace('/*fonts*/', ['Regular', 'Medium', 'SemiBold'].map(font).join(''))
  .replace('/*app*/', () => outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
mkdirSync(join(here, 'out'), {recursive: true});
writeFileSync(join(here, 'out/index.html'), html);
