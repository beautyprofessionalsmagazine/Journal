/** Real, labelled local-review creatives. No database or production writes. */
import sharp from 'sharp';
import ffmpeg from 'ffmpeg-static';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const directory='tests/fixtures/advertising';
await mkdir(directory,{recursive:true});
const wordmark=await sharp('public/images/velvet/wordmark.webp').png().toBuffer();
async function frames(width,height){
 const result=[]; const artWidth=Math.round(width*.55);
 const artwork=await sharp('public/images/velvet/hero.webp').resize(artWidth+24,height+24,{fit:'cover'}).png().toBuffer();
 const logo=await sharp(wordmark).resize(Math.round(width*.36),Math.round(height*.42),{fit:'inside'}).toBuffer();
 for(let index=0;index<16;index++){
  const shift=Math.round(12+10*Math.sin(index/16*Math.PI*2));
  const crop=await sharp(artwork).extract({left:shift,top:12,width:artWidth,height}).png().toBuffer();
  const label=Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><text x="${Math.round(width*.035)}" y="${Math.round(height*.84)}" font-family="sans-serif" font-size="${height<110?9:12}" fill="#626B4D">LOCAL PREVIEW</text></svg>`);
  result.push(await sharp({create:{width,height,channels:3,background:'#F6F2EC'}}).composite([{input:crop,left:width-artWidth,top:0},{input:logo,left:Math.round(width*.035),top:Math.round(height*.19)},{input:label}]).removeAlpha().raw().toBuffer());
 }
 return result;
}
for(const [name,width,height] of [['top',970,90],['top-mobile',320,100],['section',970,250],['rectangle',300,250],['video',640,360]]){
 const images=await frames(width,height);
 await sharp(images[0],{raw:{width,height,channels:3}}).png().toFile(`${directory}/velvet-${name}.png`);
 if(name!=='video') await sharp(Buffer.concat(images),{raw:{width,height:height*images.length,pageHeight:height,channels:3}}).gif({delay:125,loop:0,colours:128}).toFile(`${directory}/velvet-${name}.gif`);
}
for(const extension of ['jpeg','webp','avif'])await sharp(`${directory}/velvet-rectangle.png`).toFormat(extension).toFile(`${directory}/velvet-rectangle.${extension}`);
if(!ffmpeg)throw Error('FFmpeg unavailable');
execFileSync(ffmpeg,['-y','-loop','1','-i',`${directory}/velvet-video.png`,'-t','3','-vf',"scale=660:372,crop=640:360:x='10+8*sin(t*2)':y=6",'-r','12','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',`${directory}/velvet-video.mp4`],{stdio:'ignore'});
await writeFile(`${directory}/velvet-captions.vtt`,'WEBVTT\n\n00:00.000 --> 00:03.000\nVelvet. Local advertising preview.\n');
console.log(`Created actual-size GIF, JPG, PNG, WebP, AVIF, MP4 and WebVTT review files in ${directory}.`);
