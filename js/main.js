// 펜테크 리뉴얼 — 공통 스크립트
// 2) 스크롤을 내리면 내용이 아래에서 부드럽게 떠오르는 효과
//    - "움직임 줄이기"를 켠 사용자에게는 적용하지 않음
//    - 자바스크립트가 꺼져 있으면 처음부터 모두 보임
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const SELECTOR = [
    '.hero .wrap > *', '.page-head .wrap > *', '.sec-head',
    '.area', '.aireka > *', '.history > *', '.video',
    '.reveal', '.cta-band .wrap > *'
  ].join(',');
  const items = [...document.querySelectorAll(SELECTOR)];
  document.documentElement.classList.add('reveal-on');

  // 같은 줄에 있는 카드끼리는 조금씩 시차를 둠
  items.forEach(el => {
    const siblings = [...el.parentElement.children].filter(c => items.includes(c));
    const i = siblings.indexOf(el);
    el.style.setProperty('--delay', `${Math.min(i, 5) * 90}ms`);
  });

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  // 지켜보는 요소에만 .rv 를 붙여 숨김 → 나중에 그려지는 영상 카드 등은 숨기지 않음
  items.forEach(el => { el.classList.add('rv'); io.observe(el); });
})();

const AUDIT_SRC = document.currentScript.src.replace(/main\.js(\?.*)?$/, 'audit.js');
// 3) 주소 뒤에 ?audit 를 붙이면 자동 측정기(audit.js)를 불러옴 — 평가용
if (new URLSearchParams(location.search).has('audit')) {
  document.documentElement.classList.remove('reveal-on'); // 측정할 때는 등장 효과를 끄고 모두 보이게
  window.addEventListener('load', () => {
    const s = document.createElement('script');
    s.src = AUDIT_SRC; // main.js와 같은 폴더의 audit.js (en/ 페이지에서도 동작)
    document.body.appendChild(s);
  });
}

// 1) 좁은 화면에서 메뉴 열고 닫기
(function () {
  const header = document.querySelector('.site-header');
  const btn = document.querySelector('.menu-btn');
  if (!header || !btn) return;
  btn.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '✕' : '☰';
  });
})();

// 4) 공법·시공사례 펼침 메뉴
//    - 마우스: 올리면 열리고, 벗어나면 잠깐 뒤 닫힘
//    - 키보드: Tab으로 들어오면 열리고, 밖으로 나가면 닫힘 / Esc로 닫힘
//    - 터치(휴대폰): 눌러서 열고 닫기
(function () {
  const toggles = [...document.querySelectorAll('.sub-toggle')];
  const closeAll = except => toggles.forEach(t => { if (t !== except) t.setAttribute('aria-expanded', 'false'); });
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const wide = window.matchMedia('(min-width: 1241px)');   // 넓은 화면(가로 메뉴)일 때만 마우스 올림으로 열기

  toggles.forEach(t => {
    const item = t.closest('.has-sub');
    let timer;
    const open = () => { clearTimeout(timer); closeAll(t); t.setAttribute('aria-expanded', 'true'); };
    const close = () => { timer = setTimeout(() => t.setAttribute('aria-expanded', 'false'), 180); };

    item.addEventListener('mouseenter', () => { if (canHover.matches && wide.matches) open(); });
    item.addEventListener('mouseleave', () => { if (canHover.matches && wide.matches) close(); });
    item.addEventListener('focusin', () => { if (wide.matches) open(); });
    item.addEventListener('focusout', e => { if (!item.contains(e.relatedTarget)) close(); });

    // 터치 화면이나 좁은 화면에서는 눌러서 열고 닫기
    t.addEventListener('click', () => {
      if (canHover.matches && wide.matches) return;      // 마우스 화면에서는 이미 열려 있음
      const isOpen = t.getAttribute('aria-expanded') === 'true';
      closeAll(t);
      t.setAttribute('aria-expanded', String(!isOpen));
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.has-sub')) closeAll(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = toggles.find(t => t.getAttribute('aria-expanded') === 'true');
    if (open) { closeAll(); open.focus(); }
  });
  // 같은 페이지 안에서 지붕·외벽·바닥을 고르면 메뉴를 닫음
  document.querySelectorAll('.sub a').forEach(a => a.addEventListener('click', () => {
    closeAll();
    const header = document.querySelector('.site-header');
    if (header) header.classList.remove('open');
  }));
})();

// 5) 메인 첫 화면 사진: 5초마다 다음 사진으로 (점 버튼으로 바로 이동, 마우스를 올리면 잠시 멈춤)
(function () {
  const box = document.querySelector('.hero-img[data-slides]');
  if (!box) return;
  const imgs = [...box.querySelectorAll('img')];
  if (imgs.length < 2) return;
  const d = box.dataset;
  const ctrl = document.createElement('div');
  ctrl.className = 'slide-ctrl';
  const go = i => `${d.go.endsWith(' ') ? d.go + (i + 1) : (i + 1) + d.go}`;
  ctrl.innerHTML = imgs.map((_, i) => `<button type="button" class="dot" aria-label="${go(i)}"></button>`).join('');
  box.appendChild(ctrl);
  const dots = [...ctrl.querySelectorAll('.dot')];
  let cur = 0, timer = null;
  // "움직임 줄이기"를 켠 사용자는 처음부터 멈춘 상태
  let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(i) {
    cur = (i + imgs.length) % imgs.length;
    imgs.forEach((im, k) => im.classList.toggle('on', k === cur));
    dots.forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
  }
  function setPlay(on) {
    playing = on;
    clearInterval(timer);
    if (on) timer = setInterval(() => show(cur + 1), 5000);
  }
  dots.forEach((b, k) => b.addEventListener('click', () => { show(k); setPlay(playing); }));
  // 마우스를 올리면 잠시 멈춤
  box.addEventListener('mouseenter', () => clearInterval(timer));
  box.addEventListener('mouseleave', () => setPlay(playing));
  show(0); setPlay(playing);
})();


// 6) 메인 연혁: 스크롤을 내리는 만큼 오래된 해부터 차례로 전등이 켜지고, 사진이 바뀜
//    - 화면 가운데쯤(60% 높이)을 지난 해까지 불이 켜짐 → 올리면 다시 꺼짐
//    - 해를 누르면 그 해의 사진을 바로 볼 수 있음
(function () {
  const list = document.querySelector('.timeline[data-play]');
  const photo = document.querySelector('.hist-photo');
  if (!list || !photo) return;
  const items = [...list.children];
  const shots = [...photo.querySelectorAll('.shot')];
  let cur = -2;

  function show(i) {
    if (i === cur) return;
    cur = i;
    items.forEach((li, k) => { li.classList.toggle('lit', k <= i); li.classList.toggle('now', k === i); });
    shots.forEach((s, k) => s.classList.toggle('on', k === Math.max(i, 0)));   // 아직 안 켜졌을 땐 첫 사진
    const end = i < 0 ? 0 : items[i].offsetTop + 30;
    list.style.setProperty('--p', `${end}px`);
  }
  function onScroll() {
    const line = window.innerHeight * 0.6;
    let i = -1;
    items.forEach((li, k) => { if (li.getBoundingClientRect().top + 20 < line) i = k; });
    show(i);
  }
  items.forEach((li, k) => li.querySelector('button').addEventListener('click', () => show(k)));

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(items.length - 1); return; }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();

// 7) 유튜브 영상: 누르면 홈페이지 안의 창에서 재생
//    - 웹 주소(http/https)로 열었을 때만 동작 (파일로 열면 유튜브가 재생을 막아서 지금처럼 새 탭으로 엶)
//    - Esc · 닫기 버튼 · 바깥 클릭으로 닫힘, 닫으면 원래 누른 영상으로 초점이 돌아감
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  const en = document.documentElement.lang === 'en';
  const modal = document.createElement('div');
  modal.className = 'yt-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', en ? 'Video player' : '영상 재생');
  modal.innerHTML = `<div class="yt-box">
      <div class="yt-bar"><p></p><button type="button" class="yt-close" aria-label="${en ? 'Close video' : '영상 닫기'}">✕</button></div>
      <div class="yt-frame"></div>
      <a class="yt-more" target="_blank" rel="noopener">${en ? 'Watch on YouTube ↗' : '유튜브에서 보기 ↗'}</a>
    </div>`;
  document.body.appendChild(modal);
  const title = modal.querySelector('.yt-bar p');
  const frame = modal.querySelector('.yt-frame');
  const more = modal.querySelector('.yt-more');
  const closeBtn = modal.querySelector('.yt-close');
  let opener = null;

  function open(link, id) {
    opener = link;
    title.textContent = (link.querySelector('p') || link).textContent.trim();
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${en ? 'YouTube video' : '유튜브 영상'}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    more.href = link.href;
    modal.hidden = false;
    document.body.classList.add('yt-open');
    closeBtn.focus();
  }
  function close() {
    if (modal.hidden) return;
    modal.hidden = true;
    frame.innerHTML = '';               // 창을 닫으면 소리도 멈춤
    document.body.classList.remove('yt-open');
    if (opener) opener.focus();
  }
  // 나중에 그려지는 영상 카드(옥상남TV·공법 페이지)도 잡도록 문서 전체에서 받음
  document.addEventListener('click', e => {
    const link = e.target.closest('a.video[href*="youtube.com/watch"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    const id = new URL(link.href).searchParams.get('v');
    if (!id) return;
    e.preventDefault();
    open(link, id);
  });
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {                // 창 안에서만 초점 이동
      const f = [closeBtn, more];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
})();
