import { criteria, scales, original, readExample } from './example.js?v=22';

const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const put = (selector, value) => all(selector).forEach(el => { el.textContent = value; });
const el = (name, text) => {
  const node = document.createElement(name);
  if (text != null) node.textContent = text;
  return node;
};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const film = $('#movie');
const large = $('#large');
const expand = $('#enlarge');
const control = $('.film-switch');
const cinema = $('#cinema');
const guide = $('#guide');
const ring = $('#progress');
const chapters = all('[data-time]');
const videoSource = './mckay-desk-v1.mp4';

function start(video, time) {
  if (!video.hasAttribute('src')) video.src = videoSource;
  if (time != null || video.ended) video.currentTime = time ?? 0;
  video.muted = true;
  video.play().catch(() => updateVideo());
}
function updateVideo() {
  if (film.error) {
    film.hidden = control.hidden = true;
    expand.title = '채점지 크게 보기';
    expand.setAttribute('aria-label', expand.title);
    return;
  }
  control.classList.toggle('playing', !film.paused);
  control.classList.toggle('ended', film.ended);
  const action = film.ended ? '다시 재생' : !film.paused ? '일시 정지' : film.currentTime ? '이어 보기' : '재생';
  control.title = '채점 영상 ' + action;
  control.setAttribute('aria-label', control.title);
  if (film.duration) ring.setAttribute('stroke-dashoffset', String(100 - 100 * film.currentTime / film.duration));
}
function closeOnBackdrop(event) {
  if (event.target !== event.currentTarget) return;
  const rect = event.target.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    event.target.close();
  }
}
for (const box of [guide, cinema]) {
  box.addEventListener('click', closeOnBackdrop);
  box.querySelector('[data-dismiss]').onclick = () => box.close();
}
function show(box) {
  film.pause();
  box.showModal();
  box.scrollTop = 0;
}
$('#how').hidden = false;
$('#how').onclick = () => show(guide);
$('.film-tools').hidden = false;
control.onclick = () => film.paused ? start(film) : film.pause();
for (const event of ['play','ended','pause','timeupdate','error']) film.addEventListener(event, updateVideo);
function stop() { film.pause(); large.pause(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
motion.addEventListener('change', () => { if (motion.matches) stop(); });
const conn = navigator.connection;
if (!document.hidden && !motion.matches && !conn?.saveData && !['2g','slow-2g'].includes(conn?.effectiveType)) start(film);
updateVideo();

function showStill() {
  $('#chapters').hidden = true;
  large.hidden = true;
  $('#movie-name').textContent = '채점 예시';
  $('#still-message').hidden = false;
}
expand.onclick = () => {
  show(cinema);
  if (film.error || large.error) return showStill();
  start(large, 0);
};
large.addEventListener('error', showStill);
cinema.addEventListener('close', () => large.pause());
for (const button of chapters) button.onclick = () => start(large, Number(button.dataset.time));
function syncChapter() {
  const current = chapters.filter(button => Number(button.dataset.time) <= large.currentTime).pop();
  for (const button of chapters) {
    if (button === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}
for (const event of ['timeupdate','seeking','play']) large.addEventListener(event, syncChapter);

const tabs = all('[role=tab]');
const panels = tabs.map(button => $('#' + button.getAttribute('aria-controls')));
let scores = original.slice();
const scale = $('#scale');
let audience = 'student';


// History only identifies a view. Scores and notes are never placed in a URL.
function bookmark(at) {
  const hash = ['#paper','#scores',audience === 'teacher' ? '#faculty' : '#feedback'][at];
  if (location.hash !== hash) history.pushState(null,'',hash);
}
function activate(at, focus = true, save = true) {
  if (save) bookmark(at);
  document.body.classList.toggle('printing',at === 2);
  tabs.forEach((button, i) => {
    const active = at === i;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', button.id);
  });
  if (!focus) return;
  tabs[at].focus({preventScroll:true});
  const rect = $('#exercise').getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    $('#exercise').scrollIntoView({block:'start',behavior:'instant'});
  }
}
tabs.forEach((button,i) => {
  button.onclick = () => activate(i);
  button.onkeydown = e => {
    const last = tabs.length - 1;
    const dirs = {ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+last)%tabs.length,Home:0,End:last};
    if (Object.hasOwn(dirs,e.key)) { e.preventDefault(); activate(dirs[e.key]); }
  };
});
for (const button of all('[data-next]')) {
  button.onclick = () => activate(panels.findIndex(p => p.id === button.dataset.next));
  button.hidden = false;
}
const marker = $('#highlight');
marker.hidden = false;
marker.onclick = () => {
  const isOff = $('#source').classList.toggle('plain');
  marker.setAttribute('aria-pressed', String(!isOff));
  marker.textContent = isOff ? '강조 켜기' : '강조 끄기';
};
$('#print-source').replaceChildren(...Array.from($('#source').childNodes,node => node.cloneNode(true)));
for (const n of scales) scale.add(new Option(n + '점 만점',String(n)));
scale.value = '30';
const say = text => { $('#notice').textContent = text; };

function makeRow(row,i) {
  const item = el('div');
  item.className = 'criterion';
  const name = el('button');
  name.append(el('span', row.title));
  name.className = 'explain';
  name.setAttribute('aria-label', row.title + ' 평가기준');
  name.setAttribute('aria-expanded', 'false');
  const detail = el('div');
  detail.className = 'guideline';
  detail.id = 'guide-' + i;
  detail.hidden = true;
  const revision = el('b');
  detail.append(el('p', row.question), revision);
  name.setAttribute('aria-controls',detail.id);
  name.onclick = () => {
    detail.hidden = !detail.hidden;
    name.setAttribute('aria-expanded',String(!detail.hidden));
  };
  const bar = el('progress');
  bar.max = row.max;
  bar.setAttribute('aria-hidden','true');
  name.append(bar);
  const value = el('span');
  const number = el('b');
  value.append(number,' / ' + row.max);
  const adjust = step => {
    const btn = el('button', step === 1 ? '+' : '−');
    btn.setAttribute('aria-label',row.title + (step === 1 ? ' 1점 올리기' : ' 1점 내리기'));
    btn.onclick = () => {
      const n = scores[i]+step;
      if (n < 0 || n > row.max) return;
      scores[i] = n;
      refresh(row.title+' '+n+'점. ');
    };
    return btn;
  };
  const minus = adjust(-1), plus = adjust(1);
  item.append(name,minus,value,plus,detail);
  $('#criteria').append(item);
  const print = el('div'), printVal = el('b'), printBar = bar.cloneNode();
  const before = el('span',row.initial + ' / ' + row.max);
  before.className = 'teacher-only';
  print.append(el('span',row.title),printBar,before,printVal);
  $('#print-rows').append(print);
  return point => {
    number.textContent = point;
    revision.textContent = '예시 ' + row.initial + '점 → 검토 ' + point + '점';
    print.classList.toggle('changed', point !== row.initial);
    bar.value = printBar.value = point;
    printVal.textContent = point + ' / ' + row.max;
    item.classList.toggle('changed',point !== row.initial);
    minus.setAttribute('aria-disabled',String(!point));
    plus.setAttribute('aria-disabled',String(point === row.max));
  };
}
const rows = criteria.map(makeRow);
function refresh(message) {
  const report = readExample(scores, Number(scale.value));
  rows.forEach((update,i) => update(scores[i]));
  for (const key of ['total','scaled','scale']) put('[data-'+key+']',report[key]);
  const formula = report.total + ' ÷ 100 × ' + report.scale + ' = ' + report.value;
  const rounding = report.value !== report.scaled ? ' → ' + report.scaled + '점' : '점';
  put('#formula',formula+rounding);
  put('#print-formula','환산점수는 정수로 반올림합니다.   ' + formula+rounding);
  $('#evidence .next').firstChild.nodeValue = report.changes.length ? '검토 중인 ' + report.total + '점 보기' : '87점의 채점 내역 보기';
  const student = audience === 'student';
  const delta = report.delta ? (report.delta > 0 ? '+' : '−') + Math.abs(report.delta) + '점' : '변동 없음';
  put('#diff', report.changes.length ? '총점 ' + delta : '최초 87점');
  $('.print-sheet').classList.toggle('for-teacher', !student);
  put('#notes-title',student ? '내 문장 고쳐 쓰기' : '교수 검토 메모');
  put('[data-title]',student ? '학생 피드백지' : '교수용 보고서');
  put('[data-topic]',student ? '글에서 찾은 관점' : '점수 검토 내역');
  put('[data-comment]',student ?
    'AI가 바로 설명해 주는 장점과 잘못된 피드백이 오개념을 키울 가능성을 함께 짚었습니다.' :
    report.changes.length ? '최초 87점 → 검토 ' + report.total + '점 (' + delta + '). ' + report.changes.join(' / ') :
    '다섯 항목의 예시 점수를 그대로 적용했습니다. ' + formula + rounding);
  put('[data-topic2]',student ? '다음 글쓰기 제안' : '검토할 항목');
  put('[data-action]',student ? report.next : report.total === report.max ?
    '모든 항목이 만점입니다. 수업 사례를 다른 교과까지 넓혀 보도록 안내할 수 있습니다.' :
    report.lowest.length === criteria.length ? '다섯 항목의 득점 비율이 같습니다. 같은 수준의 근거가 각 항목에 있는지 확인하세요.' :
    report.lowest.map(row => row.title).join(' / ') + '의 득점 비율이 가장 낮습니다. 해당 평가기준과 원문 근거를 다시 대조해 보세요.');
  if (message) say(message+'원점수 ' + report.total + '점. 환산점수 ' + report.scale + '점 만점 중 ' + report.scaled + '점.');
}
scale.onchange = () => refresh('환산 만점 변경. ');
$('#reset-grades').onclick = () => {
  scores = original.slice();
  scale.value = '30';
  refresh('처음 점수로 복원했습니다. ');
};
function chooseDocument(type) {
  audience = type;
  all('[data-doc]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.doc === type)));
  refresh();
}
for (const button of all('[data-doc]')) button.onclick = () => {
  chooseDocument(button.dataset.doc);
  bookmark(2);
};
$('#print-report').onclick = () => window.print();
$('[role=tablist]').hidden = false;
function route(initial) {
  const hash = location.hash;
  const at = hash === '#scores' ? 1 : ['#feedback','#faculty'].includes(hash) ? 2 : 0;
  if (at === 2) chooseDocument(hash === '#faculty' ? 'teacher' : 'student');
  activate(at,!initial || at !== 0,false);
}
window.addEventListener('hashchange', () => route(false));
refresh();
route(true);
