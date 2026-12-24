// Handwriting from 22223.jpg. Keep intact words, then syllables, then pieces
// of the pen strokes. These coordinates are a 5x view of the note at (380,135).
const makeHandwriting = (() => {
  const words = {
    덕분에:[19,41,293,148], 행복했던:[355,19,758,149], 한:[61,241,188,386],
    해:[215,254,355,356], 내년엔:[25,459,384,568], 더:[498,439,608,530],
    따뜻한:[99,641,455,762], 우리가:[515,624,813,735], 될:[77,836,195,957],
    수:[195,842,303,965], 있도록:[357,803,595,930], 노력할게요:[158,980,581,1105],
    사랑합니다:[170,1151,613,1278], 사랑:[173,1157,340,1279],
    덕:[20,39,124,148], 분:[125,45,192,151], 에:[194,42,294,120],
    던:[670,32,758,150], 내:[29,476,156,566], 년:[156,467,281,562],
    엔:[278,456,385,565], 따:[101,649,235,746],
    우:[515,623,607,732],
    있:[363,814,452,931], 도:[451,833,519,921], 록:[519,805,594,926],
    노:[159,982,237,1100], 사:[174,1160,257,1276], 다:[503,1158,610,1246]
  };
  // Source cutouts. The small ending ㄴ and ㅇ are different gestures
  // from the ones at the beginning of a syllable.
  const parts = {
    ㄱ:[526,882,589,924], ㄴ:[30,482,94,557], ㄹ:[608,634,691,715],
    ㅇ:[361,74,433,125],
    ㅎ:[61,244,136,354], ㅏ:[754,630,813,712],
    ㅐ:[92,485,155,562], ㅕ:[207,462,266,521], ㅣ:[261,45,291,119],
    ㅜ:[521,675,613,732],
    endN:[111,346,184,385], endO:[68,304,133,342], endS:[363,875,462,931],
    heart:[620,1148,684,1209]
  };
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const vowels = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
  const finals = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const doubles = {ㄲ:'ㄱㄱ',ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',
    ㄽ:'ㄹㅅ',ㄾ:'ㄹㅌ',ㄿ:'ㄹㅍ',ㅀ:'ㄹㅎ',ㅄ:'ㅂㅅ',ㄸ:'ㄷㄷ',ㅃ:'ㅂㅂ',ㅆ:'ㅅㅅ',ㅉ:'ㅈㅈ'};
  const mixed = {ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ'};
  // Traces for joined or missing strokes. Coordinates are in a 10-unit box.
  // Preserve the ascending crossbars, hooked corners and asymmetric terminals.
  const strokes = {
    ㅅ:'M1.1 9Q3.3 6.6 4.6 1.2Q5.6 4.5 9.2 6.5',
    ㅂ:'M.9 1Q1.1 5 2 8.5Q6 9.4 8.7 7.5M8.7 .6Q8 5 9.2 9M1.3 4.4L8 4',
    ㄷ:'M.8 2Q4 1.7 8.9 .8M1.7 2Q.9 6 1.4 8.7Q2.2 10 9.1 8',
    ㅁ:'M1.4 1.9L2 8.6M1 1.9Q5 .4 8.8 1.1Q9.4 4.9 8.9 8.9M1 9Q4 8.3 8.7 8',
    ㅈ:'M.7 2Q4.4 2 9 1M6 2Q5 6 1 9.2M5.5 5Q7.2 6.9 9.4 8.2',
    ㅊ:'M4 .6L5.5 2 M.7 4Q4.4 3.7 9 3M6 3.8Q5 6.9 1 9.1M5.4 6L9.1 8.3',
    ㅋ:'M.7 2Q5 1.6 9 1Q9.3 5 8 9.5M1.6 6L8.4 5',
    ㅌ:'M1 2Q5 1.3 8.5 1M1.8 1.7Q.9 6.3 1.7 9Q5 9.3 9 8M1.9 5.5L7.7 4.8',
    ㅍ:'M.6 2L9.2 1M2.8 2L3.8 8.4M7.3 1.9L6.1 8.6M.6 9L9.3 8',
    ㅓ:'M.4 5.1Q4.5 5.3 8 4.4M7.8 .9Q7.7 5 9 9.4',
    ㅑ:'M1.8 .6Q1.4 4.7 2.7 9.4M2.4 3.7L8 3M2 6.3L9 5.8',
    ㅗ:'M5.2 1Q4.4 5 4.5 8.1M1 8.5Q5.5 9 9.2 7.9',
    ㅡ:'M1 5.9Q4.5 6.4 9.1 4.7',
    ㅛ:'M2.3 1.1L3.5 8.4M7.7 .8L7.3 8.2M.3 9.1L9.6 8',
    ㅠ:'M.4 1.9L9.7 1M3.3 2L2.4 9M7.1 1.5Q6.8 6.2 7.8 9.1',
    ㅆ:'M.5 8.6L2.1 1.1L5.1 6.8Q6.4 .2 7.4 1.6L9.6 8'
  };
  // Latin pen trajectories use the long leading strokes of To. Stay and
  // the compact connecting strokes in the small lettering above the autograph.
  const latin = {
    A:'M0 9Q3 4 7 0L8.5 9M.6 6L10 4.9',
    B:'M2 1L1 9M0 2C10 -3 12 3 3 5C14 2 9 10 .8 9',
    C:'M9 2C9 -2 0 2 1 7Q1 11 10 7',
    D:'M2.8 1L1.6 9M0 2C13 -4 12 8 1 9',
    E:'M9 .6Q.5 .2 2.8 4.9Q-3 11 9 8M1 5L8 4',
    F:'M0 2L10 .2M4 .9L2 10M.8 5.8L8 4.3',
    G:'M9 2C8 -2 0 2 1 8C2 11 8 7 8 5L5 6L10 5L8 10',
    H:'M2 .4L.9 9.5M9 .2L7.7 9.1M0 5.5L10 4',
    I:'M1 1L9 .1M5 1L3.5 9M0 9.6L9 8.2',
    J:'M0 1.8L10 .1M7 1Q5 14 .3 7',
    K:'M2 1L1 9M9 .5L1 6L9 9', L:'M3 .3Q1.8 5.5 1 9Q4 9.4 10 8',
    M:'M0 9L2 1L4.7 6L9 .4L9.3 9', N:'M.7 9.4L2 .8L7.8 9L10 0',
    O:'M6 .5C0 .2 -2 11 5 9C10 7 12 -.5 5 1',
    P:'M2.2 1L1 9.6M0 2C12 -4 13 5 2 5.5',
    Q:'M6 .4C0 0 -1 11 5 9C10 7 12 -1 5 1M5 6L10 10',
    R:'M2.4 1L1 9M0 2C11 -3 13 4 3 5L9 9',
    S:'M7 .3C5 -.8 -4 7 2 5.8C16 2.5 8 5.9 4 9.8',
    T:'M0 4Q5 1 10 .1M6.2 1Q5.7 9.5 6.5 9.8',
    U:'M2 .9C-2 14 6 10 9 .5L8.7 9',V:'M1 .8L3.7 9L10 .1',
    W:'M.5 1L2 9L5 4L7 9L10 .3',X:'M1 1L9 9M10 0L0 10',
    Y:'M0 1L4 5L9 0M4 5L3 10',Z:'M0 1L9 .4L.4 9.5L10 8',
    a:'M8 5C6 1 -3 11 3 9Q6.5 8 8 4Q6 10 10 8',
    b:'M1 9Q7 -3 3 .7L1 8C11 -2 12 10 2 9',
    c:'M8 5C7 1 0 6 1 8Q2 11 10 7',d:'M7 5C6 .6 -4 12 4 8L9 0L7 9L10 8',
    e:'M.7 7Q11 5 7 3.7C1.4 3.1 -3 13 10 7.6',
    f:'M9 1Q6 -3 3 6L1 11M0 6L9 4',g:'M8 5C5 1 -4 12 5 8L8.5 4Q6.9 16 .4 11',
    h:'M1 9L4 .3L1 8Q9 -.1 8 7Q6 10 10 8',i:'M4 4L3 8Q3 10 8 7M5 1L5.3 1.4',
    j:'M7 4Q6 16 0 10M8 .5L8.4 1', k:'M1 9L4 0M9 3L2 7Q8 10 10 8',
    l:'M1 7Q10 -2 6 0Q-1 12 9 8',m:'M0 9L1 4L1 8Q5 0 4.6 8Q10 0 8.8 8L10 7',
    n:'M.5 9L1.5 4L1.5 8Q10 -1 8 8Q8 9 10 8',
    o:'M3 4C-2 12 11 10 8 6Q6 3 3 4',p:'M3 4L1 12M2 7Q9 0 9 6Q9 9 3 9',
    q:'M8 5C7 1 -3 10 3 9L8 4L6 12',r:'M1 9L2 4L1.9 8Q4 2 9 4',
    s:'M8 4Q5 2 1 6Q15 5 1 9',t:'M5 1L4 8Q4 10 9 7M0 5L10 4',
    u:'M1 4Q-1 14 8 4L7 8Q7 10 10 8',v:'M1 4L3 9Q8 6 9 3',
    w:'M0 4L1 9L5 5L6 9Q9 7 10 3',x:'M1 4L9 9M9 3L.2 9',y:'M1 4Q0 10 8 4L6 12',
    z:'M0 4L9 3.6L1 9L10 8',
    0:'M6 .4C0 .2 -2 11 5 9C10 7 12 0 5 1',1:'M1 3L6 .5L5 9',
    2:'M1 3C7 -4 14 2 1 9L10 8',3:'M1 2Q13 -3 4 5Q14 5 1 9',
    4:'M5 .5L0 6L10 5M8 2L7 10',5:'M9 .3L2 1L1 5C9 2 13 9 1 9',
    6:'M9 0Q-1 4 2 9C10 11 13 1 2 6',7:'M0 1L10 .4L4 10',
    8:'M4 5C16 0 1 -2 2 3C3 6 11 6 8 9C1 12 -3 7 4 5',9:'M9 2C5 -3 -4 8 5 6L9 2L7 10',
    '!':'M4 .2L5 6M5.4 9L5.6 9.3','?':'M1 2C4 -2 14 1 6 5L5 6.5M5 9L5.4 9.2',
    '.':'M4.8 8.8L5.2 9.2',',':'M5 8L3 11','~':'M0 6Q3 3 5 5T10 4',
    '-':'M0 5L10 4','+':'M0 5L10 4M5 1L5 9',':':'M5 3L5.2 3M5 8L5.4 8',
    "'":'M5 .5L4 3','"':'M3 .6L2 3M8 0L7 3','/':'M9 0L1 10',
    '(':'M8 0Q-2 6 7 10',')':'M2 0Q12 4 3 10','^':'M0 6L5 2L10 6',
    '♡':'M5 9C-5 2 2 -1 5 3C9 -3 14 3 5 9',
    '#':'M4 0L2 10M8 0L6 10M.8 4L10 3M0 7L9 6',
    '@':'M6 4C3 1 1 9 5 6L6 3C5 12 14 1 6 1C0 0 -3 11 8 9',
    '%':'M1 9L9 .5M2 .8A1.5 1.5 0 1 0 2.1 .8M8 6A1.5 1.5 0 1 0 8.1 6',
    '&':'M9 5C1 15 -3 6 5 4C12 0 1 -2 3 3Q5 7 10 10',
    '*':'M1 5L9 3M2 1L8 8M6 .6L3 9','_':'M0 9L10 8.4',
    '=':'M0 4L10 3M0 7L10 6','<':'M9 1L1 5L9 9','>':'M1 1L9 5L1 9',
    '[':'M8 1L2 1L1 9L8 9',']':'M2 1L8 1L9 9L2 9',
    '{':'M8 0Q4 0 5 3L2 5L5 6Q4 10 9 10','}':'M2 0Q6 0 5 3L8 5L5 6Q6 10 1 10',
    ';':'M5 3L5.2 3M5 7L3 10','|':'M5 0L5 10','\\':'M1 0L9 10','`':'M3 0L6 2',
    '₩':'M0 1L2 9L5 4L7 9L10 .3M0 4L10 3M0 6L10 5',
    '$':'M9 2C4 -1 -2 4 5 5C12 5 6 11 1 8M6 0L4 10',
    '€':'M10 1C1 -2 0 12 10 8M0 4L8 3.5M0 6L7 5.5',
    '£':'M8 2Q4 -1 3 3L4 7L1 9L10 8M1 5L7 4','¥':'M1 1L5 5L9 0M5 4L5 10M1 5L9 4M1 7L9 6'
  };
  // Monochrome pen doodles for the symbols on the prototype keyboard.
  const star='M5 .6L6 4L10 4L7 6L8 10L5 7L1 9L3 6L0 4L4 4Z';
  const sparkle='M5 0Q5 4 10 5Q5 5 5 10Q5 5 0 5Q5 4 5 0Z';
  const icons={
    '…':'M1 7L1.3 7.3M5 7L5.3 7.3M9 7L9.3 7.3',
    '✨':sparkle,'✦':sparkle,'⭐':star,'☆':star,'★':star,'🌟':star,'💫':star,
    '💎':'M.5 4L3 1L7 1L9.5 4L5 9Z M.5 4L9 4M3 1L5 9L7 1',
    '🌙':'M5 .5C-2 1 0 12 9 8Q2 7 5 .5Z',
    '🌈':'M0 8C1 -2 10 0 10 8M2 8C2 2 8 2 8 8M4 8Q5 5 6 8',
    '💌':'M0 2H10V9H0ZM0 2L5 6L10 2M5 6C0 3 5 3 5 4C6 2 9 3 5 6',
    '🎁':'M1 4H9V9H1ZM5 4V9M0 6H10M5 4C-1 2 4 -2 5 4C6 -2 11 2 5 4',
    '🎂':'M1 5H9V9H1ZM1 6Q3 9 5 6Q7 9 9 6M5 5V3M5 2L5 .5',
    '🌸':'M5 4C1 -2 9 -1 6 4C12 0 11 8 6 6C11 10 4 11 5 6C2 13 -1 6 4 6C-2 6 0 1 5 4',
    '💐':'M4 9L2 4M5 9L5 3M5 9L9 4M1 2Q3 1 2 4Q0 4 1 2M4 2Q5 0 6 2Q5 4 4 2M7 3Q10 1 9 4Q6 5 7 3',
    '🍀':'M5 5C-5 4 4 -4 5 5C6 -4 15 5 5 5C14 6 5 13 5 5C5 13 -4 6 5 5M5 5L4 10',
    '🎀':'M5 5C-1 -1 -1 11 5 5C11 -1 11 11 5 5L2 10M5 5L8 10',
    '🔥':'M4 9Q0 8 2 3L3 5Q5 3 5 0Q12 8 6 9Q7 7 5 6Z',
    '🎉':'M1 9L3 3L8 7ZM2 6L4 8M5 3L6 0M7 4L9 2M8 5L10 5',
    '🫶':'M1 8L.6 4Q1 1 3 2L5 4Q7 0 9 3L9 8M5 8C-2 4 4 3 5 5C6 3 11 4 5 8Z',
    '👍':'M1 5H3Q6 2 5 1Q7 0 6 4L9 4Q10 9 7 9H1ZM3 5V9',
    '👏':'M1 8Q1 5 3 3L4 5Q8 -1 7 4L9 3Q9 8 4 9ZM2 2L1 1M4 2L4 0',
    '🙌':'M.5 3V6L3 9L4 6V4M2 3V6M6 4V6L7 9L9 6V3M8 3V6M5 2V0',
    '🙏':'M0 9Q3 7 4 1L5 1V7L2 10M10 9Q7 7 6 1L5 1V7L8 10'
  };
  const faces='😀😊🥹😍🥰😘🥳🤩😎😆😄😋🙂🤗😇🤭😜😻🐶🐱🐰😂🤣😁😅😃😉😌😭🥺😢';
  function expression(s) {
    const outline='M5 .8C-1 .8 -1 9 5 9.2C11 9 11 .6 5 .8Z';
    const eyes='😍🥰😻'.includes(s)?'M3 5Q0 2 3 3Q6 2 3 5M7 5Q4 2 7 3Q10 2 7 5':
      s==='😎'?'M1 3H9M2 3Q3 7 4 3M6 3Q7 7 8 3':
      '😄😊😆😂😁😅'.includes(s)?'M2 4L3 3L4 4M6 4L7 3L8 4':'M3 3.4V4M7 3.4V4';
    const mouth='🥹🥺😭😢'.includes(s)?'M3 7Q5 5 7 7M2 5L2 6M8 5L8 6':
      s==='😘'?'M4 6Q7 6 5 7L6 8':'M3 6Q5 8 7 6';
    const ears='🐱😻'.includes(s)?'M1 4V0L3 1M7 1L9 0V4':
      s==='🐰'?'M3 1Q1 -4 4 1M6 1Q8 -4 7 1':
      s==='🐶'?'M2 2Q-1 1 0 6M8 2Q11 1 10 6':'';
    return outline+eyes+mouth+ears;
  }

  function readNote(image) {
    const paper = document.createElement('canvas');
    paper.width = 850;
    paper.height = 1310;
    const c = paper.getContext('2d');
    c.imageSmoothingQuality='high';
    c.drawImage(image,380,135,170,262,0,0,850,1310);
    const pixels = c.getImageData(0,0,850,1310);
    const data = pixels.data;
    for (let i=0; i<data.length; i+=4) {
      // Remove white paper and compression speckles, retain the pen's soft edges.
      data[i+3] = (197 - data[i]) * 3.25;
      data[i] = data[i+1] = data[i+2] = 0;
    }
    c.putImageData(pixels,0,0);
    return paper;
  }

  // Center lines for pieces taken directly from the note. They only control
  // stroke order. The actual contours still come from the original image.
  const guides = {
    ㄱ:'M1 2Q5 1 8.5 2L9 8.5', ㄴ:'M1 1L1.5 8Q2 9 9 7.7',
    ㄹ:'M1 2L8 1Q10 3 2 5Q-1 10 9 8',
    ㅇ:'M5 1C-1 1 -1 11 6 8.5Q12 5 8 2Q7 1 5 1',
    ㅎ:'M4 1L5 2M1 3.6L9 2.7M5 5C0 5 0 10 5 9C11 8 10 4 5 5',
    ㅏ:'M3 1Q2 5 3.8 9M3 5L9 4', ㅐ:'M2 1L2 8M2 4L8 4M7 1L9 9',
    ㅕ:'M1 4L8 3M1 6.8L8 6M8 1L9 9', ㅣ:'M4 1L6 9',
    ㅜ:'M1 2L9 1.5M5 2Q4 8 7 9', endN:'M1.5 1Q0 11 9 8',
    endO:'M5 1C-1 1 -1 10 6 8.5C11 7 10 0 5 1', endS:'M1 9L2 1L4 7L6 1L9 8',
    heart:'M4 4C1 -1 0 2 2 5L6 9Q12 -2 6 2L4 4'
  };

  return function makeHandwriting(ctx, image, seal, pen) {
    const paper = readNote(image);
    let guideOnly = false;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = '#000';
    function sample(area,x,y,w,h) {
      const [left,top,right,bottom]=area;
      if (!guideOnly) ctx.drawImage(paper,left,top,right-left,bottom-top,x,y,w,h);
      if (pen && area===parts.heart) trace(guides.heart,x,y,w,h,0);
    }
    function trace(path,x,y,w,h,weight) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w/10,h/10);
      if (weight && !guideOnly) {
        ctx.lineWidth=weight;
        ctx.stroke(new Path2D(path));
      }
      pen?.trace(ctx,path);
      ctx.restore();
    }
    function component(k,x,y,w,h) {
      if (k==='ㅡ') trace(strokes[k],x,y-h*.92,w,h*2.82,1.82);
      else if (strokes[k]) trace(strokes[k],x,y,w,h,'ㅓㅑ'.includes(k)?2.3:1.96);
      else if (parts[k]) {
        sample(parts[k],x,y,w,h);
        if (pen) trace(guides[k],x,y,w,h,0);
      }
      else if (doubles[k]) {
        const [a,b]=doubles[k];
        component(a,x,y+0.05*h,w*.49,h*.93);
        component(b,x+.49*w,y,w*.52,h);
      } else if ('ㅔㅒㅖ'.includes(k)) {
        component(({ㅔ:'ㅓ',ㅒ:'ㅑ',ㅖ:'ㅕ'})[k],x,y+h*.09,w*.63,h*.8);
        component('ㅣ',x+w*.69,y,w*.34,h);
      } else if (mixed[k]) {
        component(mixed[k][0],x,y+h*.52,w*.68,h*.45);
        component(mixed[k][1],x+w*.65,y,w*.36,h);
      } else throw new Error('Unknown pen component: '+k);
    }
    function hangul(code) {
      const a=initials[Math.floor(code/588)], v=vowels[Math.floor(code/28)%21], t=finals[code%28];
      const tail=t!==' ';
      // Optical rather than square typesetting. The writer tucks the final
      // consonant a little to the right under a much broader leading shape.
      const h=tail ? 7 : 9.5;
      if (mixed[v]) {
        component(a,0,.35,5.7,h*.54);
        component(mixed[v][0],-.2,h*.53,6.8,h*.51);
        component(mixed[v][1],6.5,.3,3.6,h);
      } else if ('ㅗㅛㅜㅠㅡ'.includes(v)) {
        const flat=v==='ㅡ';
        component(a,1,.2,7.3,h*(flat ? .77 : .60));
        component(v,0,h*(flat ? .82 : .59),10,h*(flat ? .19 : .45));
      } else {
        const wide='ㅐㅔㅒㅖ'.includes(v), stem=v==='ㅣ';
        const split=stem?7.65:wide?5.05:6.1;
        component(a,0,a==='ㅎ'?0:h*.14,split,h*(a==='ㅎ' ? .91 : .76));
        component(v,split+.02,.25,10-split,h*.99);
      }
      if (tail) component(({ㄴ:'endN',ㅇ:'endO',ㅆ:'endS'})[t]||t,2.25,7.05,7.3,3.4);
    }

    const segmenter = typeof Intl.Segmenter==='function' && new Intl.Segmenter('ko',{granularity:'grapheme'});
    const phrases=Object.keys(words).filter(s=>s.length>1).sort((a,b)=>b.length-a.length);
    function letters(text) {
      const normal=text.normalize('NFC');
      const chars=segmenter?Array.from(segmenter.segment(normal),part=>part.segment):Array.from(normal);
      const result=[];
      for(let i=0;i<chars.length;i++) {
        const phrase=phrases.find(p=>p===chars.slice(i,i+p.length).join(''));
        const s=phrase||chars[i].replace(/[\uFE0E\uFE0F]/gu,'').replace(/[🏻-🏿]/gu,'');
        if(!s) continue;
        if(phrase)i+=phrase.length-1;
        const area=words[s];
        const n=s.codePointAt(0)-0xac00;
        let width=1, draw;
        if (s==='\n') width=0;
        else if (/^\s+$/.test(s)) width=.42;
        else if (area) {
          width=Math.min(s.length*1.1,Math.max(.83*s.length,(area[2]-area[0])/(area[3]-area[1])));
          draw=()=>{
            sample(area,0,0,width*10,10);
            if (!pen) return;
            // Keep a captured word intact, but write each of its syllables
            // using the same initial, vowel and final paths as custom text.
            ctx.save();
            ctx.scale(width/s.length,1);
            guideOnly=true;
            for (const [i,ch] of Array.from(s).entries()) {
              if (i) pen.lift(25);
              hangul(ch.charCodeAt(0)-0xac00);
              ctx.translate(10,0);
            }
            guideOnly=false;
            ctx.restore();
          };
        } else if (n>=0 && n<11172) draw=()=>hangul(n);
        else if ((initials+vowels+finals).includes(s)) draw=()=>component(s,0,1,10,8);
        else if ('♥❤💗💜💚💙🩷🤍🖤🩵🤎💛🧡💖💓💝💘'.includes(s)) {
          width=.77; draw=()=>sample(parts.heart,0,1.3,7.7,7.1);
        } else if(s==='💕'||s==='💞') {
          draw=()=>{sample(parts.heart,0,4,6,6);sample(parts.heart,5,0,5,5);};
        } else if (latin[s]) {
          width= /[.,:!il'()]/.test(s) ? .35 : /[mwMW]/.test(s) ? 1.12 : /[A-Z]/.test(s) ? .94 : .71;
          draw=(to)=>trace(latin[s],0,.45,10*width,9,to ? .68 : 1.35);
        } else if(icons[s]||faces.includes(s)) {
          draw=()=>trace(icons[s]||expression(s),0,.5,9.8,9.5,.84);
        } else {
          // Never silently substitute another typeface or drop someone's name.
          throw new RangeError('‘'+s+'’ 글자는 아직 손글씨로 쓸 수 없어요.');
        }
        result.push({s,width,draw});
      }
      return result;
    }
    const advance = t=>t.width+.065;
    const sizeOf = row=>row.reduce((sum,t)=>sum+advance(t),0);
    function line(row,x,y,scale,to) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(to?-.023:-.046);
      ctx.scale(scale,scale);
      for (const [i,t] of row.entries()) {
        if (i) pen?.lift(t.draw ? 25 : 50);
        const n=(t.s.codePointAt(0)+i)%7;
        ctx.save();
        ctx.translate(0,[0,.025,-.029,.038,-.021,.015,0][n]);
        ctx.rotate([-.017,.03,-.039,.028,-.053,.038,-.012][n]);
        ctx.scale(.1,[.1,.098,.102,.1,.095,.097,.103][n]);
        t.draw?.(to);
        ctx.restore();
        ctx.translate(advance(t),0);
      }
      ctx.restore();
    }

    function address(name) {
      if (!name) return;
      pen?.to(ctx);
      if (name==='Stay') {
        ctx.drawImage(seal,0,0,190,57,0,0,190,57);
        pen?.stay(ctx);
        return;
      }
      ctx.drawImage(seal,0,0,68,57,0,0,68,57);
      const row=letters(name);
      const scale=Math.min(34,326/sizeOf(row));
      line(row,73,27-scale*.5,scale,true);
      if(!/[♥❤♡💗💕💜💚💙🩷🤍]️?$/u.test(name)) {
        const x=73+sizeOf(row)*scale;
        ctx.drawImage(seal,162,3,22,35,x,3,22,35);
        pen?.heart(ctx,x);
      }
    }
    function wrap(all,limit) {
      const rows=[];
      let row=[];
      const flush=()=>{while(row.length&&!row.at(-1).draw)row.pop(); rows.push(row);row=[];};
      for(const t of all) {
        if(t.s==='\n') { flush(); continue; }
        if (row.length && sizeOf(row)+advance(t)>limit) {
          const space=row.findLastIndex(c=>!c.draw);
          const carry=space>0 ? row.splice(space+1) : [];
          flush();
          row=carry;
          if(row.length&&sizeOf(row)+advance(t)>limit) flush();
        }
        if(row.length||t.draw) row.push(t);
      }
      if(row.length)flush();
      return rows;
    }
    function note(text) {
      if (!text) return;
      const items=letters(text);
      let scale=23.5;
      let rows=wrap(items,126/scale);
      // Respect explicit line breaks; scale the writing, never truncate it.
      while (scale>5 && rows.length*scale*1.35>200) {
        scale-=.5;
        rows=wrap(items,126/scale);
      }
      const step=Math.min(36,190/rows.length);
      const start=rows.length<3?116:100;
      rows.forEach((row,i)=>{
        if (i) pen?.lift(80);
        const indent=[0,5,2,8,3,6][i%6];
        const x=295+Math.min(indent,Math.max(0,128-sizeOf(row)*scale));
        line(row,x,start+i*step,Math.min(scale,125/(sizeOf(row)||1)),false);
      });
    }
    return {address,note};
  };
})();
