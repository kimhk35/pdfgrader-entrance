import { criteria, original, readExample, makeHistory, totalOf } from './example.js?v=26';

// All excerpts and comments below are fictional teaching examples. The first
// answer keeps the text already available to readers without JavaScript.
const cases = [
  ['A',original,'','',
   'AI가 바로 설명해 주는 장점과 잘못된 피드백이 오개념을 키울 가능성을 함께 짚었습니다.',''],
  ['B',[18,18,21,15,13],'AI가 분모가 큰 분수가 더 크다고 답했다. ',
   '같은 크기의 종이에 1/3과 1/5을 칠하면 설명이 잘못됐음을 확인할 수 있다.',
   '같은 크기의 종이를 써서 분수의 크기를 직접 확인할 방법을 제시했습니다.',
   '두 그림을 본 뒤 교사가 어떤 질문을 던지면 학생이 처음 생각을 고칠지 적어 보세요.'],
  ['C',[15,9,16,12,10],'AI는 질문을 하면 바로 답을 준다. ',
   '답이 틀릴 때도 있어서 선생님이 봐 주시면 좋겠다.',
   '답을 바로 받는 편리함과 선생님의 확인이 필요하다는 생각을 함께 밝혔습니다.',
   '어떤 질문에서 틀린 답이 나올지 한 가지 예를 들고 직접 답을 확인해 보세요.'],
  ['D',[20,18,24,18,14],'AI는 직사각형을 그린 학생에게 정사각형도 포함된다고만 했다. ',
   '네 각이 모두 직각이라는 조건에 표시하게 하면 두 도형의 관계를 말로 설명할 수 있다.',
   '도형의 포함 관계를 정의에서 다시 찾는 활동을 구체적으로 설계했습니다.',
   '성질에 표시하기 전과 후에 기대하는 학생 답변을 한 문장씩 대비해 보세요.'],
  ['E',[16,17,17,16,12],'소수 0.4와 0.35를 비교할 때 AI는 뒤에 0을 붙여 주었다. ',
   '나는 두 소수를 수직선에 표시하게 하고 싶다.',
   '자릿수를 맞추는 절차에 수직선을 이용한 확인 활동을 덧붙였습니다.',
   '수직선에서 0.4와 0.40이 같은 위치에 놓이는 까닭을 두 방법 사이에 이어 보세요.'],
  ['F',[17,14,20,13,12],'AI가 독후감에 문장 수를 늘리라고 조언했다. ',
   '학생은 같은 생각을 반복해도 좋은 글이 된다고 여길 수 있다.',
   '분량에만 초점을 둔 조언이 학생의 글쓰기에 어떤 영향을 줄지 짚었습니다.',
   '문장 수를 묻는 조언과 근거를 묻는 조언을 각각 적용한 결과를 비교해 보세요.'],
  ['G',[19,16,23,16,12],'AI는 도형의 둘레가 같으면 넓이도 같다고 했지만 검토가 필요하다. ',
   '둘레가 12인 두 직사각형을 직접 그려 보는 까닭이다.',
   '틀린 일반화를 확인하는 방법으로 둘레가 같은 직사각형을 제시했습니다.',
   '두 직사각형의 가로와 세로를 정하고 각각의 넓이를 실제로 구해 반례를 완성해 보세요.'],
  ['H',[13,8,15,11,10],'AI를 쓰면 숙제를 빨리 할 수 있다. ',
   '그렇지만 답을 전부 믿는 것은 좋지 않다.',
   '과제를 빨리 끝내는 것과 답을 믿을 수 있는지를 구분했습니다.',
   '답을 그대로 믿었다가 풀이를 고친 상황을 떠올려 무엇이 틀렸는지 써 보세요.'],
  ['I',[16,16,21,17,11],'AI의 번역은 매끄러웠다. ',
   '인물의 말투가 바뀌어서 그 장면에서 누가 누구에게 말하는지 원문과 번역에서 찾아 다시 읽어 보게 하고 싶었다.',
   '인물의 말투를 단서로 삼아 번역과 원문을 대조할 이유를 찾았습니다.',
   '말투가 달라진 부분과 다시 읽기 활동을 두 문장으로 나눠 보세요.'],
  ['J',[18,19,23,17,14],'AI는 한 주의 기온만 보고 이번 겨울이 춥다고 평가했다. ',
   '관측 기간을 한 달과 석 달로 바꾸면 결론도 달라지는지 학생과 확인하겠다.',
   '관측 기간을 바꿔 같은 결론이 유지되는지 확인하는 질문을 만들었습니다.',
   '결론이 달라졌을 때 교사가 자료의 범위를 다시 살피도록 이끌 질문을 만들어 보세요.'],
  ['K',[17,13,18,13,12],'AI가 서술형 답안에 정답이라는 말만 남겼다. ',
   '풀이가 틀렸는데도 학생은 자기 방법이 맞다고 생각할 수 있다.',
   '계산 결과와 풀이 방법의 타당성이 다를 수 있음을 설명했습니다.',
   '우연히 정답이 나온 잘못된 풀이를 한 줄 쓰고 어디서 오류가 생겼는지 표시해 보세요.'],
  ['L',[18,19,20,18,13],'AI가 추천한 역사 자료에서 연도 두 개가 서로 달랐다. ',
   '학생에게 같은 사건을 다룬 두 사료의 작성 시기를 찾아보게 했다.',
   '연도 차이를 발견한 뒤 두 사료를 학생이 직접 비교하는 활동으로 이어 갔습니다.',
   '사건이 일어난 때와 기록한 때를 구분하면 처음의 의문이 어떻게 풀리는지 설명해 보세요.'],
  ['M',[15,11,17,12,11],'AI는 어려운 말을 쉽게 바꿔 준다. ',
   '쉬운 말이 항상 정확하지는 않으니 책도 찾아봐야 한다.',
   '쉬운 설명과 정확한 설명 사이에 차이가 있을 수 있음을 지적했습니다.',
   '교과서 용어 하나와 AI가 바꾼 말을 나란히 적고 어떤 뜻이 빠졌는지 찾아보세요.'],
  ['N',[17,17,21,14,13],'AI는 모든 모둠에 같은 실험 절차를 권했다. ',
   '모둠마다 가진 도구가 달라서 그대로 따라 하기 어려웠다.',
   '실험 도구의 차이를 통해 공통된 안내가 맞지 않는 상황을 보여 주었습니다.',
   '모둠별로 도구를 먼저 확인한 교사라면 어떤 두 가지 절차를 제안할 수 있을지 적어 보세요.'],
  ['O',[12,15,18,13,11],'AI로 문항을 열 개 만드는 데는 오래 걸리지 않았다. ',
   '교사는 비슷한 문항을 골라내 다섯 개로 줄였다.',
   '교사가 생성된 문항을 선별하는 과정을 구체적인 수로 보여 주었습니다.',
   '문항을 줄인 일이 학생의 오개념을 확인하는 데 어떻게 도움이 되는지 먼저 밝혀 보세요.'],
  ['P',[20,19,24,19,15],'AI는 3을 곱하면 수가 늘어난다고 했다. ',
   '교사는 0과 음수도 대입하게 한 뒤 학생이 처음 주장의 성립 조건을 스스로 고쳐 쓰도록 했다.',
   '반례를 찾는 활동에서 출발해 주장이 성립하는 조건을 학생이 직접 고치도록 했습니다.',
   '학생이 고쳐 쓴 명제를 제시하고 양수인 분수에서도 성립하는지 한 번 더 확인해 보세요.'],
  ['Q',[17,16,18,16,12],'AI는 그래프의 선이 가파르다는 이유로 매출이 크게 늘었다고 썼다. ',
   '세로축 눈금을 바꿔 같은 자료를 다시 그렸다.',
   '같은 자료를 눈금이 다른 그래프로 표현해 첫 해석을 확인했습니다.',
   '눈금을 바꿔도 실제 증가량은 같다는 점을 두 그래프의 해석과 연결해 보세요.'],
  ['R',[15,14,19,11,12],'AI는 학생의 일기에 맞춤법 오류를 빠짐없이 표시했다. ',
   '학생은 다음 글에서 자신이 잘 아는 짧은 단어만 썼다.',
   '교정 방식이 학생의 다음 글에서 단어 선택에 미친 영향을 관찰했습니다.',
   '교사가 한 번에 오류 두 개만 골라 조언한다면 표현과 정확성이 각각 어떻게 달라질지 예상해 보세요.'],
  ['S',[18,17,22,17,10],'AI가 제안한 풀이를 친구와 비교했다. ',
   '친구는 그림을 그렸고 AI는 식을 썼고 둘의 답이 같아서 나는 그림에 식의 각 수를 표시하고 친구에게 설명했다.',
   '그림과 식의 각 수를 대응시켜 두 풀이가 같은 이유를 설명하려 했습니다.',
   '두 풀이의 공통점을 첫 문장에 쓰고 각 수가 그림에서 무엇을 나타내는지 다음 문장에 써 보세요.'],
  ['T',[16,13,18,16,12],'AI는 토론에서 말을 많이 한 학생에게 가장 높은 점수를 줬다. ',
   '친구의 근거를 확인하는 짧은 질문도 토론에 기여할 수 있다.',
   '발언 횟수 외에 친구의 근거를 확인하는 질문의 가치를 제시했습니다.',
   '토론의 방향을 바꾼 짧은 질문 한 가지와 그 직후 달라진 발언 한 가지를 적어 보세요.']
];

export const examples=cases.map(([id,points,lead,marked,comment,next])=>{
  const report=readExample(points,30,points);
  return {id,points,lead,marked,comment,next,initialFocus:criteria.indexOf(report.lowest[0])};
});

export function createCourse() {
  const records=examples.map(example=>({
    ...example, edits:makeHistory(example.points), practice:'auto'
  }));
  let current=records[0];
  // A review covers the displayed rubric, conversion and feedback choice.
  // Undoing an edit to those exact values restores the corresponding mark.
  const checked=new Map();
  function fingerprint(record) {
    const {points,scale}=record.edits.snapshot();
    return [scale,...points,record.practice].join('/');
  }
  function reviewed(r) { return checked.get(r.id)===fingerprint(r); }
  function toggleReview(id) {
    const r=records.find(item=>item.id===id);
    if(!r) throw new RangeError('제출물을 찾을 수 없습니다.');
    if(reviewed(r)) checked.delete(id);
    else checked.set(id,fingerprint(r));
    return reviewed(r);
  }
  function choose(id) {
    const row=records.find(r=>r.id===id);
    if(!row) throw new RangeError('제출물을 찾을 수 없습니다.');
    current=row;
    return row;
  }
  function roster() {
    return records.map(r=>{
      const {points}=r.edits.snapshot();
      return {...r,initial:r.points,points,raw:totalOf(points),reviewed:reviewed(r)};
    });
  }
  function shareScale(max) {
    for(const item of records) if(item!==current) item.edits.syncScale(max);
  }
  return {choose,roster,shareScale,toggleReview,get active(){return current;}};
}

export function nextPending(rows,id) {
  const i=rows.findIndex(r=>r.id===id);
  for(let n=1;n<=rows.length;n++) {
    const row=rows[(i+n)%rows.length];
    if(!row.reviewed) return row;
  }
  return null;
}

export function suggestion(row,focus) {
  if(focus<0) return readExample(criteria.map(c=>c.max),30).next;
  if(row.next && row.initialFocus===focus) return row.next;
  return row.id==='A' ? criteria[focus].next : [
    '학습자가 이 피드백을 그대로 받아들일 때 무엇을 잘못 이해할 수 있는지 첫 문장에 밝혀 보세요.',
    '주장의 근거가 되는 실제 질문과 그에 대한 AI의 답변을 한 쌍으로 제시해 보세요.',
    'AI의 답변에서 학생의 생각이 바뀌는 과정을 원인과 결과로 연결해 보세요.',
    '교사가 검토한 경우와 그대로 전달한 경우에 학생의 이해가 어떻게 달라질지 비교해 보세요.',
    '주장을 한 문장으로 먼저 정리하고 그 이유와 사례를 다음 문단에 나누어 써 보세요.'
  ][focus];
}
