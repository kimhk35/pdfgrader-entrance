const film = document.querySelector('video');
const control = document.querySelector('.film-switch');
const ring = document.querySelector('#progress');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function play() {
  if (!film.hasAttribute('src')) film.src = './mckay-desk-v1.mp4';
  if (film.ended) film.currentTime = 0;
  film.muted = true;
  film.play().catch(update);
}
function update() {
  if (film.error) {
    film.hidden = true;
    control.hidden = true;
    return;
  }
  control.classList.toggle('playing', !film.paused);
  control.setAttribute('aria-label', '채점 영상 ' + (film.ended ? '다시 재생' : film.paused ? '재생' : '일시 정지'));
  if (film.duration) ring.setAttribute('stroke-dashoffset', String(100 - 100 * film.currentTime / film.duration));
}
control.hidden = false;
control.onclick = () => film.paused ? play() : film.pause();
for (const event of ['play','ended','pause','timeupdate','error']) film.addEventListener(event, update);
document.addEventListener('visibilitychange', () => { if (document.hidden) film.pause(); });
motion.addEventListener('change', () => { if (motion.matches) film.pause(); });
const conn = navigator.connection;
if (!document.hidden && !motion.matches && !conn?.saveData && !['2g','slow-2g'].includes(conn?.effectiveType)) play();

const expand = document.querySelector('.staff');
const frame = document.querySelector('.desk-film');
if (document.fullscreenEnabled && frame.requestFullscreen) {
  expand.hidden = false;
  expand.onclick = async () => {
    try { await frame.requestFullscreen(); }
    catch { frame.scrollIntoView({block:'center'}); }
    play();
  };
} else {
  expand.hidden = false;
  expand.textContent = '채점 예시 다시 보기';
  expand.onclick = () => {
    frame.scrollIntoView({block:'center'});
    film.currentTime=0;
    play();
  };
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) expand.focus({preventScroll:true});
});
