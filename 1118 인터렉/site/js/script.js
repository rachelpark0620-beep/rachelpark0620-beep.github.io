/* =========================================================
   스크롤 진행도 → CSS 변수(--p) 전달
   ---------------------------------------------------------
   - 기본 : 브라우저가 CSS 스크롤 연동 애니메이션(animation-timeline)을
            지원하면 JS는 아무것도 하지 않고, CSS 만으로 동작합니다.
   - 대체 : 지원하지 않는 브라우저(예: Firefox)에서는 이 스크립트가
            각 장면(.scene-track)의 스크롤 진행도(0~1)를 계산해
            --p 변수에 넣어 주고, CSS 가 같은 키프레임을 --p 값으로 재생합니다.
   - FORCE_JS_MODE 를 true 로 바꾸면 모든 브라우저에서 JS 방식으로 동작합니다.
   ========================================================= */
(function () {
  'use strict';

  var FORCE_JS_MODE = false;   // true : 항상 JS 로 스크롤 연동

  var supportsNative =
    window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');

  if (supportsNative && !FORCE_JS_MODE) return;   // CSS 만으로 충분

  /* 첫 화면이 그려지기 전에 JS 방식 규칙을 켠다 (head 에서 바로 실행되므로 defer 를 쓰지 않음) */
  var root = document.documentElement;
  root.classList.add('js-scroll');

  var tracks = [];
  var ticking = false;

  function collect() {
    tracks = Array.prototype.slice.call(document.querySelectorAll('.scene-track'));
  }

  /* 각 트랙의 "화면 상단에 고정되는 구간"을 0~1 로 환산 */
  function update() {
    ticking = false;
    var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

    tracks.forEach(function (track) {
      var scene = track.querySelector('.scene');
      var start = track.getBoundingClientRect().top + scrollY;   // 고정 시작 위치
      var distance = track.offsetHeight - scene.offsetHeight;    // 고정 구간 길이 (= --scroll-distance)
      var p = distance > 0 ? (scrollY - start) / distance : 0;

      p = Math.min(1, Math.max(0, p)).toFixed(4);

      /* 값이 바뀐 트랙만 갱신 (화면 밖 장면은 0 또는 1 로 고정이라 다시 계산하지 않음) */
      if (track.__p !== p) {
        track.__p = p;
        track.style.setProperty('--p', p);
      }
    });
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    collect();
    update();
  });
  window.addEventListener('load', function () { collect(); update(); });
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
})();
