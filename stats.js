import { convertTotal, scales } from './example.js?v=26';
import { cohort, formatNumber } from './cohort.js?v=26';
import { renderStacks } from './folio.js?v=26';

const $ = s=>document.querySelector(s);
const make = (tag,content) => {
  const node=document.createElement(tag);
  if (content!=null) node.textContent=content;
  return node;
};

function preparePrint(data) {
  const {raw,scaled,pairs,note}=data;
  const summary=$('#stat-summary');
  summary.replaceChildren();
  for (const series of [raw,scaled]) {
    const tr=make('tr');
    const label=make('th',series.title);
    label.scope='row';
    tr.append(label);
    for (const key of ['max','current','mean','median','min','maxValue']) {
      tr.append(make('td',formatNumber(series[key])));
    }
    summary.append(tr);
    renderStacks($('#plot-'+series.key),series);
  }
  const {value}=convertTotal(raw.current,scaled.max);
  const equation=raw.current+' ÷ 100 × '+scaled.max+' = '+value+
    (value===scaled.current ? '' : ' → '+scaled.current)+'점';
  $('#stat-equation').textContent=equation+'. '+(data.low===data.high?'':note+'. ')+
    (scaled.same===1?'같은 환산점수를 받은 다른 수강생은 없습니다.':'같은 환산점수를 받은 수강생은 검토 중인 수강생을 포함해 '+scaled.same+'명입니다.');
  const list=$('#stat-pairs');
  list.replaceChildren();
  for(let i=0;i<pairs.length;i+=10){
    const table=make('table');
    const chunk=pairs.slice(i,i+10);
    table.setAttribute('aria-label','가상 제출물 '+(i+1)+'번부터 '+(i+chunk.length)+'번');
    for(const key of ['id','raw','scaled']){
      const row=make('tr');
      const th=make('th',key==='id'?'수강생':key==='raw'?'원점수':'환산점수');
      th.scope='row';
      row.append(th);
      for(const pair of chunk){
        const cell=make('td',pair[key]);
        if(pair.focus) cell.className='is-a';
        row.append(cell);
      }
      table.append(row);
    }
    list.append(table);
  }
}

export function setupStatistics(changeScale,repaint,announce,book,preview) {
  let basis='scaled';
  let selected=-1;
  let data,signature;
  let bandButtons=[];
  const modes=Array.from(document.querySelectorAll('[data-basis]'));
  const scale=$('#stat-scale');
  const active=()=>data[basis];
  const chosen=()=>selected<0 ? active().currentBand : selected;
  const resetSelection=()=>{selected=-1;};
  for (const max of scales) scale.add(new Option(max+'점 만점',String(max)));
  scale.onchange=()=>{
    basis='scaled';
    resetSelection();
    changeScale(Number(scale.value));
  };
  for(const button of modes) button.onclick=()=>{
    if (button.dataset.basis===basis) return;
    basis=button.dataset.basis;
    resetSelection();
    repaint();
    const s=active();
    announce(s.title+' '+s.max+'점 만점. 평균 '+formatNumber(s.mean)+'점. 중앙값 '+s.median+'점.');
  };
  function selectBand(i) {
    selected=i;
    repaint();
  }
  $('#locate-a').onclick=()=>{
    selectBand(-1);
    bandButtons[chosen()].button.focus({preventScroll:true});
  };
  bandButtons=Array.from({length:5},(_,i)=>{
    const button=make('button');
    button.type='button';
    const range=make('b');
    const meter=make('progress');
    meter.setAttribute('aria-hidden','true');
    meter.max=100;
    const count=make('span');
    const ratio=make('span');
    button.append(range,meter,count,ratio);
    button.onclick=()=>selectBand(i);
    $('#bins').append(button);
    return {button,range,meter,count,ratio};
  });
  function render(total,max) {
    const roster=book.roster();
    const id=book.active.id;
    const key=id+'-'+max+'-'+roster.map(r=>r.raw).join('/');
    if(signature!==key) {
      signature=key;
      data=cohort(total,max,roster,id);
      resetSelection();
      preparePrint(data);
    }
    const series=active();
    scale.value=String(max);
    modes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.basis===basis)));
    $('#stat-current').textContent=series.current+' / '+series.max;
    $('#stat-mean').textContent=formatNumber(series.mean);
    $('#stat-median').textContent=formatNumber(series.median);
    $('#interval').textContent=data.note;
    $('#stat-ties').textContent='동일 점수 '+data.scaled.same+'명';
    $('#bin-heading').textContent=series.title+' 분포';
    for (const [i,band] of series.bands.entries()) {
      const {button,range,meter,count,ratio}=bandButtons[i];
      button.setAttribute('aria-pressed',String(i===chosen()));
      button.classList.toggle('has-a',band.hasStudent);
      button.setAttribute('aria-label',band.label+'점 '+band.count+'명 '+band.percent+'%'+(band.hasStudent?' 수강생 '+id+' 포함':''));
      range.textContent=band.label+'점';
      range.dataset.id=id;
      meter.value=band.percent;
      count.textContent=band.count+'명';
      ratio.textContent=band.percent+'%';
    }
    const bin=series.bands[chosen()];
    const title=series.title+' '+bin.label+'점 / '+bin.count+'명';
    const marks=make('table');
    marks.setAttribute('aria-label',title+'의 원점수와 환산점수');
    marks.style.minWidth=(bin.count*32+58)+'px';
    for(const key of ['raw','scaled']) {
      const row=make('tr');
      const heading=make('th',data[key].title);
      heading.scope='row';
      if (key===basis) row.className='chosen';
      row.append(heading);
      for(const pair of bin.rows) {
        const mark=make('td');
        const action=make('button',pair[key]);
        action.type='button';
        action.dataset.id=pair.id;
        action.setAttribute('aria-haspopup','dialog');
        action.setAttribute('aria-label','수강생 '+pair.id+' '+data[key].title+' '+pair[key]+'점. 제출물과 피드백 보기');
        action.onclick=()=>preview(pair.id);
        mark.append(action);
        if(pair.focus) mark.className='is-a';
        row.append(mark);
      }
      marks.append(row);
    }
    $('#band-label').textContent=title;
    $('#locate-a').hidden=bin.hasStudent;
    $('#a-key').hidden=!bin.hasStudent;
    $('#marks').replaceChildren(bin.count?marks:make('em','이 구간에 해당하는 제출물이 없습니다.'));
    const area=$('#marks');
    const target=area.querySelector('.is-a');
    area.scrollLeft=target?target.offsetLeft-(area.clientWidth-target.clientWidth)/2:0;
    return {series, index:chosen()};
  }
  function snapshot(total,max,first) {
    const series=cohort(total,max,book.roster(),book.active.id)[basis];
    return {series,index:first?series.currentBand:chosen()};
  }
  return {render,snapshot,resetSelection};
}
