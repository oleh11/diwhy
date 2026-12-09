// Renders DiWHY launcher icons with headless Chrome/Edge into the Android res folders.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const glyph = fs.readFileSync(path.join(__dirname, 'glyph.txt'), 'utf8');
const BG = '#1b1f24';
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
const tmp = path.join(__dirname, '_tmp');
fs.mkdirSync(tmp, { recursive: true });

// kind: fg = adaptive foreground (transparent, 108dp), sq = legacy square, rd = legacy round
function svg(kind) {
  let inner;
  if (kind === 'fg') inner = glyph;
  else {
    const clip = kind === 'rd' ? '<circle cx="54" cy="54" r="54"/>' : '<rect width="108" height="108" rx="24"/>';
    // Legacy icons show the whole 108 canvas, so scale the glyph up a little.
    inner = `<clipPath id="c">${clip}</clipPath><g clip-path="url(#c)"><rect width="108" height="108" fill="${BG}"/>` +
      `<g transform="translate(54 54) scale(1.25) translate(-54 -54)">${glyph}</g></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${inner}</svg>`;
}

function render(kind, px, out) {
  const html = path.join(tmp, `${kind}-${px}.html`);
  fs.writeFileSync(html, `<!DOCTYPE html><html><body style="margin:0;background:transparent;overflow:hidden">` +
    `<div style="width:${px}px;height:${px}px">${svg(kind).replace('<svg ', `<svg width="${px}" height="${px}" `)}</div></body></html>`);
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
    `--window-size=${px},${px}`, `--screenshot=${out}`, 'file:///' + html.split(path.sep).join('/')], { stdio: 'ignore' });
}

const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, s] of Object.entries(dens)) {
  const dir = path.join(res, `mipmap-${d}`);
  render('fg', Math.round(108 * s), path.join(dir, 'ic_launcher_foreground.png'));
  render('sq', Math.round(48 * s), path.join(dir, 'ic_launcher.png'));
  render('rd', Math.round(48 * s), path.join(dir, 'ic_launcher_round.png'));
}
// Store/preview icon
render('sq', 512, path.join(__dirname, 'icon-512.png'));
fs.rmSync(tmp, { recursive: true, force: true });
console.log('done');
