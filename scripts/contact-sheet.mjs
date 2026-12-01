import sharp from "sharp"; import fs from "fs"; import path from "path";
const dir=process.argv[2]; const files=fs.readdirSync(dir).filter(f=>f.endsWith(".jpg")).sort();
const W=260,H=180,cols=6; const rows=Math.ceil(files.length/cols);
const comps=[];
for(let i=0;i<files.length;i++){const buf=await sharp(path.join(dir,files[i])).resize(W,H,{fit:"cover"}).toBuffer();
const lbl=Buffer.from(`<svg width="${W}" height="20"><rect width="${W}" height="20" fill="black"/><text x="4" y="14" font-size="12" fill="yellow" font-family="Arial">${i}: ${files[i].replace(/-trek|-pdf|-hemkund-sahib|-i0/g,"").slice(0,30)}</text></svg>`);
comps.push({input:buf,left:(i%cols)*W,top:Math.floor(i/cols)*(H+20)+20},{input:lbl,left:(i%cols)*W,top:Math.floor(i/cols)*(H+20)});}
await sharp({create:{width:W*cols,height:rows*(H+20),channels:3,background:"#222"}}).composite(comps).jpeg({quality:75}).toFile(process.argv[3]);
