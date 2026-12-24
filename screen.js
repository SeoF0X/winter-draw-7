(() => {
  const video = document.querySelector('#portrait');
  const playback = document.querySelector('.playback');
  const draw = document.querySelector('.draw');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function syncPlayback() {
    playback.toggleAttribute('data-paused', video.paused);
    playback.setAttribute('aria-label', video.paused ? '배경 영상 재생' : '배경 영상 일시 정지');
  }
  function play() {
    video.play().catch(syncPlayback);
  }
  video.muted = true;
  video.addEventListener('playing', syncPlayback);
  video.addEventListener('pause', syncPlayback);
  playback.addEventListener('click', () => video.paused ? play() : video.pause());
  play();

  let feedback;
  draw.addEventListener('click', () => {
    feedback?.cancel();
    const keys = [
      { backgroundColor: 'rgba(255,255,255,.28)' },
      { backgroundColor: 'rgba(255,255,255,0)' }
    ];
    if (!reduced.matches) {
      keys[0].transform = 'scale(.975)';
      keys[1].transform = 'scale(1)';
    }
    feedback = draw.animate(keys, { duration: 420, easing: 'cubic-bezier(.2,.75,.35,1)' });
    // 다음 화면이 정해지면 이 이벤트를 구독해 연결한다.
    draw.dispatchEvent(new CustomEvent('crople:draw', {
      bubbles: true,
      detail: { group: 'stray-kids' }
    }));
  });
})();
