(() => {
  const stage = document.querySelector('.screen');
  const picker = stage.querySelector('.picker');
  const gallery = picker.querySelector('.gallery');
  const composer = picker.querySelector('.composer');
  const banner = picker.querySelector('.chosen-photo');
  const carousel = gallery.querySelector('.carousel');
  const strip = carousel.querySelector('.card-strip');
  const recipient = composer.querySelector('#recipient');
  const message = composer.querySelector('#message');
  const keyboard = composer.querySelector('.keyboard');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let changing = false;

  // Animate the mask and the photo independently. Both image rectangles
  // keep their native proportions while the mask takes on the banner ratio.
  function rect(element, parent) {
    const a = element.getBoundingClientRect(), b = parent.getBoundingClientRect();
    return {left: a.left - b.left + 'px', top: a.top - b.top + 'px',
            width: a.width + 'px', height: a.height + 'px'};
  }

  async function changePage(editing) {
    if (changing || stage.dataset.scene !== (editing ? 'picker' : 'compose')) return;
    changing = true;
    closeKeys();
    const [outgoing, incoming] = editing ? [gallery, composer] : [composer, gallery];
    outgoing.inert = true;
    // Finish a pending carousel snap before measuring its selected card.
    for (const motion of strip.getAnimations()) motion.finish();
    const card = strip.querySelector('[aria-current="true"]');
    const source = card.lastElementChild;
    if (editing) {
      const copy = source.cloneNode(false);
      copy.dataset.nodeId = '7819:31526';
      // A fresh clone can still have zero intrinsic height even when the
      // gallery image is cached. Keep the selected card visible until ready.
      try {
        await copy.decode();
      } catch {
        if (!copy.complete || !copy.naturalWidth) {
          outgoing.inert = false;
          changing = false;
          carousel.focus({preventScroll:true});
          return;
        }
      }
      copy.width = copy.naturalWidth;
      copy.height = copy.naturalHeight;
      banner.replaceChildren(copy);
      banner.hidden = false;
    }
    incoming.hidden = false;
    const image = banner.firstElementChild;
    const small = reduced.matches;
    const ease = 'cubic-bezier(.24,.78,.21,1)';
    const animations = [];
    const transition = (node, start, end) => {
      const frames = editing ? [start, end] : [end, start];
      animations.push(node.animate(frames, {duration: small ? 1 : 520, easing: ease, fill:'both'}));
    };
    const cardRect = rect(card, picker), bannerRect = rect(banner, picker);
    const sourceRect = rect(source, card), imageRect = rect(image, banner);
    card.style.visibility = 'hidden';
    transition(banner, cardRect, bannerRect);
    transition(image, sourceRect, imageRect);
    animations.push(outgoing.animate([{opacity:1},{opacity:0}], {
      duration: small ? 80 : 190, fill:'both', easing:'ease-out'
    }));
    animations.push(incoming.animate([{opacity:0},{opacity:1}], {
      duration: small ? 90 : 300, delay: small ? 80 : 215, fill:'both', easing:'ease-out'
    }));
    await Promise.all(animations.map(anim => anim.finished));
    outgoing.hidden = true;
    if (!editing) {
      banner.hidden = true;
      card.style.visibility = '';
    }
    for (const anim of animations) anim.cancel();
    picker.setAttribute('aria-labelledby', editing ? 'sign-title' : 'picker-title');
    stage.dataset.scene = editing ? 'compose' : 'picker';
    incoming.inert = false;
    changing = false;
    (editing ? composer.querySelector('h1') : carousel).focus({preventScroll:true,focusVisible:false});
  }
  gallery.querySelector('.pick-photo').addEventListener('click', () => changePage(true));
  composer.querySelector('.picker-back').addEventListener('click', () => changePage(false));
  const finish = composer.querySelector('.finish-card');
  const finished = stage.querySelector('#finished');
  const failure = composer.querySelector('.finish-error');

  async function revealCard(writing) {
    finished.hidden = false;
    if (!writing) return;
    // Start the hold only once the editor is completely covered in black.
    const fadeOutMs = 720;
    const blackHoldMs = 1500;
    const photoStart = fadeOutMs + blackHoldMs;
    const penStart = photoStart + 1080;
    // Let the controls enter as the last line is being written.
    const controlsStart = penStart + writing.duration - 850;
    const fade = (layer, delay, duration) => layer.animate(
      [{opacity:0}, {opacity:getComputedStyle(layer).opacity}],
      {delay, duration, easing:'cubic-bezier(.42,0,.32,1)', fill:'backwards'}
    ).finished;
    await Promise.all([
      fade(finished, 0, fadeOutMs),
      ...Array.from(finished.querySelectorAll('.finished-photo, .result-dim'),
        layer => fade(layer, photoStart, 2480)),
      writing.play((document.timeline.currentTime ?? performance.now()) + penStart),
      ...Array.from(finished.querySelectorAll('.close, .result-actions'),
        layer => fade(layer, controlsStart, 1300))
    ]);
  }

  // Keep the raised button under the pointer until click, even with a live IME.
  finish.addEventListener('mousedown', event => event.preventDefault());
  finish.addEventListener('click', async () => {
    if (changing || stage.dataset.scene !== 'compose') return;
    changing = true;
    closeKeys();
    picker.inert = true;
    failure.hidden = true;
    try {
      const photo = banner.firstElementChild.cloneNode(false);
      const seal = finished.querySelector('.ink-source');
      const hand = finished.querySelector('.hand-source');
      const canvas = finished.querySelector('.autograph');
      await Promise.all([photo.decode(), seal.decode(), hand.decode()]);
      const name = recipient.value.trim(), text = message.value.trim();
      const pen = reduced.matches ? null : makePenMotion(stage.querySelector('.pen-guide path'));
      const frame = renderAutograph(canvas, photo, seal, hand, name, text, pen);
      photo.removeAttribute('data-node-id');
      photo.style.left = frame.left / 393 * 100 + '%';
      photo.style.width = frame.width / 393 * 100 + '%';
      finished.querySelector('.finished-photo').replaceChildren(photo);
      canvas.setAttribute('aria-label', ['사인',name && 'To. ' + name,text].filter(Boolean).join(' · '));
      canvas.dataset.ink = frame.color;
      await revealCard(pen?.prepare(canvas));
      picker.hidden = true;
      stage.dataset.scene = 'finished';
      finished.inert = false;
      finished.focus({preventScroll:true});
    } catch (error) {
      failure.textContent = error instanceof RangeError ? error.message :
        '카드를 만들지 못했어요. 다시 시도해 주세요.';
      if (!(error instanceof RangeError)) console.error('Photocard composition failed',error);
      finished.hidden = true;
      picker.inert = false;
      failure.hidden = false;
      finish.focus({preventScroll:true});
    } finally {
      changing = false;
    }
  });

  const encoder = new TextEncoder();
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ko', {granularity:'grapheme'}) : null;
  const bytes = value => encoder.encode(value).length;

  function* units(text) {
    if (!segmenter) { yield* text; return; }
    for (const part of segmenter.segment(text)) yield part.segment;
  }
  function fit(text, limit) {
    let result = '';
    for (const char of units(text)) {
      limit -= bytes(char);
      if (limit < 0) break;
      result += char;
    }
    return result;
  }
  // Only trim the inserted part, preserving any existing text after the caret.
  function edit(value, start, end, insert, max) {
    const head = value.slice(0, start), tail = value.slice(end);
    const accepted = fit(insert, max - bytes(head + tail));
    if (insert && !accepted) return null;
    return {value: head + accepted + tail, caret: start + accepted.length};
  }

  const saved = new WeakMap();
  const selections = new WeakMap();
  const composing = new WeakSet();
  let field = null, korean = null;
  function sync(input) {
    saved.set(input, input.value);
    const count = bytes(input.value);
    const max = Number(input.dataset.bytes);
    const output = input.parentElement.querySelector('output');
    output.value = count + '/' + max;
    output.setAttribute('aria-label', max + '바이트 중 ' + count + '바이트');
  }
  function applyEdit(input, result) {
    if (!result) return false;
    input.value = result.value;
    input.setSelectionRange(result.caret, result.caret);
    if (result.caret === result.value.length) input.scrollTop = input.scrollHeight;
    sync(input);
    return true;
  }
  function validate(input) {
    if (composing.has(input)) return;
    const range = selections.get(input);
    selections.delete(input);
    const max = Number(input.dataset.bytes);
    const next = input.value;
    if (bytes(next) <= max) { sync(input); return; }
    const old = saved.get(input);
    if (range) {
      const {start, end} = range;
      const head = old.slice(0, start), tail = old.slice(end);
      if (next.length >= head.length + tail.length && next.startsWith(head) && next.endsWith(tail)) {
        const inserted = next.slice(start, next.length - tail.length);
        applyEdit(input, edit(old, start, end, inserted, max) || {value:old, caret:start});
        return;
      }
    }
    // Compare whole graphemes so pastes and completed IME conversions cannot
    // leave a partial emoji, Hangul syllable or combining sequence behind.
    const before = [...units(old)];
    const after = [...units(next)];
    let a = 0, b = 0;
    while (a < before.length && before[a] === after[a]) a++;
    while (b < before.length - a && before.at(-1-b) === after.at(-1-b)) b++;
    const start = before.slice(0, a).join('').length;
    const end = before.slice(0, before.length - b).join('').length;
    const incoming = after.slice(a, after.length - b).join('');
    applyEdit(input, edit(old, start, end, incoming, max) || {value:old, caret:start});
  }
  function replace(start, end, text) {
    return applyEdit(field, edit(field.value, start, end, text, Number(field.dataset.bytes)));
  }

  function closeKeys() {
    field?.blur();
    field = null;
    korean = null;
    keyboard.inert = true;
    composer.classList.remove('is-typing');
    stopRepeat();
  }
  function activate(input) {
    failure.hidden = true;
    if (field !== input) korean = null;
    field = input;
    keyboard.inert = false;
    composer.classList.add('is-typing');
  }
  for (const input of [recipient, message]) {
    sync(input);
    input.addEventListener('focus', () => activate(input));
    input.parentElement.addEventListener('click', () => input.focus({preventScroll:true}));
    input.addEventListener('pointerdown', () => { korean = null; });
    const remember = () => {
      if (!composing.has(input)) selections.set(input, {start:input.selectionStart, end:input.selectionEnd});
    };
    input.addEventListener('beforeinput', remember);
    input.addEventListener('compositionstart', () => { remember(); composing.add(input); korean = null; });
    input.addEventListener('compositionend', () => { composing.delete(input); validate(input); });
    input.addEventListener('input', event => {
      korean = null;
      if (!event.isComposing) validate(input);
    });
    input.addEventListener('blur', () => {
      composing.delete(input);
      validate(input);
      // Direct field-to-field focus changes keep the keyboard raised.
      queueMicrotask(() => {
        if (field === input && document.activeElement !== input) closeKeys();
      });
    });
    input.addEventListener('keydown', event => {
      if (event.isComposing || event.keyCode === 229) return;
      korean = null;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeKeys();
      } else if (event.key === 'Enter' && input === recipient) {
        event.preventDefault();
        message.focus({preventScroll:true});
      }
    });
  }

  // Compose a short sequence of Korean two-set keys, supporting compound
  // vowels, final clusters, and carrying a final consonant to the next vowel.
  function syllables(keys) {
    const lead = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
    const vowel = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
    const final = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
    const vowels = {ㅗㅏ:'ㅘ',ㅗㅐ:'ㅙ',ㅗㅣ:'ㅚ',ㅜㅓ:'ㅝ',ㅜㅔ:'ㅞ',ㅜㅣ:'ㅟ',ㅡㅣ:'ㅢ'};
    const finals = {ㄱㅅ:'ㄳ',ㄴㅈ:'ㄵ',ㄴㅎ:'ㄶ',ㄹㄱ:'ㄺ',ㄹㅁ:'ㄻ',ㄹㅂ:'ㄼ',ㄹㅅ:'ㄽ',
                    ㄹㅌ:'ㄾ',ㄹㅍ:'ㄿ',ㄹㅎ:'ㅀ',ㅂㅅ:'ㅄ'};
    let text = '', i = 0;
    while (i < keys.length) {
      const c = keys[i++];
      if (!lead.includes(c) || !vowel.includes(keys[i])) { text += c; continue; }
      let v = keys[i++], t = ' ';
      const pair = vowels[v + keys[i]];
      if (pair) { v = pair; i++; }
      if (final.includes(keys[i]) && !vowel.includes(keys[i+1])) {
        t = keys[i++];
        const cluster = finals[t + keys[i]];
        if (cluster && !vowel.includes(keys[i+1])) { t = cluster; i++; }
      }
      text += String.fromCharCode(0xac00 + (lead.indexOf(c)*21 + vowel.indexOf(v))*28 + final.indexOf(t));
    }
    return text;
  }

  function insert(text, hangul = false) {
    if (!field || composing.has(field)) return;
    const start = field.selectionStart, end = field.selectionEnd;
    if (!hangul) { korean = null; replace(start, end, text); return; }
    if (!korean || korean.end !== start || start !== end) korean = {start, end, keys:''};
    const keys = korean.keys + text, value = syllables(keys);
    if (bytes(value) + bytes(field.value.slice(0, korean.start) + field.value.slice(end)) > Number(field.dataset.bytes)) return;
    if (replace(korean.start, end, value)) {
      korean.keys = keys;
      korean.end = field.selectionEnd;
    }
  }

  function erase() {
    if (!field || composing.has(field)) return;
    const start = field.selectionStart, end = field.selectionEnd;
    if (korean && korean.keys && korean.end === start && start === end) {
      korean.keys = korean.keys.slice(0,-1);
      replace(korean.start, end, syllables(korean.keys));
      korean.end = field.selectionEnd;
      return;
    }
    korean = null;
    const prior = start === end ? [...units(field.value.slice(0, start))].pop() || '' : '';
    replace(start - prior.length, end, '');
  }

  const rows = Array.from(keyboard.querySelectorAll('.key-row'));
  const shift = keyboard.querySelector('.shift');
  const switchKey = keyboard.querySelector('.switch');
  const layouts = {
    en: ['qwertyuiop','asdfghjkl','zxcvbnm'],
    ko: ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ','ㅁㄴㅇㄹㅎㅗㅓㅏㅣ','ㅋㅌㅊㅍㅠㅜㅡ'],
    num: ['1234567890','-/:;()₩&@',".,?!'~%"],
    symbols: ['[]{}#%^*+=','_\\|<>$€£¥','.,?!~"&'],
    emoji: ['😀😊🥹😍🥰😘🥳🤩😎😆','💜💗💙💚💛💖💕💌💫','✨🌸🎁🌟🔥🎉🫶']
  };
  let mode = 'en', shifted = false, lastMode = 'en';
  function renderKeys() {
    const layout = layouts[mode === 'num' && shifted ? 'symbols' : mode];
    keyboard.dataset.mode = mode;
    shift.setAttribute('aria-pressed', String(shifted));
    switchKey.textContent = mode === 'ko' ? '123' : 'ABC';
    switchKey.title = {en:'한글로 전환', ko:'숫자로 전환', num:'영문으로 전환', emoji:'영문으로 전환'}[mode];
    for (const [i,row] of rows.entries()) {
      let chars = layout[i];
      if (shifted && mode === 'en') chars = chars.toUpperCase();
      if (shifted && mode === 'ko' && i === 0) chars = 'ㅃㅉㄸㄲㅆㅛㅕㅑㅒㅖ';
      if (shifted && mode === 'emoji') chars = ['😄😋🙂🤗😇🤭😜😻🤍🩷','👏🙌🙏👍💐🎂🌈🍀💞','⭐🌙💎🐶🐱🐰🎀'][i];
      row.replaceChildren(...Array.from(chars, char => {
        const key = document.createElement('button');
        key.type = 'button';
        key.tabIndex = -1;
        key.textContent = char;
        return key;
      }));
    }
  }
  function typeKey(key) {
    if (!field) return;
    switch (key.dataset.fn) {
      case 'shift':
        shifted = !shifted;
        break;
      case 'switch':
        mode = {en:'ko',ko:'num',num:'en',emoji:'en'}[mode];
        shifted = false;
        korean = null;
        break;
      case 'emoji':
        if (mode === 'emoji') mode = lastMode;
        else { lastMode = mode; mode = 'emoji'; }
        shifted = false;
        korean = null;
        break;
      case 'space': insert(' '); return;
      case 'delete': erase(); return;
      case 'return':
        if (field === recipient) message.focus({preventScroll:true});
        else insert('\n');
        return;
      case 'hide': closeKeys(); return;
      default:
        insert(key.textContent, mode === 'ko');
        if (!shifted || mode === 'num') return;
        shifted = false;
    }
    renderKeys();
  }
  let repeatTimer, repeated = false;
  function stopRepeat() {
    clearTimeout(repeatTimer);
  }
  // Keep the native input focused so both keyboards share the actual caret.
  keyboard.addEventListener('pointerdown', event => {
    event.preventDefault();
    stopRepeat();
    repeated = false;
    if (event.target.closest('.delete')) {
      repeatTimer = setTimeout(function repeat() {
        if (!field) return;
        repeated = true;
        erase();
        repeatTimer = setTimeout(repeat, 85);
      }, 420);
    }
  });
  keyboard.addEventListener('mousedown', event => event.preventDefault());
  window.addEventListener('pointerup', stopRepeat);
  window.addEventListener('pointercancel', stopRepeat);
  window.addEventListener('blur', stopRepeat);
  keyboard.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && !(repeated && button.dataset.fn === 'delete')) typeKey(button);
    repeated = false;
  });
  renderKeys();
})();
