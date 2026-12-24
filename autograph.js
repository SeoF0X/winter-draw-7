// Crop each original to the same portrait viewport. Offsets are measured in
// points from the source's left edge after scaling to 852pt high.
function portraitPlacement(photo) {
  const width = 852 * photo.naturalWidth / photo.naturalHeight;
  const offsets = {'card-base':20,'card-blue':135,'card-suit':23,'card-knit':19,
                   'card-shirt':6,'card-coral':43,'card-stage':84};
  return {width, left:-Math.min(width - 393, offsets[photo.className] ?? (width-393)/2)};
}

function contrastInk(ctx, photo, crop) {
  // Sample just the pixels the strokes actually cover, including the
  // lower Figma gradient. Each covered pixel votes by its ink opacity.
  const probe=document.createElement('canvas');
  probe.width=434;
  probe.height=309;
  const sample=probe.getContext('2d');
  sample.drawImage(photo,2*(crop.left-160),-2*578,2*crop.width,2*852);
  const dim=sample.createLinearGradient(0,218,0,218+330*1.3454);
  dim.addColorStop(0,'#0000');
  dim.addColorStop(.71801/1.3454,'#0009');
  dim.addColorStop(1,'#000c');
  sample.fillStyle=dim;
  sample.fillRect(0,0,434,309);
  const bg=sample.getImageData(0,0,434,309).data;
  sample.clearRect(0,0,434,309);
  sample.drawImage(ctx.canvas,0,0,434,309);
  const ink=sample.getImageData(0,0,434,309).data;
  const linear=c=>c<=10?c/3294.6:((c/255+.055)/1.055)**2.4;
  // A large flourish on a light shirt mustn't drown out a small message
  // on a dark sleeve. Compare the weakest of the three regions for each ink.
  const regions=Array.from({length:3},()=>({weight:0,black:0,white:0}));
  for(let i=0;i<bg.length;i+=4) {
    const weight=ink[i+3]/255;
    if(!weight)continue;
    const l=.2126*linear(bg[i])+.7152*linear(bg[i+1])+.0722*linear(bg[i+2]);
    const pixel=i/4;
    const region=regions[pixel<57*434 ? 0 : pixel%434<287 ? 1 : 2];
    region.weight+=weight;
    region.black+=weight*Math.log((l+.05)/.05);
    region.white+=weight*Math.log(1.05/(l+.05));
  }
  const used=regions.filter(r=>r.weight>0);
  const minimum=color=>Math.min(...used.map(r=>r[color]/r.weight));
  return minimum('white')>minimum('black')?'#fff':'#000';
}

function renderAutograph(canvas, photo, seal, hand, name, message, pen) {
  const ctx=canvas.getContext('2d');
  const crop=portraitPlacement(photo);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  try {
    ctx.scale(canvas.width/434,canvas.height/309);
    ctx.imageSmoothingQuality='high';
    // Only the original signature and the small artist inscription belong
    // to this region. The example recipient and dedication are never drawn.
    ctx.drawImage(seal,0,57,286,210,0,57,286,210);
    const lettering=makeHandwriting(ctx,hand,seal,pen);
    lettering.address(name.trim());
    pen?.sign(ctx);
    lettering.note(message.trim());
    const color=contrastInk(ctx,photo,crop);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle=color;
    ctx.fillRect(0,0,434,309);
    return {...crop,color};
  } finally {
    ctx.restore();
  }
}
