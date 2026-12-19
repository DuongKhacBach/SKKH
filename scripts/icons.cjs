const fs = require("node:fs");
const sharp = require("sharp");
const svg = fs.readFileSync("src/app/icon.svg", "utf8");
fs.mkdirSync("public/icons", { recursive: true });
fs.mkdirSync("src/components", { recursive: true });
const body = svg
  .slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"))
  .replaceAll("stop-color", "stopColor")
  .replaceAll("stroke-width", "strokeWidth")
  .replaceAll("stroke-linejoin", "strokeLinejoin")
  .replace(/id="(\w+)"/g, 'id={uid+"$1"}')
  .replace(/"url\(#(\w+)\)"/g, '{"url(#"+uid+"$1)"}');
fs.writeFileSync(
  "src/components/BrandLogo.tsx",
  `import {useId} from 'react'
export function BrandLogo({size=44}:{size?:number}){
const uid=useId().replace(/[^a-zA-Z0-9]/g,"")
return <svg className="emblem" style={{width:size,height:size}} aria-hidden="true" viewBox="0 0 128 128">${body}</svg>}`,
);
const installSvg = svg.replace("url(#sea)", "#FFFFFF");
async function generate() {
  for (const [file, size, inner] of [
    ["icon-192x192", 192, 192],
    ["icon-512x512", 512, 512],
    ["maskable-icon-512x512", 512, 358],
    ["apple-touch-icon", 180, 180],
  ]) {
    const image = await sharp(Buffer.from(installSvg))
      .resize(inner)
      .png()
      .toBuffer();
    const pad = (size - inner) / 2;
    await sharp(image)
      .extend({
        top: pad,
        left: pad,
        right: pad,
        bottom: pad,
        background: "#FFFFFF",
      })
      .flatten({ background: "#FFFFFF" })
      .png()
      .toFile("public/icons/" + file + ".png");
  }
}
generate();
