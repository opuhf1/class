// 견적·협약 문의 폼 (한국어·영어 페이지 공용)
// - 주소의 ?type=partner, ?method=roof 등을 받아 미리 선택
// - 입력 확인(필수·형식) 후 결과를 화면에만 보여줌 (서버 전송 없음)

const form = document.getElementById('form');
const params = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const EN = document.documentElement.lang === 'en';

const L = EN ? {
  head: {
    quote:   { label: 'Inquiry', title: 'Request a Quote', desc: 'Quickly check questions you may have before construction.' },
    partner: { label: 'Partner', title: 'Partnership Inquiry', desc: 'We are looking for partner companies to build sustainable growth together.' },
  },
  site: 'Pentech',
  name: 'Please enter the contact person.',
  phoneEmpty: 'Please enter a contact number.',
  phoneBad: 'Please check the number format. e.g. 010-1234-5678',
  emailBad: 'Please check the email format. e.g. name@example.com',
  message: 'Please write at least 5 characters.',
  agree: 'Please agree to the collection of personal information.',
  doneTitle: 'Your entries look good',
  type: 'Inquiry type', method: 'Method', person: 'Contact person', phone: 'Contact number',
  typeQuote: 'Quote · construction', typePartner: 'Partnership',
  note: 'This is a class demo site, so nothing was actually sent. For real consultation, please call 1599-7041.',
} : {
  head: {
    quote:   { label: 'Inquiry', title: '견적 문의', desc: '시공 전 궁금한 사항을 빠르게 확인하실 수 있습니다.' },
    partner: { label: 'Partner', title: '협약 문의', desc: '지속가능한 상생을 위한 협력 파트너를 기다립니다.' },
  },
  site: '펜테크',
  name: '담당자명을 입력해 주세요.',
  phoneEmpty: '연락처를 입력해 주세요.',
  phoneBad: '연락처 형식을 확인해 주세요. 예: 010-1234-5678',
  emailBad: '이메일 형식을 확인해 주세요. 예: name@example.com',
  message: '문의내용을 5자 이상 적어 주세요.',
  agree: '개인정보 수집에 동의해 주세요.',
  doneTitle: '입력 내용을 확인했습니다',
  type: '문의 종류', method: '관련 공법', person: '담당자명', phone: '연락처',
  typeQuote: '견적·시공 문의', typePartner: '협약 문의',
  note: '수업용 시연 페이지라 실제로 전송되지 않았습니다. 실제 상담은 1599-7041로 연락해 주세요.',
};

function setType(type) {
  const h = L.head[type] || L.head.quote;
  $('head-label').textContent = h.label;
  $('head-title').textContent = h.title;
  $('head-desc').textContent = h.desc;
  document.title = `${h.title} | ${L.site}`;
  $('method-field').hidden = type === 'partner';   // 협약 문의는 공법 선택이 필요 없음
}

// 주소로 넘어온 값 미리 채우기
if (params.get('type') === 'partner') form.querySelector('input[value="partner"]').checked = true;
if (params.get('method')) $('method').value = params.get('method');
setType(form.type.value);
form.addEventListener('change', e => { if (e.target.name === 'type') setType(e.target.value); });

// ── 입력 확인 ──
const RULES = {
  name:    v => v.trim() ? '' : L.name,
  phone:   v => !v.trim() ? L.phoneEmpty
              : /^\+?\d[\d\s-]{7,15}\d$/.test(v.trim()) ? '' : L.phoneBad,
  email:   v => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : L.emailBad,
  message: v => v.trim().length >= 5 ? '' : L.message,
};

function check(id) {
  const el = $(id);
  const msg = id === 'agree' ? (el.checked ? '' : L.agree) : RULES[id](el.value);
  $(`${id}-err`).textContent = msg;
  el.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}

['name', 'phone', 'email', 'message'].forEach(id => $(id).addEventListener('blur', () => check(id)));
$('agree').addEventListener('change', () => check('agree'));

form.addEventListener('submit', e => {
  e.preventDefault();
  const ids = ['name', 'phone', 'email', 'message', 'agree'];
  const bad = ids.filter(id => !check(id));
  if (bad.length) {
    $(bad[0]).focus();               // 첫 번째로 틀린 칸으로 이동
    $('result').hidden = true;
    return;
  }
  const type = form.type.value;
  const method = $('method').selectedOptions[0].textContent;
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  $('result').innerHTML = `
    <h3>${L.doneTitle}</h3>
    <dl>
      <dt>${L.type}</dt><dd>${type === 'partner' ? L.typePartner : L.typeQuote}</dd>
      ${type === 'partner' ? '' : `<dt>${L.method}</dt><dd>${esc(method)}</dd>`}
      <dt>${L.person}</dt><dd>${esc($('name').value)}</dd>
      <dt>${L.phone}</dt><dd>${esc($('phone').value)}</dd>
    </dl>
    <p>${L.note}</p>`;
  $('result').hidden = false;
  $('result').focus();
});
