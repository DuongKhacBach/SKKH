const fs = require("node:fs");
const sharp = require("sharp");
const source = fs.readFileSync("scripts/academy.jpg").toString("base64");

// The original seal is slightly elliptical. Clip just inside its outer gold rim.
async function icon(size, scale, name) {
  const radius = 512 * scale;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="1024">
  <defs>
    <clipPath id="seal"><ellipse cx="636" cy="590" rx="592" ry="584"/></clipPath>
  </defs>
  <rect width="1024" height="1024" fill="#033485"/>
  <g transform="translate(512 512) scale(${radius / 592} ${radius / 584}) translate(-636 -590)">
    <image clip-path="url(#seal)" width="1280" height="1207" xlink:href="data:image/jpeg;base64,${source}"/>
  </g></svg>`;
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png()
    .toFile("public/icons/" + name + ".png");
}
async function generate() {
  fs.mkdirSync("public/icons", { recursive: true });
  await icon(512, 0.94, "icon-512x512");
  await icon(192, 0.94, "icon-192x192");
  await icon(512, 0.78, "maskable-icon-512x512");
  await icon(180, 0.9, "apple-touch-icon");
}
generate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
