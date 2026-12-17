// 공법·시공사례 페이지
// 1) 지붕/외벽/바닥 탭 전환 (주소 #roof #wall #floor 로 바로 열림)
// 2) 부위별 옥상남TV 영상: 종류(원리·과정·사례)로 거르기 + 더 보기

const AREAS = ['roof', 'wall', 'floor'];
const tabs = AREAS.map(a => document.getElementById(`tab-${a}`));
const panels = AREAS.map(a => document.getElementById(a));

function openTab(area, focus) {
  if (!AREAS.includes(area)) area = 'roof';
  AREAS.forEach((a, i) => {
    const on = a === area;
    tabs[i].setAttribute('aria-selected', String(on));
    tabs[i].tabIndex = on ? 0 : -1;
    panels[i].hidden = !on;
  });
  if (focus) tabs[AREAS.indexOf(area)].focus();
  // 새로 보인 패널의 등장 효과 요소를 바로 보이게
  panels[AREAS.indexOf(area)].querySelectorAll('.sec-head, .video').forEach(el => el.classList.add('is-in'));
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => {
    openTab(AREAS[i]);
    history.replaceState(null, '', `#${AREAS[i]}`);
  });
  // 좌우 화살표로 탭 이동
  tab.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + AREAS.length) % AREAS.length;
    openTab(AREAS[next], true);
    history.replaceState(null, '', `#${AREAS[next]}`);
  });
});

// ── 옥상남TV 영상 (부위별 · 종류별) ──
const TYPE = window.PT_TYPE;   // js/videos-data.js
const VIDEOS = window.PT_VIDEOS; // js/videos-data.js (옥상남TV 페이지와 같은 목록)
const SHOW = 6;
const state = {};
// 페이지 언어에 따라 버튼 글자를 바꿈 (en/ 폴더의 영어 페이지 지원)
const EN = document.documentElement.lang === 'en';
const T = EN
  ? { all: 'All', fold: 'Show less', more: n => `Show ${n} more videos` }
  : { all: '전체', fold: '접기', more: n => `영상 ${n}개 더 보기` };

function renderVideos(area) {
  const s = state[area] || (state[area] = { type: '전체', open: false });
  const list = VIDEOS[area].filter(v => s.type === '전체' || v[1] === s.type);
  const types = ['전체', ...new Set(VIDEOS[area].map(v => v[1]))];

  document.querySelector(`.vfilter[data-area="${area}"]`).innerHTML = types.map(t => {
    const n = t === '전체' ? VIDEOS[area].length : VIDEOS[area].filter(v => v[1] === t).length;
    return `<button type="button" data-type="${t}" aria-pressed="${t === s.type}">${t === '전체' ? T.all : TYPE[t]} ${n}</button>`;
  }).join('');

  const shown = s.open ? list : list.slice(0, SHOW);
  document.querySelector(`.vgrid[data-area="${area}"]`).innerHTML = shown.map(([id, t, title]) =>
    `<a class="video is-in" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">
       <div class="th" style="background-image:url('https://img.youtube.com/vi/${id}/hqdefault.jpg')"></div>
       <small>${TYPE[t]}</small><p>${title}</p></a>`).join('');

  const more = document.querySelector(`[data-more="${area}"]`);
  more.hidden = list.length <= SHOW;
  more.textContent = s.open ? T.fold : T.more(list.length - SHOW);
}

AREAS.forEach(area => {
  renderVideos(area);
  document.querySelector(`.vfilter[data-area="${area}"]`).addEventListener('click', e => {
    const b = e.target.closest('[data-type]'); if (!b) return;
    state[area].type = b.dataset.type; state[area].open = false; renderVideos(area);
  });
  document.querySelector(`[data-more="${area}"]`).addEventListener('click', () => {
    state[area].open = !state[area].open; renderVideos(area);
  });
});

// 처음 열 때 주소의 #roof / #wall / #floor 를 따름 (#videos 는 지붕 영상으로)
// 메뉴에서 지붕·외벽·바닥을 골라 들어오면 그 탭을 열고 탭 위치로 내려감
function fromHash() {
  const h = location.hash.slice(1);
  if (h === 'videos') { openTab('roof'); document.querySelector('.vgrid[data-area="roof"]').scrollIntoView(); return; }
  openTab(h);
  if (AREAS.includes(h)) document.querySelector('.tabs-bar').scrollIntoView({ block: 'start' });
}
fromHash();
window.addEventListener('hashchange', fromHash);
