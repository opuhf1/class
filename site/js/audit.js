// ============================================================
// 자동 측정기 (audit.js)
// - 사이트 페이지 주소 뒤에 ?audit 를 붙이면 오른쪽에 측정 결과가 뜬다.
// - 다른 사이트(예: pentech.kr)는 개발자 도구 콘솔에 이 파일 내용을 붙여 넣어 실행한다.
// - 결과의 [결과 복사]를 눌러 평가시스템.html 의 "자동 측정 붙여넣기"에 넣는다.
// ============================================================
(function () {
  const visible = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0';
  };
  const parse = c => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // 글자 뒤의 실제 배경색 찾기 (배경 이미지가 있으면 판단 불가 → null)
  const bgOf = el => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = parse(s.backgroundColor);
      if (c.length >= 3 && (c[3] === undefined || c[3] >= 0.5)) return c.slice(0, 3);
    }
    return [255, 255, 255];
  };

  // ── 글자 요소 모으기 ──
  const textEls = [...document.body.querySelectorAll('*')].filter(el =>
    [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && visible(el) &&
    !el.closest('#audit-panel, script, style, noscript'));

  // 글자 크기
  const sizes = textEls.map(el => parseFloat(getComputedStyle(el).fontSize));
  const small = sizes.filter(s => s < 16).length;

  // 색 대비
  let lowContrast = 0, contrastChecked = 0; const lowSamples = [];
  textEls.forEach(el => {
    const s = getComputedStyle(el);
    const bg = bgOf(el); if (!bg) return;
    const fg = parse(s.color); if (fg.length < 3) return;
    contrastChecked++;
    const size = parseFloat(s.fontSize), bold = parseInt(s.fontWeight, 10) >= 700;
    const need = (size >= 24 || (size >= 18.66 && bold)) ? 3 : 4.5;
    const r = ratio(fg.slice(0, 3), bg);
    if (r < need) { lowContrast++; if (lowSamples.length < 5) lowSamples.push(`${el.textContent.trim().slice(0, 20)} (${r.toFixed(1)}:1)`); }
  });

  // 이미지 대체 텍스트
  const imgs = [...document.images].filter(visible);
  // 설명이 없는 이미지: alt 속성이 없거나 비어 있음 (단, 그림 묶음에 설명이 따로 있으면 장식으로 봄)
  const noAlt = imgs.filter(i => !i.hasAttribute('alt') ||
    (i.getAttribute('alt') === '' && !i.closest('[role="img"][aria-label]'))).length;

  // 제목 순서
  const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(h => +h.tagName[1]);
  let skipped = 0; hs.forEach((l, i) => { if (i && l - hs[i - 1] > 1) skipped++; });

  // 폼 라벨
  const controls = [...document.querySelectorAll('input:not([type=hidden]):not([type=submit]), select, textarea')].filter(visible);
  const unlabeled = controls.filter(c => !(c.labels && c.labels.length) && !c.getAttribute('aria-label') && !c.getAttribute('aria-labelledby')).length;

  // 누를 수 있는 요소 크기 (44px 미만), 문장 속 글자 링크는 제외
  const interactive = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')].filter(visible)
    .filter(el => !(el.tagName === 'A' && el.closest('p, li, dd') && getComputedStyle(el).display === 'inline'));
  const smallTargets = interactive.filter(el => { const r = el.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length;

  // 채운 버튼(배경색이 있는 버튼 모양) 수: 전체 / 첫 화면
  const filled = [...document.querySelectorAll('a, button')].filter(visible)
    .filter(el => !el.matches('.skip, .skip-link, [href="#main"]') && el.getBoundingClientRect().bottom > 0)
    .filter(el => {
    const c = parse(getComputedStyle(el).backgroundColor);
    if (c.length < 3 || c[3] === 0) return false;
    const [r, g, b] = c; return !(r > 240 && g > 240 && b > 240);
  });
  const firstScreenFilled = filled.filter(el => el.getBoundingClientRect().top < innerHeight).length;

  // 메뉴 · 문의 경로
  const nav = document.querySelector('nav, header');
  const navLinks = nav ? [...nav.querySelectorAll('a')].filter(visible).length : 0;
  const header = document.querySelector('header') || document.body;
  const contactInHeader = [...header.querySelectorAll('a')].some(a => /문의|contact|inquiry/i.test(a.textContent + a.href));

  // 내용 키워드
  const text = document.body.innerText;
  const has = words => words.filter(w => text.includes(w));

  const result = {
    측정일: new Date().toISOString().slice(0, 10),
    주소: location.href.replace(/[?#].*$/, ''),
    화면폭: innerWidth,
    // 디자인
    첫화면_채운버튼수: firstScreenFilled,
    전체_채운버튼수: filled.length,
    가로스크롤: document.documentElement.scrollWidth > innerWidth + 1,
    // 접근성
    언어설정: document.documentElement.lang || '(없음)',
    본문바로가기: !!document.querySelector('a[href="#main"], a.skip, .skip-link, a[href^="#content"]'),
    가장작은글자px: sizes.length ? Math.min(...sizes) : null,
    글자16px미만비율: sizes.length ? Math.round(small / sizes.length * 100) : null,
    대비부족글자: `${lowContrast} / ${contrastChecked}`,
    대비부족예시: lowSamples,
    설명없는이미지: `${noAlt} / ${imgs.length}`,
    h1개수: hs.filter(l => l === 1).length,
    제목단계건너뜀: skipped,
    라벨없는입력칸: `${unlabeled} / ${controls.length}`,
    작은터치영역: `${smallTargets} / ${interactive.length}`,
    // 정보 전달
    메뉴링크수: navLinks,
    머리글에문의경로: contactInHeader,
    부위키워드: has(['지붕', '외벽', '바닥', '에어레카']),
    신뢰키워드: has(['특허', '인증', '시험성적', '연혁']),
    유튜브링크수: document.querySelectorAll('a[href*="youtu"]').length,
  };

  // ── 결과 패널 ──
  const old = document.getElementById('audit-panel'); if (old) old.remove();
  const panel = document.createElement('aside');
  panel.id = 'audit-panel';
  panel.setAttribute('aria-label', '자동 측정 결과');
  panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;width:min(380px,calc(100vw - 32px));max-height:70vh;overflow:auto;background:#111a33;color:#e9eefc;font:14px/1.6 sans-serif;border-radius:14px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.4)';
  const rows = Object.entries(result).map(([k, v]) =>
    `<tr><th style="text-align:left;padding:3px 10px 3px 0;font-weight:600;color:#9fb0d8;vertical-align:top">${k}</th><td style="padding:3px 0">${Array.isArray(v) ? (v.join(', ') || '-') : v}</td></tr>`).join('');
  panel.innerHTML = `<strong style="font-size:16px">자동 측정 결과</strong>
    <table style="width:100%;border-collapse:collapse;margin-top:10px">${rows}</table>
    <div style="display:flex;gap:8px;margin-top:14px">
      <button type="button" id="audit-copy" style="flex:1;min-height:44px;border:0;border-radius:8px;background:#1764e3;color:#fff;font-weight:700;cursor:pointer">결과 복사</button>
      <button type="button" id="audit-close" style="min-height:44px;padding:0 14px;border:1px solid #4a5a85;border-radius:8px;background:none;color:#e9eefc;cursor:pointer">닫기</button>
    </div><p id="audit-msg" role="status" style="margin:8px 0 0;color:#9fb0d8"></p>`;
  document.body.appendChild(panel);
  const json = JSON.stringify(result, null, 2);
  panel.querySelector('#audit-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(json); panel.querySelector('#audit-msg').textContent = '복사했어요. 평가시스템에 붙여 넣으세요.'; }
    catch (e) { panel.querySelector('#audit-msg').textContent = '복사가 막혀 있어요. 콘솔의 결과를 복사하세요.'; }
  };
  panel.querySelector('#audit-close').onclick = () => panel.remove();
  console.log('[자동 측정]', json);
  window.__audit = result;
})();
