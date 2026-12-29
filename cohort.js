import { convertTotal } from './example.js?v=24';

// Teaching example only. The editable example is counted exactly once.
const otherTotals = [57,62,66,69,71,73,75,76,78,79,81,82,84,85,86,88,91,94,97];
export const formatNumber = value => Number(value.toFixed(2)).toString();
export function formatInterval(low,high) {
  return low === high ? String(low) : low + '–' + high;
}

function series(pairs, key, max) {
  const values = pairs.map(pair=>pair[key]);
  const current = values[pairs.findIndex(pair=>pair.focus)];
  const n = values.length;
  const mean = values.reduce((a,b)=>a+b,0)/n;
  const median = (values[Math.floor((n-1)/2)] + values[Math.floor(n/2)])/2;
  // Each threshold is inclusive of the first integer that reaches it.
  const bounds = [0,60,70,80,90].map(p=>Math.ceil(p*max/100)).concat(max+1);
  const bands = bounds.slice(0,-1).map((low,i)=>{
    const high = bounds[i+1]-1;
    const rows = pairs.filter(p=>p[key]>=low && p[key]<=high);
    return {
      low, high, label:formatInterval(low,high), rows,
      count:rows.length, percent:rows.length*100/n, hasStudent:rows.some(p=>p.focus)
    };
  });
  return {
    key, max, title:key==='raw'?'원점수':'환산점수',
    current, mean, median, min:values[0], maxValue:values[n-1],
    same:values.filter(v=>v===current).length, size:n,
    bands, currentBand:bands.findIndex(b=>b.hasStudent)
  };
}

export function cohort(total,scale) {
  const pairs = [...otherTotals,total].map((raw,i)=>({
    raw, scaled:convertTotal(raw,scale).scaled, focus:i===otherTotals.length
  })).sort((a,b)=>a.raw-b.raw);
  const raw = series(pairs,'raw',100);
  const scaled = series(pairs,'scaled',scale);
  // The exact range is found with the same rounding as the actual score.
  let low = total, high = total;
  while (low>0 && convertTotal(low-1,scale).scaled===scaled.current) low--;
  while (high<100 && convertTotal(high+1,scale).scaled===scaled.current) high++;
  const note = '원점수 '+formatInterval(low,high)+'점 → 환산 '+scaled.current+'점';
  return {raw,scaled,pairs,low,high,note};
}
