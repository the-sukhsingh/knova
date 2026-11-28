// Downloads the latin subsets of the product's fonts into public/fonts and writes src/fonts.css.
import fs from 'node:fs';
const FAMILIES = 'family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
fs.mkdirSync('public/fonts', {recursive: true});
const css = await (await fetch(`https://fonts.googleapis.com/css2?${FAMILIES}&display=block`, {headers: {'user-agent': UA}})).text();
let out = '';
for (const block of css.split('/* ').slice(1)) {
  if (!block.startsWith('latin */')) continue;
  const fam = /font-family: '(.*?)'/.exec(block)[1], w = /font-weight: (\d+)/.exec(block)[1], st = /font-style: (\w+)/.exec(block)[1];
  const url = /url\((.*?)\)/.exec(block)[1];
  const name = `${fam.replace(/\s/g, '')}-${w}-${st}.woff2`;
  fs.writeFileSync('public/fonts/' + name, Buffer.from(await (await fetch(url)).arrayBuffer()));
  out += `@font-face{font-family:'${fam}';font-weight:${w};font-style:${st};src:url(fonts/${name}) format('woff2');font-display:block}\n`;
}
fs.writeFileSync('src/fonts.css', out);
console.log(out);
