import { renderFolio, compareReview, renderPrintRadar } from './folio.js?v=26';
import { criteria, scales, readExample, signed, reviewSummary } from './example.js?v=26';
import { setupStatistics } from './stats.js?v=26';

import { createCourse, suggestion } from './answers.js?v=26';
import { setupLedger } from './ledger.js?v=26';

// Old links open the same assignment without discarding the current review.
function upgradeLink() {
  if (location.hash==='#class') history.replaceState(null,'','#course');
}
upgradeLink();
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
for (const box of [guide, cinema, $('#reader'), $('#ledger')]) {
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
if (!['#scores','#faculty','#feedback','#stats','#course'].includes(location.hash) && !document.hidden && !motion.matches && !conn?.saveData && !['2g','slow-2g'].includes(conn?.effectiveType)) start(film);
updateVideo();

let pendingScene = -1;
let sceneFrame = 0;
function releaseScene() {
  pendingScene = -1;
  cancelAnimationFrame(sceneFrame);
}
function showStill() {
  releaseScene();
  $('#chapters').hidden = $('#follow-clip').hidden = true;
  large.hidden = true;
  $('#movie-name').textContent = '채점 예시';
  $('#still-message').hidden = false;
}
expand.onclick = () => {
  show(cinema);
  if (film.error || large.error) return showStill();
  $('#follow-clip').hidden = false;
  start(large, 0);
  syncChapter();
};
large.addEventListener('error', showStill);
cinema.addEventListener('close', () => { releaseScene(); large.pause(); });
// Hold a chosen scene while the reader decides whether to open its rubric.
function pickScene(i) {
  releaseScene();
  pendingScene = i;
  syncChapter();
  if (!large.readyState) return;
  const end = Number(chapters[i+1]?.dataset.time ?? large.duration);
  const target = Number.isFinite(end) ? end - .22 : Number(chapters[i].dataset.time);
  for (let r=0;r<large.seekable.length;r++) {
    if (large.seekable.start(r)<=target && target<=large.seekable.end(r)) {
      large.pause();
      large.currentTime = target;
      releaseScene();
      syncChapter();
      return;
    }
  }
  // On a server without byte ranges keep the requested link active and
  // play to the right frame. Asking to seek there would jump back to zero.
  if (large.currentTime > target) large.currentTime = 0;
  start(large);
  const hold = () => {
    if (pendingScene !== i || !cinema.open || large.paused) return;
    if (large.currentTime < target) {
      sceneFrame = requestAnimationFrame(hold);
      return;
    }
    large.pause();
    releaseScene();
    syncChapter();
  };
  sceneFrame = requestAnimationFrame(hold);
}
for (const [i,button] of chapters.entries()) button.onclick = () => pickScene(i);
large.addEventListener('loadedmetadata',()=>{ if (pendingScene>=0) pickScene(pendingScene); });
large.addEventListener('pointerdown',releaseScene);
$('#follow-clip').addEventListener('focus',()=>large.pause());
$('#follow-clip').addEventListener('pointerdown',()=>large.pause());
function syncChapter() {
  const current = chapters[pendingScene] ?? chapters.filter(button => Number(button.dataset.time) <= large.currentTime).pop();
  const caption = current && current !== chapters[3] ? current.textContent+' 기준 검토하기' : '다섯 항목 검토하기';
  if ($('#follow-clip').textContent !== caption) $('#follow-clip').textContent = caption;
  for (const button of chapters) {
    if (button === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}
for (const event of ['timeupdate','seeking','play']) large.addEventListener(event, syncChapter);

const tabs = all('[role=tab]');
const panels = tabs.map(button => $('#' + button.getAttribute('aria-controls')));
const course=createCourse();
let record=course.active;
record.lead=$('#source').firstChild.textContent;
record.marked=$('#source mark').textContent;
let scores=record.points.slice();
const scale = $('#scale');
let audience = 'student';
let edits=record.edits;
let activeStep = 0;
let selectedCriterion = -1;

// History only identifies a view. Scores and notes are never placed in a URL.
function bookmark(at) {
  const hash = ['#paper','#scores',audience === 'teacher' ? '#faculty' : '#feedback','#stats'][at];
  if (location.hash !== hash) history.pushState(null,'',hash);
}
function activate(at, focus = true, save = true) {
  if (save) bookmark(at);
  document.body.classList.toggle('printing',at === 2 || at === 3);
  document.body.classList.toggle('statistics',at === 3);
  if (at===3 && activeStep!==3) stats.resetSelection();
  tabs.forEach((button, i) => {
    const active = at === i;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', button.id);
  });
  activeStep = at;
  updateDesk();
  if (!focus) return;
  tabs[at].focus({preventScroll:true});
  const rect = $('#exercise').getBoundingClientRect();
  if (innerWidth < 900 && at > 0 && rect.bottom + scrollY <= innerHeight + 64) {
    window.scrollTo({top:0,behavior:'instant'});
    return;
  }
  if (matchMedia('(min-width:900px)').matches && innerHeight>650 && rect.top>=0) return;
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
function updateSource() {
  put('[data-student]','수강생 '+record.id);
  put('[data-letter]',record.id);
  for(const host of [$('#source'),$('#print-source')]) {
    host.replaceChildren(record.lead,el('mark',record.marked));
  }
  const links=record.id==='A' ? [1,3] : [record.initialFocus,record.initialFocus===1?3:1];
  all('[data-focus]').forEach((button,i)=>{
    button.dataset.focus=String(links[i]);
    button.firstChild.nodeValue=criteria[links[i]].title;
  });
}
updateSource();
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
    focusRow(detail.hidden ? i : -1,false);
  };
  const bar = el('progress');
  bar.max = row.max;
  bar.setAttribute('aria-hidden','true');
  const track = el('span');
  track.className = 'bar-track';
  const baseline = el('i');
  baseline.className = 'baseline';

  track.append(bar,baseline);
  name.append(track);
  const value = el('span');
  const number = el('b');
  value.append(number,' / ' + row.max);
  const adjust = step => {
    const btn = el('button', step === 1 ? '+' : '−');
    btn.setAttribute('aria-label',row.title + (step === 1 ? ' 1점 올리기' : ' 1점 내리기'));
    btn.onclick = () => {
      const n = scores[i]+step;
      if (n < 0 || n > row.max) return;
      const next = scores.slice();
      next[i] = n;
      edit(next,Number(scale.value),i,row.title+' '+n+'점. ');
    };
    return btn;
  };
  const minus = adjust(-1), plus = adjust(1);
  item.append(name,minus,value,plus,detail);
  $('#criteria').append(item);
  const print = el('div'), printVal = el('b'), printBar = bar.cloneNode();
  const printTrack = el('span');
  printTrack.className = 'bar-track';
  printTrack.append(printBar,baseline.cloneNode());
  const before = el('span');
  const diff = el('small');
  diff.className = 'row-diff';
  name.firstElementChild.append(diff);
  const printDifference = el('b');
  before.className = printDifference.className = 'teacher-only';
  print.append(el('span',row.title),printTrack,before,printVal,printDifference);
  $('#print-rows').append(print);
  return point => {
    const initial=record.points[i];
    before.textContent=initial+' / '+row.max;
    baseline.style.left=printTrack.lastChild.style.left=(initial / row.max * 100)+'%';
    number.textContent = point;
    diff.textContent = point===initial ? '' : signed(point-initial);
    item.classList.toggle('increased',point>initial);
    item.classList.toggle('touched',i===selectedCriterion);
    revision.textContent = '예시 ' + initial + '점 → 검토 ' + point + '점';
    print.classList.toggle('changed', point !== initial);
    print.classList.toggle('gain', point > initial);
    printDifference.textContent = point===initial ? '유지' : signed(point-initial);
    bar.value = printBar.value = point;
    printVal.textContent = point + ' / ' + row.max;
    item.classList.toggle('changed',point !== initial);
    minus.setAttribute('aria-disabled',String(!point));
    plus.setAttribute('aria-disabled',String(point === row.max));
  };
}
const rows = criteria.map(makeRow);
function refresh(message) {
  const report = readExample(scores, Number(scale.value),record.points);
  rows.forEach((update,i) => update(scores[i]));
  for (const key of ['total','scaled','scale']) put('[data-'+key+']',report[key]);
  const formula = report.total + ' ÷ 100 × ' + report.scale + ' = ' + report.value;
  const rounding = report.value !== report.scaled ? ' → ' + report.scaled + '점' : '점';
  put('#formula',formula+rounding);
  put('#print-formula','환산점수는 정수로 반올림합니다.   ' + formula+rounding);
  $('#evidence .next').firstChild.nodeValue = report.changes.length ? '검토 중인 ' + report.total + '점 보기' : report.total+'점의 채점 내역 보기';
  const student = audience === 'student';
  const state = edits.snapshot();
  $('#step-back').disabled = !state.canUndo;
  $('#step-forward').disabled = !state.canRedo;
  const initial = readExample(record.points,report.scale);
  const convertedDelta = report.scaled-initial.scaled;
  put('#scaled-change',report.changes.length ? convertedDelta ? '환산 '+signed(convertedDelta)+'점' : '환산점수 유지' : '정수 반올림');
  $('#comparison').hidden = student;
  $('#focus-wrap').hidden = !student;
  if (!student) compareReview(report,scores,$('#comparison'),follow);
  $('#review .next').firstChild.nodeValue = student ? '피드백지 보기' : '교수용 보고서 보기';
  const pick = activePractice(scores);
  if (student) renderPrintRadar($('#paper-radar'),scores,pick);
  updateDesk();
  const delta = report.delta ? signed(report.delta) + '점' : '총점 유지';
  put('#diff', report.changes.length ? report.changes.length+'개 수정 / '+delta : '최초 '+initial.total+'점');
  $('.report-page').classList.toggle('for-teacher', !student);
  put('#notes-title',student ? '보고서 수정 계획' : '교수 검토 메모');
  put('[data-title]',student ? '수강생 피드백지' : '교수용 보고서');
  put('[data-topic]',student ? '보고서의 강점' : '점수 검토 내역');
  put('[data-comment]',student ?
    record.comment :
    report.changes.length ? reviewSummary(report) :
    '다섯 항목의 예시 점수를 그대로 적용했습니다. ' + formula + rounding);
  put('[data-topic2]',student ? '보고서 보완 제안 / ' + (pick>=0?criteria[pick].title:'심화 질문') : '검토할 항목');
  put('[data-action]',student ? suggestion(record,pick) : report.total === report.max ?
    '모든 항목이 만점입니다. 수업 사례를 다른 교과까지 넓혀 보도록 안내할 수 있습니다.' :
    report.lowest.length === criteria.length ? '다섯 항목의 득점 비율이 같습니다. 같은 수준의 근거가 각 항목에 있는지 확인하세요.' :
    report.lowest.map(row => row.title).join(' / ') + '의 득점 비율이 가장 낮습니다. 해당 평가기준과 원문 근거를 다시 대조해 보세요.');
  if (message) say(message+'원점수 ' + report.total + '점. 환산점수 ' + report.scale + '점 만점 중 ' + report.scaled + '점.');
}
scale.onchange = () => edit(scores,Number(scale.value),selectedCriterion,'환산 만점 변경. ');
$('#reset-grades').onclick = () => {
  focusRow(-1,false);
  edit(record.points,30,-1,'현재 수강생의 점수와 과제 환산 만점을 초기화했습니다. ');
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
$('#print-stats').onclick = () => window.print();
function useStudent(id) {
  record=course.choose(id);
  edits=record.edits;
  scores=edits.snapshot().points;
  selectedCriterion=-1;
  scale.value=String(edits.snapshot().scale);
  $('#practice').value=record.practice;
  for(const button of all('.explain')) {
    button.setAttribute('aria-expanded','false');
    $('#'+button.getAttribute('aria-controls')).hidden=true;
  }
  updateSource();
  stats.resetSelection();
}
const ledger=setupLedger(course,show,(id,target)=>{
  useStudent(id);
  chooseDocument(target==='faculty'?'teacher':'student');
  activate(target==='review'?1:2);
  say('수강생 '+id+'의 제출물을 열었습니다.');
});
$('#open-ledger').hidden=false;
$('#open-ledger').onclick=()=>ledger(record.id);
$('#ledger').addEventListener('close',()=>{
  if(location.hash==='#course') history.replaceState(null,'','#stats');
});
const stats=setupStatistics(
  max=>edit(scores,max,selectedCriterion,'환산 만점 '+max+'점. '),
  updateDesk,say,course,id=>ledger(id,true)
);
function activePractice(points) {
  const selected = $('#practice').value;
  if (selected !== 'auto') return Number(selected);
  const rep = readExample(points,Number(scale.value));
  return rep.total === rep.max ? -1 : criteria.indexOf(rep.lowest[0]);
}
function viewName() {
  return activeStep===3 ? 'stats' : activeStep === 2 ? audience : 'review';
}
const titles={student:'수강생 피드백지',teacher:'교수용 보고서',review:'채점 기록',stats:'통계 비교'};
function updateDesk() {
  const live = activeStep !== 0 || record.id!=='A';
  if (live) film.pause();
  $('.entry-cover').classList.toggle('is-live',live);
  $('.folio-scene').hidden = !live;
  $('.desk-film').hidden = live;
  $('#open-sheet').hidden = live;
  $('#headline').hidden = live;
  $('.entry-lead').hidden = live;
  $('.work-heading').hidden = !live;
  $('.entry-sheet').setAttribute('aria-labelledby',live ? 'work-title' : 'headline');
  if (!live) return;
  const mode=viewName();
  $('#replay-scene').lastChild.nodeValue=record.id==='A'?'예시 영상':'보고서 A 영상';
  const max=Number(scale.value);
  const summary=mode==='stats' ? stats.render(readExample(scores,max).total,max) : null;
  const caption=$('.live-caption');
  caption.querySelector('strong').hidden=!!summary;
  caption.lastElementChild.hidden=!!summary;
  put('#scene-label',summary ? summary.series.title+' 분포 / 20명' : titles[mode]);
  put('.work-heading > span',summary?'제출물 20건':'수강생 '+record.id);
  put('#zoom-inline span',summary?'분포 확대':activeStep===2?'그래프 보기':'채점지 보기');
  $('#folio-zoom').setAttribute('aria-label',titles[mode]+' 크게 보기');
  renderFolio($('#live-folio'),scores,max,mode,summary?.index??selectedCriterion,activePractice(scores),false,summary?.series,record);
}
function showVersion(which) {
  const points = which==='initial' ? record.points : scores;
  const max = Number(scale.value);
  const result = readExample(points,max);
  const n = readExample(scores,max,record.points).changes.length;
  const mode = viewName();
  $('#reader-name').textContent = titles[mode];
  all('[data-version]').forEach(button => button.setAttribute('aria-pressed',String(which===button.dataset.version)));
  const summary=mode==='stats' ? stats.snapshot(result.total,max,which==='initial') : null;
  renderFolio($('#flat-folio'),points,max,mode,summary?.index??selectedCriterion,activePractice(points),true,summary?.series,record);
  const caption = which==='initial' ? '최초 점수' : n ? n+'개 항목 수정' : '최초 점수와 동일';
  const detail = summary ? '붉은 원판은 수강생 '+record.id+'의 점수입니다.' : mode==='student' ? '축마다 항목별 득점 비율을 나타냅니다.' :
    n && which!=='initial' ? '바뀐 막대의 세로선은 최초 점수입니다.' : '';
  put('#change-note',caption + '. 환산점수 ' + result.scaled + ' / ' + max + '. ' + detail);
}
function restore(state,message) {
  if (state.selected !== selectedCriterion && $('.explain[aria-expanded=true]')) focusRow(-1,false);
  course.shareScale(state.scale);
  scores = state.points;
  scale.value = String(state.scale);
  selectedCriterion = state.selected;
  refresh(message);
}
function edit(points,max,i,message) {
  restore(edits.push(points,max,i),message);
}
function focusRow(i,focus=true) {
  selectedCriterion = i;
  for (const [k,button] of all('.explain').entries()) {
    button.setAttribute('aria-expanded',String(k===i));
    $('#' + button.getAttribute('aria-controls')).hidden = k!==i;
  }
  updateDesk();
  if (i<0 || !focus) return;
  const item = all('.explain')[i];
  item.focus({preventScroll:true});
  item.parentElement.scrollIntoView({block:'nearest',behavior:'instant'});
}
function follow(i) {
  activate(1);
  focusRow(i);
}
$('.source-links').hidden = false;
all('[data-focus]').forEach(button => {button.onclick = () => follow(Number(button.dataset.focus));});
$('#follow-clip').onclick = () => {
  const i = chapters.findIndex(button=>button.getAttribute('aria-current')==='true');
  cinema.close();
  if(record.id!=='A') {useStudent('A');refresh();}
  follow(i===3 ? -1 : i);
};
$('#replay-scene').onclick = () => expand.click();
for (const button of [$('#folio-zoom'),$('#zoom-inline')]) {
  button.onclick = () => { showVersion('review'); show($('#reader')); };
}
for (const button of all('[data-version]')) button.onclick = () => showVersion(button.dataset.version);
$('#step-back').onclick = () => restore(edits.undo(),'되돌렸습니다. ');
$('#step-forward').onclick = () => restore(edits.redo(),'다시 적용했습니다. ');
for (const [i,row] of criteria.entries()) $('#practice').add(new Option(row.title,String(i)));
$('#practice').onchange = () => {
  record.practice=$('#practice').value;
  refresh();
  say($('#report [data-action]').textContent);
};

$('[role=tablist]').hidden = false;
function route(initial) {
  upgradeLink();
  const hash = location.hash;
  if($('#ledger').open && hash!=='#course') $('#ledger').close();
  const at = hash === '#stats' || hash==='#course' ? 3 : hash === '#scores' ? 1 : ['#feedback','#faculty'].includes(hash) ? 2 : 0;
  if (at === 2) chooseDocument(hash === '#faculty' ? 'teacher' : 'student');
  activate(at,!initial,false);
  if(hash==='#course' && !$('#ledger').open) ledger(record.id);
}
window.addEventListener('hashchange', () => route(false));
refresh();
route(true);
