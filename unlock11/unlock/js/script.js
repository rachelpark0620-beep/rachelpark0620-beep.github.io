/* ==========================================================
   Slide to unlock 인터랙션
   1단계. 핸들 드래그 → 잠금 해제 → 'David씨를 소개합니다.' 타이핑
   2단계. 스크롤 다운 → 사람/프레임 이동, 클립, 프로필 칸,
          'David씨가 직접 작성한 프로필입니다.' 타이핑
          스크롤 업   → 1단계 화면으로 되돌아감
   3단계. 스크롤 다운 → 프로필이 사라지고, 인물이 프레임 밖으로 걸어 나와
          (카메라가 따라가는 연출) 집 문 앞에 도착, 'David씨의 일상은 어떨까요?' 타이핑
   4단계. 도착해서 잠시 뒤 스크롤 없이 컷 전환 → 소파에 앉아 있는 장면,
          문구가 나오기 전 언더바만 먼저 깜빡임,
          'David씨는 주로 휴대폰을 하며 휴식을 취합니다.' 타이핑
   5단계. 스크롤 다운 → 집이 앉은 인물 쪽으로 천천히 확대되고, 확대 도중
          'David씨의 휴대폰을 구경해볼까요?' 자막이 타이핑됐다 사라진 뒤
          휴대폰 장면(2008)으로 자연스럽게 이어짐,
          'David씨가 2008년에 사용한 첫번째 휴대폰입니다.' 타이핑
          스크롤 업   → 한 단계씩 되돌아감
   ========================================================== */
(() => {
  'use strict';

  /* ---------- 설정 값 (수정하기 쉽게 상단에 모아둠) ---------- */
  const UNLOCK_RELEASE_RATIO = 0.9;    // 이 비율 이상 밀고 놓으면 잠금 해제

  const INTRO_TYPING_DELAY    = 3000;  // 잠금 해제 후 1단계 타이핑 시작까지 (ms)
  const INTRO_TYPING_INTERVAL = 110;   // 1단계 글자 간격 (ms)

  const PROFILE_TYPING_DELAY    = 1200; // 스크롤 후 2단계 타이핑 시작까지 (ms)
  const PROFILE_TYPING_INTERVAL = 90;   // 2단계 글자 간격 (ms)

  const SWIPE_DISTANCE = 40;           // 터치 스와이프 인식 거리 (px)
  const STAGE_LOCK_TIME = 1200;        // 단계 전환 직후 입력 무시 시간 (ms) - 트랙패드 관성 스크롤 방지
  const PROFILE_FADE_TIME = 500;       // 되돌아갈 때 프로필 문구가 사라지는 시간 (ms)

  const WALK_START_DELAY = 500;        // 3단계 시작 후 영상이 재생되기까지 (프로필이 사라질 시간, ms)
  const DAY_TYPING_DELAY = 3100;       // 3단계 시작 후 일상 문구 타이핑 시작까지 (ms)
  const DAY_TYPING_INTERVAL = 100;     // 일상 문구 글자 간격 (ms)

  const SIT_CUT_HOLD = 2000;           // 일상 문구 타이핑이 끝난 뒤, 소파 장면으로 전환되기까지 기다리는 시간 (ms)
  const SIT_LOCK_TIME = 1400;          // 전환 직후 입력 무시 시간 (ms)
  const REST_TYPING_DELAY = 1000;      // 전환 시작 후 휴식 문구 타이핑 시작까지 (ms) - 인물이 소파에 앉는 때 (그 전까지 언더바만 깜빡임)
  const REST_TYPING_INTERVAL = 90;     // 휴식 문구 글자 간격 (ms)

  const PHONE_CAPTION_DELAY = 700;     // 5단계 시작 후 확대 도중 자막 타이핑 시작까지 (ms) - 소파 문구가 사라진 뒤
  const PHONE_CAPTION_INTERVAL = 110;  // 자막 글자 간격 (ms)
  const PHONE_CAPTION_HOLD = 700;      // 자막을 다 치고 읽을 수 있게 유지하는 시간 (ms)
  const PHONE_TYPING_DELAY = 5000;     // 5단계 시작 후 문구 타이핑 시작까지 (ms) - 자막이 사라지고 카드가 자리 잡은 뒤
  const PHONE_TYPING_INTERVAL = 80;    // 5단계 문구 글자 간격 (ms)
  const PHONE_LOCK_TIME = 4200;        // 5단계 전환 중 입력 무시 시간 (ms)
  const PHONE_BACK_TIME = 2200;        // 5단계에서 되돌아가는 데 걸리는 시간 (ms)

  // 텍스트 이미지 폭과 글자별 오른쪽 끝 위치(px)
  const TEXT_INTRO = {
    // D a v i d 씨 를 (공백) 소 개 합 니 다 .
    width: 345,
    edges: [24, 44, 66, 74, 96, 127, 164, 170, 205, 237, 272, 302, 337, 345],
  };
  const TEXT_PROFILE = {
    // D a v i d 씨 가 (공백) 직 접 (공백) 작 성 한 (공백) 프 로 필 입 니 다 .
    width: 561,
    edges: [24, 44, 66, 74, 96, 129, 166, 170, 203, 238, 243,
            277, 311, 349, 352, 386, 420, 453, 486, 519, 551, 561],
  };
  const TEXT_DAY = {
    // D a v i d 씨 의 (공백) 일 상 은 (공백) 어 떨 까 요 ?
    width: 433,
    edges: [24, 44, 66, 74, 96, 129, 163, 170, 203, 235, 273, 277, 311, 345, 373, 413, 433],
  };

  const TEXT_REST = {
    // D a v i d 씨 는 (공백) 주 로 (공백) 휴 대 폰 을 (공백) 하 며 (공백) 휴 식 을 (공백) 취 합 니 다 .
    width: 709,
    edges: [24, 44, 66, 74, 96, 129, 166, 170, 206, 240, 244, 279, 312, 346, 380, 384,
            421, 452, 458, 494, 526, 562, 566, 601, 637, 667, 703, 709],
  };

  const TEXT_CAPTION = {
    // D a v i d 씨 의 (공백) 휴 대 폰 을 (공백) 구 경 해 볼 까 요 ?
    width: 533,
    edges: [24, 44, 66, 74, 96, 129, 166, 170, 205, 237, 271, 308, 311, 346, 378, 412, 441, 468, 513, 533],
  };
  const TEXT_PHONE = {
    // D a v i d 씨 가 (공백) 2 0 0 8 년 에 (공백) 사 용 한 (공백) 첫 번 째 (공백) 휴 대 폰 입 니 다 .
    width: 760,
    edges: [24, 44, 66, 74, 96, 129, 166, 170, 192, 217, 241, 264, 295, 329, 334, 369,
            404, 439, 443, 479, 511, 546, 550, 587, 625, 660, 693, 723, 754, 760],
  };

  /* ---------- 요소 ---------- */
  const device = document.querySelector('.device');
  const slider = device.querySelector('.slider');
  const handle = slider.querySelector('.slider__handle');
  const label  = slider.querySelector('.slider__text');
  const typingIntro   = device.querySelector('.typing--intro');
  const typingProfile = device.querySelector('.typing--profile');
  const typingDay     = device.querySelector('.typing--day');
  const walker   = device.querySelector('.walker');
  const videoFwd = walker.querySelector('.walker__video--fwd');
  const videoRev = walker.querySelector('.walker__video--rev');
  const typingRest = device.querySelector('.typing--rest');
  const typingPhone = device.querySelector('.typing--phone');
  const typingCaption = device.querySelector('.typing--caption');

  let startX = 0;
  let dx = 0;
  let dragging = false;
  let unlocked = false;
  let stage = 1;            // 1: 소개, 2: 프로필, 3: 걷기/문 앞 도착, 4: 소파에 앉은 장면, 5: 2008년 휴대폰 장면
  let locked = true;        // 전환 중에는 입력 무시 (1단계 타이핑이 끝나야 해제)
  let lockTimer = null;
  let profileTyping = null; // 프로필 문구 타이핑 취소용
  let profileDone = false;  // 프로필 문구 타이핑이 끝났는지
  let dayTyping = null;     // 일상 문구 타이핑 취소용
  let restTyping = null;    // 휴식 문구 타이핑 취소용
  let restDone = false;     // 휴식 문구 타이핑이 끝났는지
  let phoneTyping = null;   // 5단계 문구 타이핑 취소용
  let captionTyping = null; // 5단계 자막 타이핑 취소용
  let arrived = false;      // 문 앞에 도착했는지
  let dayDone = false;      // 일상 문구 타이핑이 끝났는지
  let resetTimer = null;
  let walkTimers = [];      // 3단계 진행용 타이머들 (취소 가능하도록 보관)

  /* ==========================================================
     1단계. 슬라이드 잠금 해제
     ========================================================== */
  const getTravel = () => slider.clientWidth - handle.offsetWidth - handle.offsetLeft * 2;

  const moveHandle = (x) => {
    dx = Math.max(0, Math.min(x, getTravel()));
    handle.style.transform = `translateX(${dx}px)`;
    label.style.opacity = Math.max(0, 1 - dx / (getTravel() * 0.6));
  };

  // 브라우저 기본 이미지 드래그가 시작되면 pointercancel이 발생하므로 차단
  device.addEventListener('dragstart', (e) => e.preventDefault());

  handle.addEventListener('pointerdown', (e) => {
    if (unlocked) return;
    dragging = true;
    startX = e.clientX - dx;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('is-dragging');
  });

  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    moveHandle(e.clientX - startX);
    if (dx >= getTravel() - 1) unlock();
  });

  const release = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('is-dragging');
    if (unlocked) return;
    if (dx >= getTravel() * UNLOCK_RELEASE_RATIO) {
      moveHandle(getTravel());
      unlock();
    } else {
      moveHandle(0);               // 원위치로 복귀 (CSS transition)
      label.style.opacity = '';
    }
  };

  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);

  // 키보드 접근성: Enter / Space / → 로도 해제 가능
  handle.addEventListener('keydown', (e) => {
    if (['Enter', ' ', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      moveHandle(getTravel());
      unlock();
    }
  });

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    dragging = false;
    handle.classList.remove('is-dragging');
    handle.disabled = true;
    device.classList.add('is-unlocked');   // CSS 애니메이션 시작
    document.documentElement.classList.add('is-fixed');   // 페이지 자체 스크롤 방지

    // 1단계 타이핑이 끝나면 스크롤 입력을 받기 시작
    startTyping(typingIntro, TEXT_INTRO, INTRO_TYPING_DELAY, INTRO_TYPING_INTERVAL, enableScroll);
  }

  /* ==========================================================
     2단계. 스크롤 다운(프로필 보기) / 스크롤 업(되돌아가기)
     ========================================================== */
  let touchStartY = null;

  // dir: 1 = 아래로(앞으로), -1 = 위로(되돌아가기)
  function go(dir) {
    if (locked) return;
    if (dir > 0) {
      if (stage === 1) showProfile();
      else if (stage === 2 && profileDone) startWalk();   // 프로필 타이핑이 끝나야 다음 장면
      else if (stage === 3) startSit();                   // 자동 전환을 기다리지 않고 바로 다음 장면
      else if (stage === 4 && restDone) startPhone();     // 소파 문구 타이핑이 끝나면 스크롤로 다음 장면
    } else {
      if (stage === 5) rewindPhone();
      else if (stage === 4) rewindSit();
      else if (stage === 3) rewindWalk();
      else if (stage === 2) hideProfile();
    }
  }

  const onWheel = (e) => {
    if (e.deltaY !== 0) go(e.deltaY > 0 ? 1 : -1);
  };

  const onKey = (e) => {
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) go(1);
    if (['ArrowUp', 'PageUp'].includes(e.key)) go(-1);
  };

  const onTouchStart = (e) => { touchStartY = e.touches[0].clientY; };

  const onTouchMove = (e) => {
    if (touchStartY === null) return;
    const diff = touchStartY - e.touches[0].clientY;   // 양수: 위로 스와이프(= 아래로 스크롤)
    if (Math.abs(diff) > SWIPE_DISTANCE) {
      go(diff > 0 ? 1 : -1);
      touchStartY = null;
    }
  };

  function enableScroll() {
    locked = false;
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
  }

  function lockFor(ms) {
    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => { locked = false; }, ms);
  }

  function showProfile() {
    stage = 2;
    lockFor(STAGE_LOCK_TIME);
    clearTimeout(resetTimer);
    resetTyping(typingProfile);
    device.classList.add('is-scrolled');   // 이동 / 클립 / 프로필 칸 애니메이션

    profileDone = false;
    profileTyping = startTyping(typingProfile, TEXT_PROFILE, PROFILE_TYPING_DELAY, PROFILE_TYPING_INTERVAL,
      () => { profileDone = true; });
  }

  function hideProfile() {
    stage = 1;
    lockFor(STAGE_LOCK_TIME);
    if (profileTyping) profileTyping.cancel();   // 타이핑 도중이면 중단
    profileDone = false;
    device.classList.remove('is-scrolled');      // CSS transition이 반대로 재생됨

    // 문구가 페이드아웃된 뒤 다음 진입을 위해 초기화
    resetTimer = setTimeout(() => resetTyping(typingProfile), PROFILE_FADE_TIME);
  }

  /* ==========================================================
     3단계. 걸어서 집으로 (스크롤 다운) / 되돌아가기 (스크롤 업)
     ========================================================== */
  // CSS 변수 --walk-time(예: '4s')을 ms로 읽어옴 → 영상/이동 시간을 CSS 한 곳에서만 관리
  const getWalkTime = () => {
    const v = getComputedStyle(device).getPropertyValue('--walk-time').trim();
    return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000;
  };

  const later = (fn, ms) => { walkTimers.push(setTimeout(fn, ms)); };
  const clearWalkTimers = () => { walkTimers.forEach(clearTimeout); walkTimers = []; };

  const playVideo = (video) => {
    video.currentTime = 0;
    const p = video.play();
    if (p && p.catch) p.catch(() => {});   // 자동재생이 막혀도 장면은 계속 진행
  };

  function startWalk() {
    stage = 3;
    const walkTime = getWalkTime();
    lockFor(WALK_START_DELAY + walkTime + 100);
    clearTimeout(resetTimer);
    clearWalkTimers();
    resetTyping(typingDay);
    resetTyping(typingRest);
    device.classList.remove('is-sit');
    arrived = false;
    dayDone = false;

    // T=0 : 프로필 칸 / 클립 / 프로필 문구가 사라짐
    device.classList.add('is-walk');

    // T=0.5s : 인물 PNG → 영상으로 교체하고 걷기 시작 (프레임·집·인물 이동)
    later(() => {
      device.classList.add('is-walking', 'is-man-out');
      walker.classList.remove('is-reverse');
      playVideo(videoFwd);
    }, WALK_START_DELAY);

    // 문 앞에 도착
    later(() => { arrived = true; scheduleSit(); }, WALK_START_DELAY + walkTime + 50);

    // 도착할 즈음 일상 문구 타이핑 시작 → 다 치고 잠시 뒤 스크롤 없이 컷 전환
    dayTyping = startTyping(typingDay, TEXT_DAY, DAY_TYPING_DELAY, DAY_TYPING_INTERVAL,
      () => { dayDone = true; scheduleSit(); });
  }

  // ---- 4단계: 소파에 앉은 장면 (컷 전환) ----
  // 도착 + 일상 문구 타이핑이 모두 끝나면 잠시 뒤 자동으로 컷 전환
  function scheduleSit() {
    if (stage === 3 && arrived && dayDone) later(startSit, SIT_CUT_HOLD);
  }

  function startSit() {
    if (stage !== 3) return;
    stage = 4;
    lockFor(SIT_LOCK_TIME);
    clearWalkTimers();
    if (dayTyping) dayTyping.cancel();
    finishTyping(typingDay);                   // 되돌아왔을 때 문구가 끝까지 쳐진 상태로 보이도록
    device.classList.add('is-sit');            // 디졸브 + 확대: 걷는 인물/일상 문구 → 소파에 앉은 인물
    typingRest.classList.add('is-waiting');    // 문구가 나오기 전까지 언더바만 먼저 깜빡임
    restDone = false;
    restTyping = startTyping(typingRest, TEXT_REST, REST_TYPING_DELAY, REST_TYPING_INTERVAL,
      () => { restDone = true; });
  }

  function rewindSit() {
    stage = 3;
    lockFor(SIT_LOCK_TIME);
    clearWalkTimers();
    if (restTyping) restTyping.cancel();
    restDone = false;
    device.classList.add('is-sit-back');
    device.classList.remove('is-sit');         // 디졸브: 문 앞에 선 인물/일상 문구로 되돌아감
    resetTyping(typingRest);
    later(() => device.classList.remove('is-sit-back'), SIT_LOCK_TIME);
  }

  // ---- 5단계: 휴대폰 장면 (스크롤하면 확대되며 이어짐) ----
  function startPhone() {
    if (stage !== 4) return;
    stage = 5;
    lockFor(PHONE_LOCK_TIME);
    clearWalkTimers();
    resetTyping(typingPhone);
    resetTyping(typingCaption);
    device.classList.remove('is-phone-back', 'is-caption-off');
    device.classList.add('is-phone');          // 확대 + 휴대폰 카드 등장 + 상태바 2008 + 소파 문구 사라짐

    // 확대 도중: 자막 타이핑 → 다 치고 잠시 유지 → 사라짐
    captionTyping = startTyping(typingCaption, TEXT_CAPTION, PHONE_CAPTION_DELAY, PHONE_CAPTION_INTERVAL,
      () => later(() => device.classList.add('is-caption-off'), PHONE_CAPTION_HOLD));

    // 카드가 자리 잡은 뒤: 2008년 휴대폰 문구 타이핑
    phoneTyping = startTyping(typingPhone, TEXT_PHONE, PHONE_TYPING_DELAY, PHONE_TYPING_INTERVAL);
  }

  function rewindPhone() {
    stage = 4;
    lockFor(PHONE_BACK_TIME);
    clearWalkTimers();                         // 자막이 사라지는 예약 등 남은 타이머 정리
    if (phoneTyping) phoneTyping.cancel();
    if (captionTyping) captionTyping.cancel();
    device.classList.add('is-phone-back');
    device.classList.remove('is-phone', 'is-caption-off');   // CSS transition이 반대로 재생됨 (확대가 풀리며 집으로 돌아옴)
    later(() => { resetTyping(typingPhone); resetTyping(typingCaption); }, 600);   // 문구가 사라진 뒤 초기화
    later(() => device.classList.remove('is-phone-back'), PHONE_BACK_TIME);
  }

  function rewindWalk() {
    stage = 2;
    const walkTime = getWalkTime();
    lockFor(walkTime + 200);
    clearWalkTimers();
    if (dayTyping) dayTyping.cancel();

    // T=0 : 정방향 영상의 마지막 프레임 → 역재생 영상의 첫 프레임(동일 장면)으로 이어받아 모든 이동이 반대로 재생됨
    walker.classList.add('is-reverse');
    device.classList.add('is-reversing', 'is-rewind');
    device.classList.remove('is-walking', 'is-walk');
    playVideo(videoRev);

    // 일상 문구는 페이드아웃된 뒤 초기화
    later(() => resetTyping(typingDay), 500);

    // 이동이 끝나면 영상 → 인물 PNG로 되돌림
    later(() => {
      device.classList.remove('is-reversing', 'is-rewind', 'is-man-out');
      walker.classList.remove('is-reverse');
      videoRev.pause();
      videoRev.currentTime = 0;
      videoFwd.pause();
      videoFwd.currentTime = 0;
    }, walkTime + 50);
  }

  /* ==========================================================
     공통. 타이핑 (글자 단위로 이미지를 드러내고, 끝나면 언더바 표시)
     ========================================================== */
  function startTyping(wrapper, spec, delay, interval, onDone) {
    const textEl = wrapper.querySelector('.typing__text');
    let timer = null;
    const startTimer = setTimeout(() => {
      wrapper.classList.remove('is-waiting');   // 글자가 나오기 시작하면 대기용 언더바는 사라짐
      let i = 0;
      timer = setInterval(() => {
        const hidden = ((spec.width - spec.edges[i]) / spec.width) * 100;
        textEl.style.setProperty('--hidden', `${hidden}%`);
        i += 1;
        if (i >= spec.edges.length) {
          clearInterval(timer);
          wrapper.classList.add('is-done');   // 마지막에 언더바 표시
          if (onDone) onDone();
        }
      }, interval);
    }, delay);

    return { cancel: () => { clearTimeout(startTimer); clearInterval(timer); } };
  }

  // 타이핑 문구를 끝까지 쳐진 상태(언더바 포함)로 만듦
  function finishTyping(wrapper) {
    wrapper.querySelector('.typing__text').style.setProperty('--hidden', '0%');
    wrapper.classList.add('is-done');
  }

  // 타이핑 문구를 처음 상태(글자 없음, 언더바 없음)로 되돌림
  function resetTyping(wrapper) {
    wrapper.classList.remove('is-done', 'is-waiting');
    wrapper.querySelector('.typing__text').style.setProperty('--hidden', '100%');
  }
})();
