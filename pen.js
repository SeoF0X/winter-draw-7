// The centerline is a timing guide, never a replacement for the original ink.
// Coordinates follow the 434 × 309 transparent autograph supplied with the card.
function makePenMotion(path) {
  const address = [], signature = [], message = [];
  let section = address;
  const lift = ms => section.push({pause:ms});

  function trace(ctx, data, duration) {
    const matrix = ctx.getTransform();
    // A move-to lifts the nib. No connector gets drawn between separate strokes.
    for (const d of data.trim().split(/(?=M)/)) {
      path.setAttribute('d', d);
      const length = path.getTotalLength();
      if (!length) continue;
      const scale = Math.max(Math.hypot(matrix.a,matrix.b), Math.hypot(matrix.c,matrix.d));
      const count = Math.max(3, Math.ceil(length*scale/1.5));
      const points = [];
      let distance = 0;
      for (let i=0; i<=count; i++) {
        const p=path.getPointAtLength(length*i/count);
        const x=p.x*matrix.a+p.y*matrix.c+matrix.e;
        const y=p.x*matrix.b+p.y*matrix.d+matrix.f;
        if (i) distance+=Math.hypot(x-points[i-1].x,y-points[i-1].y);
        points.push({x,y,distance});
      }
      if (distance) section.push({points, distance, ms:duration ?? 9+distance*.48});
    }
  }

  function to(ctx) {
    trace(ctx,'M7 31Q48 11 64 9',110);
    trace(ctx,'M44 14C43 29 41 39 44 43',80);
    trace(ctx,'M53 32C48 33 50 43 57 40C62 37 55 31 53 32',84);
    trace(ctx,'M65 41L66 42',25);
    lift(48);
  }
  function heart(ctx,x) {
    ctx.save();
    ctx.translate(x,0);
    trace(ctx,'M12 22C8 13 1 14 6 10Q9 8 11 14C15 3 22 9 12 22',108);
    trace(ctx,'M11 30L14 30',32);
    ctx.restore();
  }
  function stay(ctx) {
    trace(ctx,'M115 5C115 -3 50 35 76 30C112 23 152 16 119 33L98 44',246);
    trace(ctx,'M136 13L136 29M130 23Q141 18 145 23Q138 31 148 26L154 22L148 56',79);
    heart(ctx,162);
  }

  function sign(ctx) {
    section=signature;
    // Write the large continuous loop, slow down at the reversals, cross it
    // once, then add the two small inscriptions above the right shoulder.
    trace(ctx,'M150 78C133 91 87 131 122 123C154 116 228 94 225 108',206);
    trace(ctx,'M225 108C224 115 114 165 64 211C36 236 21 268 69 255',244);
    trace(ctx,'M69 255C109 242 286 157 273 150C261 143 183 156 130 179',207);
    trace(ctx,'M130 179C85 198 14 253 60 239C100 222 212 180 255 184',216);
    trace(ctx,'M255 184C284 185 100 259 173 238C204 225 254 209 262 213',158);
    trace(ctx,'M262 213C251 224 229 240 244 237L255 235Q255 249 266 244',92);
    lift(72);
    trace(ctx,'M58 142C84 158 112 165 160 195S245 238 281 258',164);
    lift(76);
    trace(ctx,'M200 79C196 78 169 102 185 96Q226 84 191 103',86);
    trace(ctx,'M204 81L210 92M201 90L213 83L215 92L213 86L218 84Q218 91 221 84L225 97',38);
    trace(ctx,'M216 68L227 86M230 67L212 85L237 79L233 75Q242 82 234 59L243 76L252 70L245 71L247 66',72);
    lift(45);
    trace(ctx,'M234 94L239 98M232 100L242 96Q231 110 241 106L244 95L248 104M243 104Q242 114 254 105',38);
    trace(ctx,'M247 98L252 94L257 99M254 90L259 98L248 102Q256 107 262 100M263 88L266 94M266 98L267 99',34);
    section=message;
  }

  function prepare(canvas) {
    const ctx=canvas.getContext('2d');
    const {width,height}=canvas;
    const original=ctx.getImageData(0,0,width,height);
    const pixels=new Uint32Array(original.data.buffer);
    const when=new Uint16Array(pixels.length);
    const best=new Float32Array(pixels.length).fill(Infinity);
    let elapsed=0;
    // Resolve crossings once by assigning pixels to the nearest pen position.
    // A rectangular wipe would reveal the other side of a loop too early.
    function schedule(strokes,limit) {
      if (!strokes.length) return;
      const nibRadiusSq=strokes===signature ? 25 : 6.25;
      const total=strokes.reduce((sum,s)=>sum+(s.pause??s.ms),0);
      const speed=Math.min(1,limit/total);
      for (const s of strokes) {
        if (s.pause) { elapsed+=s.pause*speed; continue; }
        const time=s.ms*speed;
        for (const {x,y,distance} of s.points) {
          const t=distance/s.distance;
          // A little dwell where the pen touches down and lifts off.
          const ms=Math.round(elapsed+time*(t+.38*t*(1-t)*(1-2*t)));
          const x0=Math.max(0,Math.floor(x-16)), x1=Math.min(width-1,Math.ceil(x+16));
          const y0=Math.max(0,Math.floor(y-16)), y1=Math.min(height-1,Math.ceil(y+16));
          for (let py=y0;py<=y1;py++) {
            const dy2=(py+.5-y)**2;
            for (let px=x0,i=py*width+x0;px<=x1;px++,i++) {
              if (!pixels[i]) continue;
              const dist=dy2+(px+.5-x)**2;
              // Ink inside the nib footprint stays down even when another
              // line crosses it later. Only the outer fringe needs refining.
              if (best[i]<=nibRadiusSq || dist+.65>=best[i]) continue;
              best[i]=dist;
              when[i]=ms;
            }
          }
        }
        elapsed+=time;
      }
    }
    schedule(address,1500);
    const nameEnd=Math.ceil(elapsed);
    if (nameEnd) elapsed+=125;
    const signStart=elapsed;
    schedule(signature,2100);
    const signEnd=Math.ceil(elapsed);
    if (message.length) elapsed+=145;
    const noteStart=elapsed;
    schedule(message,2650);
    const duration=Math.ceil(elapsed);
    const buckets=Array.from({length:duration+1},()=>[]);
    for (let i=0;i<pixels.length;i++) {
      if (!pixels[i]) continue;
      // Very faint stray edges in raster samples stay in their own group.
      const end=i<width*114 ? nameEnd : i%width<574 ? signEnd : duration;
      buckets[best[i]===Infinity ? end : when[i]].push(i);
    }
    const frame=ctx.createImageData(width,height);
    const shown=new Uint32Array(frame.data.buffer);
    ctx.clearRect(0,0,width,height);
    let next=0;
    function paint(ms) {
      if(ms>=duration) { ctx.putImageData(original,0,0); return; }
      let left=width,right=-1,top=height,bottom=-1;
      while(next<=ms) {
        for(const i of buckets[next++]) {
          shown[i]=pixels[i];
          const x=i%width,y=(i/width)|0;
          left=Math.min(left,x); right=Math.max(right,x);
          top=Math.min(top,y); bottom=Math.max(bottom,y);
        }
      }
      if (right>=0) ctx.putImageData(frame,0,0,left,top,right-left+1,bottom-top+1);
    }
    function play(start) {
      return new Promise(resolve=>{
        function tick(now) {
          const ms=now-start;
          if (ms>=0) paint(ms);
          if (ms>=duration) resolve();
          else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
    return {duration,nameEnd,signStart,signEnd,noteStart,paint,play};
  }

  return {to,stay,heart,lift,trace,sign,prepare};
}
