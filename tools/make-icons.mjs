// アプリのアイコン(images/app/)と、LINE などでリンクを送ったときの絵(images/share.jpg)を、ゲームの3Dの売り場から作る。
// 使い方: npm i --no-save puppeteer-core のあと、 node tools/make-icons.mjs [Chromeの場所]
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const puppeteer = (await import(pathToFileURL(createRequire(join(process.cwd(), 'x.js')).resolve('puppeteer-core')).href)).default;
const browser = await puppeteer.launch({ executablePath: process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 1024 });
await page.evaluateOnNewDocument(() => { let s = 20; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }); // いつも同じ人たちが並ぶように
await page.goto(pathToFileURL(join(root, 'index.html')).href);
await page.waitForFunction('window.DBG?.G', { timeout: 40000 });
await new Promise((r) => setTimeout(r, 2500));

// at=最後尾から見たカメラの位置(右, 高さ, 手前)、to=見る先、fov=広さ
const draw = (w, h, at, to, fov, title) => page.evaluate(async (w, h, at, to, fov, title) => {
  const T = await import('three'), { renderer: r, scene, people, G } = DBG, n = Math.max(w, 1024), m = Math.round(n * h / w);
  r.setAnimationLoop(null); r.setPixelRatio(1); r.setSize(n, m, false);
  const [a, b] = G.tags.map((t) => t.position), x0 = (a.x + b.x) / 2, z0 = Math.max(a.z, b.z);
  const cam = new T.PerspectiveCamera(fov, n / m, .1, 400); cam.position.set(x0 + at[0], at[1], z0 + at[2]); cam.lookAt(x0 + to[0], to[1], z0 + to[2]); cam.updateMatrixWorld();
  people.opt.dist = [30, 40, 60]; people.update(0, cam);
  for (const p of people.list) p.object.visible = p.object.position.z < z0 + .6; // 手前を歩く人は、列をかくすので出さない
  for (const o of scene.children) if (o.position.z < -40) o.visible = !!title; // 小さいアイコンでは、背景を空だけにして見やすくする
  G.tags.forEach((t, k) => { t.userData.s ??= t.scale.clone(); t.userData.p ??= t.position.clone(); t.scale.copy(t.userData.s).multiplyScalar(title ? 1 : 1.12); t.position.copy(t.userData.p); if (!title) t.position.y -= .12; });
  r.shadowMap.needsUpdate = true; r.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(r.domElement, 0, 0, w, h);
  if (title) {
    await document.fonts.load('900 100px "M PLUS Rounded 1c"', 'どっちの列が早い？3D'); y.lineJoin = 'round'; y.textAlign = 'center';
    for (const [t, tx, ty, f, col] of title) { y.font = `900 ${f}px "M PLUS Rounded 1c"`; y.lineWidth = f * .24; y.strokeStyle = '#16243a'; y.strokeText(t, tx, ty); y.fillStyle = col; y.fillText(t, tx, ty); }
  }
  return c.toDataURL(title ? 'image/jpeg' : 'image/png', .88).split(',')[1];
}, w, h, at, to, fov, title);
const big = [[0, 1.35, 4], [0, 1.17, 0], 24], small = [[0, 1.4, 4.4], [0, 1.12, 0], 31]; // まるく切られる端末のために、控えめな大きさも作る
const out = (name, data) => writeFile(join(root, 'images', name), Buffer.from(data, 'base64'));
await mkdir(join(root, 'images/app'), { recursive: true });
for (const [name, size, look] of [['192', 192, big], ['512', 512, big], ['round', 512, small], ['apple', 180, big]]) await out(`app/${name}.png`, await draw(size, size, ...look));
await out('share.jpg', await draw(1200, 630, [1.1, 1.9, 6.4], [1.1, 2.05, 0], 30, [['どっちの列が早い？', 520, 130, 100, '#fff'], ['3D', 1075, 130, 100, '#ffe14d']]));
await browser.close();
