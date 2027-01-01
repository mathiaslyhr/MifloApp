// Generates the app icon: the same glowing ball as mathiaslyhr.dk, in purple.
//
//   npm run icons
//
// Two shapes of one mark:
//   the ball   a circle, used inside the app, on the launch screen and on
//              Android's round launchers (keep in step with src/core/ui/Mark.tsx)
//   the tile   the same light filling a whole square. iOS and Android cut the
//              corners themselves, so the file must be square and opaque.

import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Deep purple at the bottom left to near white at the top right. */
const STOPS = [
  [0, '#5A35E8'],
  [0.18, '#633FEB'],
  [0.32, '#7A58F4'],
  [0.47, '#9C82FB'],
  [0.6, '#BFADFF'],
  [0.72, '#DFD6FF'],
  [0.85, '#F0EBFF'],
  [1, '#FDFCFF'],
];
const SHADE = '#3A1FB0';

const fill = `<linearGradient id="fill" x1="0" y1="1" x2="1" y2="0">${STOPS.map(
  ([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`,
).join('')}</linearGradient>`;

const ball = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100">
  <defs>${fill}
    <radialGradient id="shade"><stop offset=".55" stop-color="${SHADE}" stop-opacity="0"/><stop offset="1" stop-color="${SHADE}" stop-opacity=".44"/></radialGradient>
    <radialGradient id="rim"><stop offset=".86" stop-color="#fff" stop-opacity="0"/><stop offset=".95" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".85"/></radialGradient>
  </defs>
  <circle cx="50" cy="50" r="48" fill="url(#fill)"/>
  <circle cx="50" cy="50" r="48" fill="url(#shade)"/>
  <circle cx="50" cy="50" r="48" fill="url(#rim)"/>
</svg>`;

// Shade and rim follow the phone's own rounded corner (22.4% of the side), and
// run out past it, so no cut ever shows a hard line.
const frame = (inset, r) =>
  `M-20-20H120V120H-20ZM${inset + r} ${inset}H${100 - inset - r}A${r} ${r} 0 0 1 ${100 - inset} ${inset + r}V${100 - inset - r}A${r} ${r} 0 0 1 ${100 - inset - r} ${100 - inset}H${inset + r}A${r} ${r} 0 0 1 ${inset} ${100 - inset - r}V${inset + r}A${r} ${r} 0 0 1 ${inset + r} ${inset}Z`;
const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100">
  <defs>${fill}
    <filter id="wide" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="thin" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.5"/></filter>
  </defs>
  <rect width="100" height="100" fill="url(#fill)"/>
  <path d="${frame(3, 20)}" fill="${SHADE}" fill-rule="evenodd" opacity=".5" filter="url(#wide)"/>
  <path d="${frame(2.2, 20.6)}" fill="#fff" fill-rule="evenodd" opacity=".95" filter="url(#thin)"/>
</svg>`;

const draw = (svg, size) => sharp(Buffer.from(svg)).resize(size, size);
const save = async (image, path) => writeFileSync(resolve(root, path), await image.png().toBuffer());

const ios = 'ios/Miflo/Images.xcassets';
await save(draw(tile, 1024).removeAlpha(), `${ios}/AppIcon.appiconset/icon-1024.png`);
for (const [suffix, size] of [['', 120], ['@2x', 240], ['@3x', 360]]) {
  await save(draw(ball, size), `${ios}/LaunchLogo.imageset/launch-logo${suffix}.png`);
}
for (const [density, size] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  const dir = `android/app/src/main/res/mipmap-${density}`;
  await save(draw(tile, size).removeAlpha(), `${dir}/ic_launcher.png`);
  await save(draw(ball, size), `${dir}/ic_launcher_round.png`);
}
console.log('Icons written for iOS and Android.');
