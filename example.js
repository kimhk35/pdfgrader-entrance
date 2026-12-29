// A fictional exercise. Nothing from the professor's records enters this module.
// The last two items complete the 32/35 not itemised in the film.
export const criteria = [
  { title: '문제 이해', question: 'AI 피드백을 검토해야 하는 이유를 학습자의 입장에서 설명했나요?', initial: 18, max: 20, next: '첫 문단에 교사의 검토가 왜 필요한지 질문을 한 문장으로 적어 보세요.' },
  { title: '근거 활용', question: '오개념이 생길 수 있다는 주장을 구체적인 수업 사례나 자료로 뒷받침했나요?', initial: 16, max: 20, next: 'AI가 제시한 설명 한 가지를 골라 보세요. 오개념이 생길 수 있는 부분과 교사가 고친 문장을 나란히 보여 주세요.' },
  { title: '논리적 전개', question: 'AI의 설명이 학생의 이해에 어떤 영향을 주는지 원인과 결과를 연결했나요?', initial: 21, max: 25, next: '잘못된 설명이 학습자의 오개념으로 이어지는 과정을 한 단계씩 연결해 보세요.' },
  { title: '분석의 깊이', question: 'AI의 장점과 한계를 함께 살피고 교사의 역할을 검토했나요?', initial: 18, max: 20, next: '같은 피드백을 교사가 검토한 경우와 검토하지 않은 경우에 학생의 이해가 어떻게 달라질지 비교해 보세요.' },
  { title: '표현 및 구성', question: '핵심 문장이 분명하고 문단마다 한 가지 주제가 드러나나요?', initial: 14, max: 15, next: '첫 문장을 둘로 나누고 장점과 주의점을 각각 한 문장으로 써 보세요.' }
];

export const scales = [10, 15, 20, 25, 30, 40, 50, 100];
export const original = criteria.map(row => row.initial);
export const totalOf = list => list.reduce((sum, point) => sum + point, 0);
const max = totalOf(criteria.map(row => row.max));
export function convertTotal(total, scale) {
  if (!scales.includes(scale) || !Number.isInteger(total) || total<0 || total>max)
    throw new RangeError('예시 점수 범위를 확인하세요.');
  const value = Number((total * scale / max).toFixed(6));
  return { value, scaled:Math.round(value) };
}
export function readExample(points, scale, baseline=original) {
  if (!scales.includes(scale) || points.length !== criteria.length ||
      criteria.some(({max}, i) => !Number.isInteger(points[i]) || points[i] < 0 || points[i] > max)) {
    throw new RangeError('예시 점수 범위를 확인하세요.');
  }
  const total = totalOf(points);
  const {value,scaled} = convertTotal(total, scale);
  // Compare the fraction earned rather than raw points on different scales.
  const focus = points.reduce((least, point, i) =>
    point * criteria[least].max < points[least] * criteria[i].max ? i : least, 0);
  const lowest = criteria.filter((row, i) => points[i] * criteria[focus].max === points[focus] * row.max);
  const target = total === max ? '심화 질문' : criteria[focus].title;
  const next = total === max
    ? '수학과 글쓰기에서 AI 피드백을 검토할 때 같은 기준을 적용할 수 있을까요? 두 과목의 사례를 비교해 보세요.'
    : criteria[focus].next;
  const delta = total - totalOf(baseline);
  const changes = criteria.flatMap((row,i) => baseline[i] === points[i] ? [] :
    [row.title + ' ' + baseline[i] + ' → ' + points[i] + '점']);
  return { total, max, value, scaled, scale, delta, changes, target, next, lowest, baseline };
}

export function signed(n) {
  return n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
}

export function reviewSummary(report) {
  const n = report.changes.length;
  if (!n) return '최초 점수와 같습니다. 항목별 배점과 검토 점수를 비교하세요.';
  const first = readExample(report.baseline,report.scale);
  const compare = (before,after) => before === after ? after+'점 유지' : before+' → '+after+'점';
  return n+'개 항목 수정. 원점수 '+compare(first.total,report.total)+'. 환산점수 '+compare(first.scaled,report.scaled)+'.';
}

// Only the values of this fictional exercise are kept. A new edit discards redo.
export function makeHistory(initial=original) {
  const entries = [{ points:initial.slice(), scale:30, selected:-1 }];
  let position = 0;
  const snapshot = () => {
    const state = entries[position];
    return { ...state, points:state.points.slice(), canUndo:position>0, canRedo:position<entries.length-1 };
  };
  const push = (points,scale,selected) => {
    readExample(points,scale);
    const last = entries[position];
    if (last.scale===scale && points.every((n,i)=>n===last.points[i])) return snapshot();
    entries.splice(position+1);
    entries.push({ points:points.slice(),scale,selected });
    if (entries.length>301) entries.shift();
    position=entries.length-1;
    return snapshot();
  };
  return {
    snapshot,
    push,
    // A scale edit belongs to the answer on which it was made. All other
    // histories follow that scale without losing their own score edits.
    syncScale(scale) {
      if(!scales.includes(scale)) throw new RangeError('환산 만점을 확인하세요.');
      if(entries[position].scale===scale) return;
      for(const state of entries) state.scale=scale;
      for(let i=entries.length-1;i>0;i--) {
        if(entries[i].points.every((p,k)=>p===entries[i-1].points[k])) {
          entries.splice(i,1);
          if(i<=position) position--;
        }
      }
    },
    undo() { position=Math.max(0,position-1); return snapshot(); },
    redo() { position=Math.min(entries.length-1,position+1); return snapshot(); }
  };
}
