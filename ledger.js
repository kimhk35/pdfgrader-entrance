import { criteria, readExample, signed, totalOf } from './example.js?v=26';
import { suggestion, nextPending } from './answers.js?v=26';
import { renderPrintRadar } from './folio.js?v=26';

const $=s=>document.querySelector(s);
function make(tag,text) {
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  return node;
}
function tone(value,max) {
  const percentage=value*100/max;
  return 'shade-'+[60,70,80,90].filter(n=>percentage>=n).length;
}
const shortTitles=['이해','근거','전개','분석','표현'];
function heading(tag,text,limit) {
  const cell=make(tag,text);
  if(limit) cell.append(make('small','/'+limit));
  if(tag==='th') cell.scope='col';
  return cell;
}
function tableHeaders(tag,max,abbreviate) {
  return [
    heading(tag,abbreviate?'ID':'수강생'),
    ...criteria.map((row,i)=>heading(tag,abbreviate?shortTitles[i]:row.title,row.max)),
    heading(tag,abbreviate?'총점':'원점수',100),
    heading(tag,'환산',max),heading(tag,'검토')
  ];
}
function renderPrint(rows,max) {
  const avg=key=>totalOf(rows.map(r=>r[key]))/rows.length;
  $('#grade-overview').textContent='AI와 교육 / 분석 보고서 / 원점수 평균 '+avg('total')+'점 / 환산점수 평균 '+avg('scaled')+' / '+max+'점 / 검토 완료 '+rows.filter(r=>r.reviewed).length+'건';
  const table=$('#grade-table');
  table.replaceChildren();
  const head=table.createTHead().insertRow();
  head.append(...tableHeaders('th',max,false),heading('th','보완 항목'));
  const body=table.createTBody();
  for(const record of rows){
    const row=body.insertRow();
    const th=make('th',record.id);
    th.scope='row';
    row.append(th);
    record.points.forEach((point,i)=>{
      const td=make('td',point);
      td.className=tone(point,criteria[i].max);
      row.append(td);
    });
    row.append(make('td',record.total),make('td',record.scaled),make('td',record.reviewed?'완료':'대기'),make('td',record.focus<0?'심화 질문':criteria[record.focus].title));
  }
}

export function setupLedger(book,show,openAnswer) {
  const modal=$('#ledger');
  const match=$('#match-scale');
  const order=$('#grade-order');
  let items=[],visible=[],student,means=[],filter=false;
  function switchPage(preview) {
    modal.classList.toggle('reading-answer',preview);
    $('#view-list').setAttribute('aria-pressed',String(!preview));
    $('#view-item').setAttribute('aria-pressed',String(preview));
    if(!preview) scrollToStudent();
  }
  function scrollToStudent() {
    const button=$('#grade-rows [aria-pressed=true]');
    if(button) button.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  const compare=$('#compare-to');
  const comparison=$('#criterion-comparison');
  let lastId;
  function drawComparison() {
    const r=student;
    const other=items.find(s=>s.id===compare.value);
    const label=other?'수강생 '+other.id:'과제 평균';
    const otherScores=other?other.points:means;
    const plot=$('#sample-plot');
    renderPrintRadar(plot,r.points,r.focus,otherScores);
    plot.setAttribute('aria-label',criteria.map((c,i)=>
      c.title+' 수강생 '+r.id+' '+r.points[i]+'점. '+label+' '+otherScores[i]+'점.'
    ).join(' '));
    const table=$('#criterion-table');
    table.replaceChildren();
    const head=table.createTHead().insertRow();
    for(const name of ['평가 항목','수강생 '+r.id,label,'차이']) head.append(heading('th',name));
    const body=table.createTBody();
    function add(title,point,reference) {
      const row=body.insertRow();
      const th=make('th',title);
      th.scope='row';
      const delta=Number((point-reference).toFixed(2));
      const diff=make('td',signed(delta));
      diff.className=delta>0?'higher':delta<0?'lower':'equal';
      row.append(th,make('td',point),make('td',reference),diff);
      return delta;
    }
    let largest=0, gap='';
    criteria.forEach((c,i)=>{
      const delta=add(c.title,r.points[i],otherScores[i]);
      const ratio=Math.abs(delta)/c.max;
      if(ratio>largest) {
        largest=ratio;
        gap=c.title+' '+signed(delta)+'점';
      }
    });
    for(const [key,title] of [['total','원점수'],['scaled','환산점수']]) {
      add(title,r[key],other?other[key]:totalOf(items.map(s=>s[key]))/items.length);
    }
    $('#criterion-gap').textContent=gap||'모든 항목 동일';
    table.setAttribute('aria-label','수강생 '+r.id+'의 점수에서 '+label+' 점수를 뺀 차이');
  }
  function updateComparison() {
    const prior=compare.value===student.id?lastId:compare.value;
    lastId=student.id;
    compare.replaceChildren(new Option('과제 평균',''));
    for(const same of [true,false]){
      const group=make('optgroup');
      group.label=same?'같은 환산점수':'다른 환산점수';
      for(const peer of visible) {
        if(peer!==student && (peer.scaled===student.scaled)===same)
          group.append(new Option('수강생 '+peer.id+' / 환산 '+peer.scaled+'점',peer.id));
      }
      if(group.childElementCount)compare.append(group);
    }
    if(prior && visible.some(s=>s.id===prior && s!==student)) compare.value=prior;
    drawComparison();
  }
  compare.onchange=drawComparison;
  comparison.ontoggle=()=>{
    if(!comparison.open||!modal.open)return;
    const view=$('.preview-scroll');
    const panel=comparison.getBoundingClientRect();
    const frame=view.getBoundingClientRect();
    const top=frame.top+parseFloat(getComputedStyle(view).scrollPaddingTop);
    const overflow=panel.bottom-frame.bottom+10;
    if(overflow>0 && panel.top>top) view.scrollTop+=Math.min(overflow,panel.top-top);
  };
  const toggle=$('#review-toggle');
  const jump=$('#next-pending');
  function progress(){
    const done=items.filter(r=>r.reviewed).length;
    $('#reviewed-count').textContent='교수 검토 '+done+' / '+items.length;
    $('#adjustment-count').textContent='점수 조정 '+items.filter(r=>r.changes.length).length+'건';
    const meter=$('#review-meter');
    meter.replaceChildren(...items.map(()=>make('i')));
    [...meter.children].forEach((cell,i)=>cell.classList.toggle('filled',i<done));
    jump.disabled=done===items.length;
    jump.firstChild.nodeValue=jump.disabled?'검토 마침':'다음 미검토';
    toggle.setAttribute('aria-pressed',String(student.reviewed));
    toggle.setAttribute('aria-label','수강생 '+student.id+(student.reviewed?' 검토 완료 취소':' 검토 완료'));
    toggle.querySelector('span').textContent=student.reviewed?'완료 취소':'검토 완료';
  }
  toggle.onclick=()=>{
    const top=$('.preview-scroll').scrollTop;
    student.reviewed=book.toggleReview(student.id);
    renderPrint(items,student.scale);
    displayRows();
    $('.preview-scroll').scrollTop=top;
  };
  jump.onclick=()=>{
    const row=nextPending(ordered(),student.id);
    if(!row) return;
    // The progress counter covers the whole assignment, including other scores.
    if(filter && row.scaled!==student.scaled) filter=false;
    student=row;
    displayRows();
    switchPage(true);
    if(matchMedia('(max-width:846px)').matches) $('#view-item').focus({preventScroll:true});
  };
  function preview() {
    const r=student;
    progress();
    const count=items.filter(x=>x.scaled===r.scaled).length;
    match.textContent=filter?'전체 20명 보기':'환산 '+r.scaled+'점 모아보기 ('+count+'명)';
    match.setAttribute('aria-pressed',String(filter));
    match.disabled=count<2&&!filter;
    if (match.disabled) match.textContent='환산 '+r.scaled+'점은 1명';
    for (const button of document.querySelectorAll('#grade-rows button')) {
      button.setAttribute('aria-pressed',String(button.dataset.answer===r.id));
    }
    $('#answer-name').textContent='수강생 '+r.id;
    $('#sample-total').textContent=r.total;
    $('#sample-scaled').textContent=r.scaled;
    $('#sample-max').textContent=r.scale;
    $('#sample-key').textContent='수강생 '+r.id;
    updateComparison();
    $('#sample-evidence').replaceChildren(r.lead,make('mark',r.marked));
    $('#sample-target').textContent='보완 제안 / '+(r.focus<0?'심화 질문':criteria[r.focus].title);
    $('#sample-tip').textContent=suggestion(r,r.focus);
    $('#answer-prev').disabled=$('#answer-next').disabled=visible.length<2;
    $('.preview-scroll').scrollTop=0;
  }
  function ordered(){
    const by={
      name:(a,b)=>a.id.localeCompare(b.id),
      high:(a,b)=>b.total-a.total,
      low:(a,b)=>a.total-b.total,
      changed:(a,b)=>b.changes.length-a.changes.length,
      pending:(a,b)=>Number(a.reviewed)-Number(b.reviewed)
    };
    return items.slice().sort(by[order.value]);
  }
  function displayRows(){
    const list=$('#grade-rows');
    list.replaceChildren();
    visible=ordered().filter(r=>!filter||r.scaled===student.scaled);
    for(const r of visible){
      const btn=make('button');
      btn.className='grade-row';
      btn.dataset.answer=r.id;
      const revised=r.changes.length>0;
      const id=make('b',r.id);
      if(revised) {
        id.className='revised';
        id.title=r.changes.length+'개 항목 수정';
      }
      btn.append(id);
      const details=[];
      r.points.forEach((p,i)=>{
        const n=make('span',p);
        n.className=tone(p,criteria[i].max);
        n.title=criteria[i].title+' '+p+' / '+criteria[i].max;
        details.push(n.title);
        btn.append(n);
      });
      btn.append(make('strong',r.total),make('strong',r.scaled));
      const state=make('i',r.reviewed?'✓':'');
      state.className='review-state'+(r.reviewed?' checked':'');
      state.title=r.reviewed?'검토 완료':'검토 전';
      btn.append(state);
      btn.setAttribute('aria-label','수강생 '+r.id+'. 원점수 '+r.total+'점. 환산 '+r.scaled+'점. '+details.join('. ')+'. '+state.title+(revised?'. 점수 조정':''));
      btn.onclick=()=>{
        student=r;
        preview();
        switchPage(true);
        if(matchMedia('(max-width:846px)').matches) $('#view-item').focus({preventScroll:true});
      };
      list.append(btn);
    }
    preview();
    scrollToStudent();
  }
  function move(by) {
    student=visible[(visible.indexOf(student)+by+visible.length)%visible.length];
    preview();
    scrollToStudent();
  }
  $('#answer-prev').onclick=()=>move(-1);
  $('#answer-next').onclick=()=>move(1);
  $('#view-list').onclick=()=>switchPage(false);
  $('#view-item').onclick=()=>switchPage(true);
  order.onchange=displayRows;
  match.onclick=()=>{filter=!filter;displayRows();};
  $('#print-ledger').onclick=()=>window.print();
  for(const button of modal.querySelectorAll('[data-open]')){
    button.onclick=()=>{
      modal.close();
      openAnswer(student.id,button.dataset.open);
    };
  }
  return function open(id,detail=false){
    const max=book.active.edits.snapshot().scale;
    items=book.roster().map(r=>{
      const report=readExample(r.points,max,r.initial);
      const focus=r.practice==='auto'?report.total===report.max?-1:criteria.indexOf(report.lowest[0]):Number(r.practice);
      return {...report,...r,focus};
    });
    means=criteria.map((_,i)=>totalOf(items.map(r=>r.points[i]))/items.length);
    student=items.find(r=>r.id===id)??items[0];
    filter=false;
    compare.replaceChildren();
    lastId=null;
    comparison.open=false;
    $('#grade-cols').replaceChildren(...tableHeaders('span',max,true));
    renderPrint(items,max);
    show(modal);
    displayRows();
    switchPage(detail);
  };
}
