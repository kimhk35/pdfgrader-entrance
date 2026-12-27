import { criteria, readExample, signed, reviewSummary } from './example.js?v=23';

// Page coordinates follow the camera used to render the folio. The page labels
// stay as vectors at every zoom level and share the numbers used in print.
const paperMatrix = 'matrix(.986274 -.135630 .145516 .919273 276.01868 363.40784)';
const ink = '#102f31', sea = '#11584f', wine = '#912239', rule = '#bba684', muted = '#455752';
const svgNS = 'http://www.w3.org/2000/svg';
function draw(parent, tag, attrs, content) {
  const node = document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,String(value));
  if (content != null) node.textContent = content;
  parent.append(node);
  return node;
}
function label(parent,x,y,content,size,fill=ink,anchor='start',weight=650,kind='') {
  return draw(parent,'text',{x,y,fill,'font-size':size,'font-weight':weight,'text-anchor':anchor,class:kind},content);
}
function line(parent,x1,y1,x2,y2,stroke=rule,width=2) {
  return draw(parent,'line',{x1,y1,x2,y2,stroke,'stroke-width':width});
}
function band(parent,x,y,width,height,fill,rx=0) {
  return draw(parent,'rect',{x,y,width,height,fill,rx});
}
function tick(parent,x,y,color) {
  draw(parent,'path',{d:'M-19 0 Q-8 7 -5 19 Q5 -5 27 -24',transform:'translate('+x+' '+y+')',stroke:color,'stroke-width':7,'stroke-linecap':'round',fill:'none'});
}
function bars(page,points,teacher,selected) {
  const headings = teacher
    ? [[65,'평가 항목'],[379,'득점 비율'],[636,'최초'],[768,'검토'],[900,'차이']]
    : [[65,'평가 항목'],[322,'득점 비율'],[820,'점수']];
  for (const [x,title] of headings) label(page,x,333,title,30,muted,x>600?'end':'start');
  for (const [i,row] of criteria.entries()) {
    const y = 403+i*108;
    const delta = points[i]-row.initial;
    const active = i===selected;
    const color = delta < 0 ? wine : sea;
    if (active) band(page,49,y-50,882,100,'#f5db94',6);
    label(page,65,y+13,row.title,38,ink,'start',active?800:650);
    const x = teacher?320:322;
    const width = teacher?199:300;
    band(page,x,y-12,width,24,'#d5ccbb',3);
    const end = width*points[i]/row.max;
    band(page,x,y-12,end,24,color,3);
    if (delta) {
      const start = x+width*row.initial/row.max;
      line(page,start,y-21,start,y+21,'#faf4e6',10);
      line(page,start,y-21,start,y+21,ink,5);
    }
    if (teacher) {
      label(page,636,y+14,row.initial,42,muted,'end',550,'numeral');
      label(page,768,y+14,points[i],46,ink,'end',700,'numeral');
      label(page,900,y+14,delta?signed(delta):'—',39,delta?color:muted,'end',700,'numeral');
    } else {
      label(page,822,y+14,points[i]+' / '+row.max,45,color,'end',700,'numeral');
      if (delta) label(page,920,y+13,signed(delta),34,color,'end');
      else tick(page,888,y-2,wine);
    }
    line(page,65,y+54,915,y+54,rule,1.6);
  }
}
function radar(page,points,focus) {
  const panel = draw(page,'g',{'class':'radar-plot'});
  const at = (i,ratio=1) => {
    const theta = i*Math.PI*2/criteria.length;
    return [490+211*Math.sin(theta)*ratio,579-211*Math.cos(theta)*ratio];
  };
  const values = criteria.map((row,i)=>points[i]/row.max);
  function polygon(level,fill,stroke,width,opacity=1) {
    return draw(panel,'polygon',{
      points:criteria.map((_,i)=>at(i,level(i)).join(',')).join(' '),
      fill,stroke,'stroke-width':width,'fill-opacity':opacity,'stroke-linejoin':'round'
    });
  }
  for (let i=4;i>0;i--) polygon(()=>i/4,'none',rule,2);
  for (let i=0;i<criteria.length;i++) line(panel,490,579,...at(i));
  polygon(i=>values[i],sea,sea,6,.24);
  const positions = [[490,295],[813,463],[729,806],[251,806],[167,463]];
  for (const [i,row] of criteria.entries()) {
    const [x,y] = positions[i];
    const [cx,cy] = at(i,values[i]);
    const current = i===focus;
    if (current) band(panel,x-108,y-42,216,57,'#f7db89',5);
    draw(panel,'circle',{cx,cy,r:current?15:11,fill:current?wine:sea,stroke:'#fff7e8','stroke-width':4});
    label(panel,x,y,row.title,35,current?wine:ink,'middle');
    label(panel,x,y+48,points[i]+' / '+row.max,40,sea,'middle',700,'numeral');
  }
}
function pageArt(page,points,scale,view,selected,focus) {
  const student = view==='student';
  const teacher = view==='teacher';
  const info = readExample(points,scale);
  band(page,30,30,920,1144,'#fbf6e8',2).setAttribute('fill-opacity','.10');
  draw(page,'path',{d:'M600 32H32V1172H948V32H828 M600 44H44V1160H936V44H828',fill:'none',stroke:rule,'stroke-width':2});
  label(page,65,126,'McKAY',69,wine,'start',700,'numeral');
  label(page,367,123,student?'학생 피드백지':teacher?'교수용 보고서':'채점 기록',34,muted);
  line(page,65,159,915,159,ink,4);
  label(page,65,235,'AI와 교육',53,ink,'start',800,'serif');
  label(page,914,226,student?'항목별 득점 비율':teacher?'검토 전후 비교':'학생 A',33,muted,'end');
  if (student) radar(page,points,focus);
  else bars(page,points,teacher,selected);
  line(page,65,897,915,897,ink,4);
  label(page,68,990,'원점수',42,ink);
  label(page,68,1090,'환산점수',42,ink);
  label(page,290,992,info.total+' / 100',54,ink,'start',650,'numeral');
  label(page,290,1092,info.scaled+' / '+info.scale,54,sea,'start',650,'numeral');
  const seal = draw(page,'g',{transform:'translate(767 1024) rotate(-9)'});
  draw(seal,'path',{d:'M8 -84 C93 -87 152 -50 144 7 S62 87 -19 84 C-114 80 -151 38 -141 -12 C-132 -56 -58 -94 13 -78 Q44 -75 64 -62',fill:'none',stroke:wine,'stroke-width':6,'stroke-linecap':'round'});
  label(seal,0,43,info.total,info.total===100?122:149,wine,'middle',600,'numeral').setAttribute('font-style','italic');
}
export function renderFolio(svg,points,scale,view,selected,focus,flat=false) {
  const page = document.createElementNS(svgNS,'g');
  if (!flat) page.setAttribute('transform',paperMatrix);
  pageArt(page,points,scale,view,selected,focus);
  if (flat) {
    // The binder clip only covers the top rules in the desk view.
    line(page,600,32,828,32);
    line(page,600,44,828,44);
  }
  svg.replaceChildren(page);
  const info = readExample(points,scale);
  const summary = criteria.map((c,i)=> {
    const guide = view==='student' && focus===i ? '연습 항목 ' : '';
    return guide+c.title+' '+c.max+'점 중 '+points[i]+'점';
  }).join('. ');
  svg.setAttribute('aria-label','원점수 '+info.total+'점. 환산점수 '+scale+'점 중 '+info.scaled+'점. '+summary);
}
export function renderPrintRadar(svg, points, focus) {
  svg.replaceChildren();
  radar(svg,points,focus);
}
export function compareReview(report, scores, host, follow) {
  const summary = document.createElement('p');
  summary.textContent = reviewSummary(report);
  const list = document.createElement('ul');
  for (const [i,item] of criteria.entries()) {
    const row=document.createElement('li');
    const button=document.createElement('button');
    button.type='button';
    button.onclick=()=>follow(i);
    button.setAttribute('aria-label',item.title+' 평가기준 검토. 최초 '+item.initial+'점. 검토 '+scores[i]+'점.');
    const delta=scores[i]-item.initial;
    const title=document.createElement('span');
    title.textContent=item.title;
    const values=document.createElement('span');
    values.textContent=item.initial+' → '+scores[i]+'점';
    const change=document.createElement('b');
    change.textContent=delta ? signed(delta) : '유지';
    row.className=delta>0?'gain':delta<0?'loss':'unchanged';
    button.append(title,values,change);
    row.append(button);
    list.append(row);
  }
  host.replaceChildren(summary,list);
}
