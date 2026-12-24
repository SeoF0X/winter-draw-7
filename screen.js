(() => {
  const stage = document.querySelector('.screen');
  const drawScene = stage.querySelector('.draw-scene');
  const draw = drawScene.querySelector('.draw');
  const portrait = drawScene.querySelector('#portrait');
  const reveal = stage.querySelector('.reveal');
  const film = reveal.querySelector('.film');
  const dim = reveal.querySelector('.screen-dim');
  const movie = reveal.querySelector('#fall');
  const art = reveal.querySelector('.result-art');
  const photo = art.querySelector('img');
  const ui = reveal.querySelector('.result-ui');
  const inviteLayer = reveal.querySelector('.invite-layer');
  const invite = inviteLayer.querySelector('.invite');
  const getCard = invite.querySelector('.get-card');
  const picker = stage.querySelector('.picker');
  const carousel = picker.querySelector('.carousel');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  async function fade(element, from, to, duration, easing = 'cubic-bezier(.42,0,.26,1)') {
    const animation = element.animate([{opacity: from}, {opacity: to}], {
      duration, easing, fill: 'both'
    });
    await animation.finished;
    element.style.opacity = to;
    animation.cancel();
  }

  function feedback(button) {
    const start = { backgroundColor: 'rgba(255,255,255,.28)' };
    const end = { backgroundColor: 'rgba(255,255,255,0)' };
    if (!reduced.matches) {
      start.transform = 'scale(.975)';
      end.transform = 'scale(1)';
    }
    button.animate([start, end], { duration: 320, easing: 'cubic-bezier(.2,.75,.35,1)' });
  }

  // The clip begins with 138 black frames, followed by 46 frames of
  // portrait fade at 120 fps. Both fades use the same smoothstep curve.
  const blackFadeMs = 3 * 46 / 120 * 1000;
  function playOnce() {
    return new Promise(resolve => {
      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      let stallTimer;
      function watchProgress() {
        clearTimeout(stallTimer);
        if (!document.hidden && !movie.ended) stallTimer = setTimeout(finish, 8000);
      }
      function finish() {
        if (listeners.signal.aborted) return;
        listeners.abort();
        clearTimeout(stallTimer);
        movie.pause();
        resolve();
      }
      function resume() {
        watchProgress();
        if (!document.hidden && !movie.ended && movie.paused) {
          movie.play().catch(finish);
        }
      }
      movie.addEventListener('timeupdate', watchProgress, options);
      movie.addEventListener('ended', finish, options);
      movie.addEventListener('error', finish, options);
      document.addEventListener('visibilitychange', resume, options);
      watchProgress();
      if (movie.error) movie.load();
      movie.currentTime = 0;
      movie.play().catch(finish);
    });
  }

  draw.addEventListener('click', async () => {
    if (stage.dataset.scene !== 'draw') return;
    stage.dataset.scene = 'fall';
    drawScene.inert = true;
    feedback(draw);
    draw.dispatchEvent(new CustomEvent('crople:draw', {
      bubbles: true, detail: { group: 'stray-kids' }
    }));
    if (photo.complete && !photo.naturalWidth) photo.src = photo.src;
    const decoded = photo.decode().catch(() => {});
    const playback = playOnce();
    const dimmed = fade(dim, 0, 1, 500);
    await fade(film, 0, 1, blackFadeMs, 'cubic-bezier(.333333,0,.666667,1)');
    portrait.pause();
    await Promise.all([playback, dimmed]);
    let timeout;
    await Promise.race([decoded, new Promise(resolve => { timeout = setTimeout(resolve, 4000); })]);
    clearTimeout(timeout);
    if (!photo.naturalWidth) {
      portrait.play().catch(() => {});
      await Promise.all([fade(film, 1, 0, 240), fade(dim, 1, 0, 240)]);
      stage.dataset.scene = 'draw';
      drawScene.inert = false;
      draw.textContent = '사진을 불러오지 못했어요 · 다시 시도';
      return;
    }

    drawScene.hidden = true;
    stage.dataset.scene = 'photo';
    await fade(art, 0, 1, 680);
    stage.dataset.scene = 'result';
    await fade(ui, 0, 1, 400);
    // Let the photo and the completed season progress register before the invitation.
    if (!reduced.matches) await new Promise(resolve => setTimeout(resolve, 350));
    inviteLayer.hidden = false;
    const pop = reduced.matches ? [{opacity: 0}, {opacity: 1}] : [
      {opacity: 0, transform: 'translateY(6%) scale(.78)', easing: 'cubic-bezier(.18,.68,.35,1)'},
      {opacity: 1, transform: 'translateY(-1%) scale(1.045)', offset: .45, easing: 'ease-in-out'},
      {opacity: 1, transform: 'translateY(.4%) scale(.987)', offset: .72, easing: 'ease-in-out'},
      {opacity: 1, transform: 'translateY(0) scale(1)'}
    ];
    invite.animate(pop, {duration: reduced.matches ? 120 : 510});
    reveal.inert = false;
    getCard.focus({preventScroll: true, focusVisible: false});
  });

  getCard.addEventListener('click', async () => {
    if (reveal.inert || stage.dataset.scene !== 'result') return;
    reveal.inert = true;
    picker.hidden = false;
    await fade(picker, 0, 1, reduced.matches ? 120 : 420);
    stage.dataset.scene = 'picker';
    reveal.hidden = true;
    picker.inert = false;
    enableCarousel(carousel);
    carousel.focus({preventScroll: true, focusVisible: false});
  });

  function enableCarousel(view) {
    const strip = view.querySelector('.card-strip');
    const cards = Array.from(strip.children);
    const status = picker.querySelector('#photo-status');
    const last = cards.length - 1;
    const swipePx = 4;
    let index = 0;
    let spring, gesture, wheelReset;
    let wheelDelta = 0, wheelLocked = false;

    // One step spans a card and the gap. Keep translations relative to the
    // strip so a resize also preserves the currently centered card.
    const step = () => cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    const shift = pos => 'translate3d(' + (-pos * 280 / 393 * 100) + 'cqw,0,0)';
    const clamp = pos => Math.max(0, Math.min(last, pos));
    function select(next) {
      cards[index].removeAttribute('aria-current');
      index = next;
      cards[index].setAttribute('aria-current', 'true');
      status.textContent = (index + 1) + ' / ' + cards.length + ', ' + cards[index].lastElementChild.alt;
    }

    // Interrupting a snap takes over exactly where the previous motion is.
    function stopMotion() {
      const matrix = getComputedStyle(strip).transform;
      const pos = matrix === 'none' ? 0 : -new DOMMatrixReadOnly(matrix).m41 / step();
      spring?.cancel();
      strip.style.transform = shift(pos);
      return pos;
    }

    function snap(requested) {
      const from = stopMotion();
      const target = clamp(requested);
      const edge = target !== requested;
      select(target);
      strip.style.transform = shift(target);
      if (reduced.matches) return;
      if (!edge) {
        spring = strip.animate([{transform: shift(from)}, {transform: shift(target)}],
          {duration: 230, easing: 'cubic-bezier(.2,.78,.22,1)'});
        return;
      }
      // Bounce out and back on the same card, even if the finger is still down.
      const side = target === 0 ? -1 : 1;
      const pulled = (from - target) * side;
      const excursion = Math.max(pulled, .095);
      const positions = [from];
      if (pulled < .095) positions.push(target + side * excursion);
      positions.push(target - side * excursion * .21, target + side * excursion * .055, target);
      spring = strip.animate(positions.map(pos => ({transform: shift(pos), easing: 'ease-in-out'})),
        {duration: (positions.length - 1) * 115});
    }

    // Commit as soon as the pointer moves. Waiting for release loses short
    // swipes that drift back to the start or end with a pointer cancellation.
    function swipe(event) {
      if (!gesture || event.pointerId !== gesture.id || gesture.committed) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (Math.abs(dy) >= 8) gesture.tapIndex = -1;
      if (Math.abs(dx) < swipePx || Math.abs(dx) < Math.abs(dy)) return;
      gesture.committed = true;
      snap(index - Math.sign(dx));
    }

    view.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || gesture) return;
      // Remember the visible side card before pointer capture redirects events.
      const tapIndex = cards.indexOf(event.target.closest('li'));
      view.setPointerCapture(event.pointerId);
      gesture = {id: event.pointerId, x: event.clientX, y: event.clientY, tapIndex, committed: false};
    });
    view.addEventListener('pointermove', swipe);
    view.addEventListener('pointerup', event => {
      if (event.pointerId !== gesture?.id) return;
      // Some browsers only report the last few pixels on release.
      swipe(event);
      const {tapIndex, committed} = gesture;
      if (!committed && tapIndex >= 0 && Math.abs(tapIndex - index) === 1) snap(tapIndex);
      endGesture(event);
    });
    function endGesture(event) {
      if (event.pointerId === gesture?.id) gesture = null;
    }
    view.addEventListener('pointercancel', endGesture);
    view.addEventListener('lostpointercapture', endGesture);

    view.addEventListener('keydown', event => {
      if (gesture || event.metaKey || event.ctrlKey || event.altKey) return;
      const destination = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last}[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      snap(destination);
    });
    view.addEventListener('wheel', event => {
      if (gesture || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      clearTimeout(wheelReset);
      wheelReset = setTimeout(() => { wheelLocked = false; wheelDelta = 0; }, 150);
      if (wheelLocked) return;
      wheelDelta += event.deltaX * (event.deltaMode === 0 ? 1 : 16);
      if (Math.abs(wheelDelta) >= swipePx) {
        wheelLocked = true;
        snap(index + Math.sign(wheelDelta));
      }
    }, {passive: false});
    select(0);
  }
})();
