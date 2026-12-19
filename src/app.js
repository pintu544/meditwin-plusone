import { CANDIDATES, generateSynthetic, crossValidate, ridgeFit, ridgePredict, assertExactlyOne, buildVariableCard } from './model.js';

const CHECKS = [
  'No future information enters the feature at prediction time.',
  'The value is not derived from fire labels, outcomes, or post-event records.',
  'The source cannot reveal hidden labels or recover the target.',
  'Coordinates, timestamps, identifiers, and other metadata are not the predictor.',
  'Availability and publication lag are documented for each prediction date.',
  'The source license permits reuse and required attribution is recorded.',
  'The feature is one scalar, not a concealed vector or ensemble.'
];
const data = generateSynthetic({ seed:12345, n:1800 });
let selectedId = 'vpd';
const baselineScore = crossValidate(data.rows);
const candidateScores = Object.fromEntries(CANDIDATES.map(item => [item.id, crossValidate(data.rows,item.id)]));
const $ = selector => document.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const format = value => value.toFixed(3);
const candidate = () => CANDIDATES.find(item => item.id === selectedId);

$('#candidate-list').innerHTML = CANDIDATES.map(item => `<label class="candidate-option"><input type="radio" name="candidate" value="${item.id}" ${item.id===selectedId?'checked':''}><span><strong>${esc(item.name)}</strong><small>${esc(item.units)}</small><span class="mode-tag">${esc(item.mode.replace('_',' '))}</span></span></label>`).join('');
$('#checklist').innerHTML = CHECKS.map((label,i) => `<label class="check-item"><input type="checkbox" name="leakage-${i}"><span>${esc(label)}</span></label>`).join('');

function fillProvenance(item) {
  const fields = {
    'source-name':item.sourceTemplate,
    'source-version':'Record source release / vintage before use',
    'source-resolution':'Record native grid and aggregation window',
    'source-license':'Verify source terms and attribution',
    'source-date':'',
    'source-alignment':'Align strictly to prediction issue time and grid',
    'source-missing':'Document a train-only fit rule; never backfill from future values'
  };
  for(const [id,value] of Object.entries(fields)) $(`#${id}`).value=value;
}
function renderDetail() {
  const item=candidate();
  $('#detail-panel').innerHTML=`<div><h3>${esc(item.name)}</h3><p class="detail-definition">${esc(item.definition)}</p><p>${esc(item.rationale)}</p><ul class="risk-list">${item.leakageRisks.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div><div class="detail-meta"><div><span>Units</span><strong>${esc(item.units)}</strong></div><div><span>Mode</span><strong>${esc(item.mode)}</strong></div><div><span>Availability</span><strong>${esc(item.availability)}</strong></div><div><span>Source template</span><strong>${esc(item.sourceTemplate)}</strong></div><p class="coefficient-note">Known synthetic coefficient: ${item.trueCoef > 0?'+':''}${item.trueCoef.toFixed(2)} · assigned by construction, not a real-world effect estimate.</p></div>`;
  fillProvenance(item);
}

function predictionsFor(candidateId) {
  const X=data.rows.map(row=>[...row.baseline,...(candidateId?[row.candidates[candidateId]]:[])]), y=data.rows.map(row=>row.label), out=Array(y.length);
  for(let fold=0;fold<5;fold++){
    const train=[], labels=[], test=[];
    data.rows.forEach((_,i)=>i%5===fold?test.push(i):(train.push(X[i]),labels.push(y[i])));
    const fitted=ridgeFit(train,labels,8);
    for(const i of test)out[i]=ridgePredict(fitted,[X[i]])[0];
  }
  return out;
}
function pathFor(points, x0,y0,width,height){
  return points.map((p,i)=>`${i?'L':'M'} ${(x0+p.recall*width).toFixed(2)} ${(y0+(1-p.precision)*height).toFixed(2)}`).join(' ');
}
function drawChart(base, plus, baseScore, plusScore){
  const svg=$('#pr-chart'), left=48, top=15, width=450, height=220;
  let markup='';
  for(let i=0;i<=4;i++){
    const x=left+width*i/4, y=top+height*i/4, tick=(i/4).toFixed(2);
    markup+=`<line class="chart-grid" x1="${x}" y1="${top}" x2="${x}" y2="${top+height}"/><line class="chart-grid" x1="${left}" y1="${y}" x2="${left+width}" y2="${y}"/><text class="chart-label" x="${x}" y="${top+height+17}" text-anchor="middle">${tick}</text><text class="chart-label" x="${left-8}" y="${y+3}" text-anchor="end">${(1-i/4).toFixed(2)}</text>`;
  }
  markup+=`<text class="chart-label" x="${left+width/2}" y="${top+height+37}" text-anchor="middle">Recall</text><text class="chart-label" transform="translate(12 ${top+height/2}) rotate(-90)" text-anchor="middle">Precision</text><path class="curve-baseline" d="${pathFor(base,left,top,width,height)}"/><path class="curve-plus" d="${pathFor(plus,left,top,width,height)}"/>`;
  svg.innerHTML=`<title id="pr-title">Precision recall curves</title><desc id="pr-desc">Baseline AUPRC ${format(baseScore.auprc)} and selected candidate AUPRC ${format(plusScore.auprc)} on synthetic data.</desc>${markup}`;
}
function renderResults(){
  const base=baselineScore, plus=candidateScores[selectedId];
  $('#metrics-body').innerHTML=`<tr><td>Baseline · 24</td><td>${format(base.auprc)}</td><td>${format(base.auc)}</td><td>${format(base.brier)}</td></tr><tr><td>Plus one · 25</td><td>${format(plus.auprc)} <span class="delta-pill ${plus.auprc<base.auprc?'negative':''}">Δ ${plus.auprc-base.auprc>=0?'+':''}${format(plus.auprc-base.auprc)}</span></td><td>${format(plus.auc)} <span class="delta-pill ${plus.auc<base.auc?'negative':''}">Δ ${plus.auc-base.auc>=0?'+':''}${format(plus.auc-base.auc)}</span></td><td>${format(plus.brier)} <span class="delta-pill ${plus.brier>base.brier?'negative':''}">Δ ${plus.brier-base.brier>=0?'+':''}${format(plus.brier-base.brier)}</span></td></tr>`;
  const baselinePred=predictionsFor(null), plusPred=predictionsFor(selectedId);
  drawChart(prPoints(data.rows.map(r=>r.label),baselinePred),prPoints(data.rows.map(r=>r.label),plusPred),base,plus);
  const rows=CANDIDATES.map(item=>({ item, score:candidateScores[item.id], selected:item.id===selectedId }));
  rows.sort((a,b)=>b.score.auprc-a.score.auprc);
  $('#ablation-body').innerHTML=rows.map(({item,score,selected})=>`<tr class="${selected?'selected-row':''}"><td>${esc(item.name)}</td><td>${format(score.auprc)}</td><td>${score.auprc-base.auprc>=0?'+':''}${format(score.auprc-base.auprc)}</td><td>${esc(item.mode.replace('_',' '))}</td></tr>`).join('');
}
function prPoints(y,p){
  const order=y.map((_,i)=>i).sort((a,b)=>p[b]-p[a]), positives=y.reduce((s,v)=>s+v,0);let tp=0,fp=0;
  const points=[{recall:0,precision:1}];
  for(const i of order){if(y[i])tp++;else fp++;points.push({recall:positives?tp/positives:0,precision:tp/(tp+fp)});}
  return points;
}
function updateReadiness(){
  const checked=$('#checklist').querySelectorAll('input:checked').length;
  const provenanceComplete=[...document.querySelectorAll('.form-grid input')].every(input=>input.value.trim().length>0);
  const total=CHECKS.length+1, done=checked+(provenanceComplete?1:0), percent=Math.round(done/total*100), complete=checked===CHECKS.length&&provenanceComplete;
  $('#readiness-value').textContent=`${percent}%`;$('#readiness-bar').style.width=`${percent}%`;
  $('.readiness-track').setAttribute('aria-valuenow',String(percent));
  $('#export-json').disabled=!complete;$('#export-markdown').disabled=!complete;
}
function currentCard(){
  const provenance=Object.fromEntries([...document.querySelectorAll('.form-grid input')].map(input=>[input.name,input.value.trim()]));
  const checklist=CHECKS.map((text,i)=>({text,checked:$(`[name="leakage-${i}"]`).checked}));
  return buildVariableCard(candidate(),provenance,checklist);
}
function download(filename,contents,type){
  const url=URL.createObjectURL(new Blob([contents],{type})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('#export-status').textContent=`${filename} downloaded`;
}
function markdown(card){
  const c=card.candidate,p=card.provenance;
  return `# ${c.name}\n\n> ${card.disclaimer}\n\n- **Candidate ID:** \`${c.id}\`\n- **Units:** ${c.units}\n- **Mode:** ${c.mode}\n- **Definition:** ${c.definition}\n- **Rationale:** ${c.rationale}\n- **Known synthetic coefficient:** ${c.trueSyntheticCoefficient}\n\n## Provenance\n\n${Object.entries(p).map(([k,v])=>`- **${k}:** ${(v||'Not recorded').replace(/\|/g,'\\|')}`).join('\n')}\n\n## Leakage and reuse checklist\n\n${card.leakageChecklist.map(x=>`- [${x.checked?'x':' '}] ${x.text}`).join('\n')}\n`;
}

$('#candidate-list').addEventListener('change',event=>{
  if(event.target.name!=='candidate')return;
  selectedId=event.target.value;
  assertExactlyOne([selectedId]);$('#selection-count').textContent='1/1';
  renderDetail();renderResults();
});
$('#checklist').addEventListener('change',updateReadiness);
document.querySelector('.form-grid').addEventListener('input',updateReadiness);
$('#export-json').addEventListener('click',()=>{const card=currentCard();download(`${candidate().id}-variable-card.json`,JSON.stringify(card,null,2),'application/json');});
$('#export-markdown').addEventListener('click',()=>{const card=currentCard();download(`${candidate().id}-variable-card.md`,markdown(card),'text/markdown');});
assertExactlyOne([selectedId]);renderDetail();renderResults();updateReadiness();
