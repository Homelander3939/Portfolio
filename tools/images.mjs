// Regenerate the smaller image sizes after replacing a project screenshot, the portrait or the mark.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { profile } from './content.mjs'
import { loadPosts } from './blog-content.mjs'
import { coverWidths, phoneWidths, portraitWidths, screenWidths, sized } from './image-sizes.mjs'

const assets = fileURLToPath(new URL('../assets/',import.meta.url))
async function resize(name,widths) {
  for (const width of widths) {
    const info = await sharp(assets+name).resize({width,withoutEnlargement:true}).webp({quality:80,effort:6}).toFile(assets+sized(name,width))
    console.log(sized(name,width),Math.round(info.size/1024)+' KB')
  }
}
await resize('anania-devsurashvili.webp',portraitWidths)
for (const {slug} of profile('en').projects) {
  await resize(slug+'.webp',screenWidths)
  await resize(slug+'-mobile.webp',phoneWidths)
}
// Article covers uploaded in the editor get these sizes when the article is published.
for (const {image} of loadPosts(fileURLToPath(new URL('../',import.meta.url)))) {
  if (image.startsWith('assets/blog/')) await resize(image.slice('assets/'.length),coverWidths)
}

const mark = readFileSync(assets+'mark.svg')
const icon = async size => {
  const inner = Math.round(size*.72)
  const logo = await sharp(mark,{density:600}).resize({width:inner,height:inner,fit:'contain',background:'#0000'}).png().toBuffer()
  return sharp({create:{width:size,height:size,channels:4,background:'#0b0b0c'}}).composite([{input:logo}]).png({compressionLevel:9}).toBuffer()
}
writeFileSync(assets+'apple-touch-icon.png',await icon(180))
// An ICO file can wrap a PNG directly.
const png = await icon(48)
const header = Buffer.alloc(22)
header.writeUInt16LE(1,2)
header.writeUInt16LE(1,4)
header.set([48,48,0,0],6)
header.writeUInt16LE(1,10)
header.writeUInt16LE(32,12)
header.writeUInt32LE(png.length,14)
header.writeUInt32LE(22,18)
writeFileSync(assets+'favicon.ico',Buffer.concat([header,png]))
