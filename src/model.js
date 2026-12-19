export const CANDIDATES = [
  { id:'vpd', name:'Vapour-pressure deficit', units:'kPa', mode:'dynamic_forecast', definition:'Atmospheric drying demand: saturation vapour pressure minus actual vapour pressure.', rationale:'Hot, dry air pulls moisture from vegetation and can accelerate fire spread.', sourceTemplate:'ERA5-Land hourly reanalysis; derive daily maximum VPD.', availability:'Daily aggregation; operational availability depends on feed latency.', leakageRisks:['Use only forecast or analysis values available at prediction issue time.','Avoid aggregating beyond the prediction timestamp.'], trueCoef:0.85 },
  { id:'soil_moisture_deficit', name:'Soil-moisture deficit', units:'m³/m³ deficit', mode:'dynamic_history', definition:'Difference between a local reference soil-water level and recent volumetric soil moisture.', rationale:'Dry soils often accompany dry fuels and sustained fire-conducive conditions.', sourceTemplate:'Copernicus ERA5-Land soil water layers; document depth and aggregation.', availability:'Historical daily values; reanalysis release lag applies.', leakageRisks:['Reference climatology must exclude future periods.','Check spatial support and product revision dates.'], trueCoef:0.75 },
  { id:'lightning_density', name:'Lightning density', units:'strikes/km²/day', mode:'dynamic_history', definition:'Count of cloud-to-ground lightning strikes per area over a trailing window.', rationale:'Lightning can ignite fires where human ignition pressure is low.', sourceTemplate:'Open lightning detection network or GLM products; confirm reuse terms.', availability:'Near-real-time feed may lag hours; historical products lag longer.', leakageRisks:['Only trailing strikes before issue time are eligible.','Detection coverage and sensor changes can create artifacts.'], trueCoef:0.65 },
  { id:'live_fuel_moisture', name:'Live fuel moisture', units:'%', mode:'dynamic_history', definition:'Water mass relative to dry mass in live vegetation, estimated or measured.', rationale:'Vegetation water content changes ignitability and fire intensity.', sourceTemplate:'Public forest fuel-moisture monitoring or documented satellite retrieval.', availability:'Weekly to monthly depending on source; often delayed.', leakageRisks:['Do not interpolate using later observations.','Check whether labels or fire reports informed source estimates.'], trueCoef:-0.62 },
  { id:'road_proximity', name:'Road proximity', units:'km', mode:'static', definition:'Distance from a grid cell to the nearest eligible road segment.', rationale:'Road access can raise human ignition exposure; closer distances imply higher risk.', sourceTemplate:'OpenStreetMap roads; snapshot, filter classes, and record ODbL attribution.', availability:'Static snapshot; map edits and extraction date matter.', leakageRisks:['Road network snapshot must predate evaluation labels.','Distance calculation must not include fire-response tracks.'], trueCoef:-0.72 },
  { id:'population_density', name:'Population density', units:'people/km² (log-like)', mode:'static', definition:'Smoothed resident population density on a stable spatial grid.', rationale:'Human presence can affect ignition exposure, though effects vary by land use.', sourceTemplate:'Eurostat GEOSTAT or WorldPop; record license and grid vintage.', availability:'Annual or multi-year census/model products.', leakageRisks:['Use population vintage available at prediction time.','Avoid administrative identifiers or label-informed revisions.'], trueCoef:0.14 }
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function normal(random) {
  const u = Math.max(random(), 1e-12), v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }

export function generateSynthetic({ seed = 12345, n = 1800 } = {}) {
  if (!Number.isInteger(n) || n < 10) throw new RangeError('n must be an integer of at least 10');
  const random = mulberry32(seed);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const baseline = Array.from({ length: 24 }, () => normal(random));
    const candidates = {
      vpd: clamp(1.65 + 0.74 * normal(random) + 0.18 * baseline[2], 0.2, 4),
      soil_moisture_deficit: clamp(0.14 + 0.065 * normal(random) + 0.012 * baseline[5], 0, 0.35),
      lightning_density: clamp(Math.max(0, 0.38 + 0.42 * normal(random) + 0.18 * baseline[7]), 0, 2),
      live_fuel_moisture: clamp(105 + 28 * normal(random) - 7 * baseline[9], 40, 180),
      road_proximity: clamp(Math.abs(8 + 7.5 * normal(random) - baseline[11]), 0, 30),
      population_density: clamp(Math.exp(2.2 + 1.15 * normal(random)) * 8, 0, 500)
    };
    const z = {
      vpd: (candidates.vpd - 1.65) / 0.74,
      soil_moisture_deficit: (candidates.soil_moisture_deficit - 0.14) / 0.065,
      lightning_density: (candidates.lightning_density - 0.38) / 0.42,
      live_fuel_moisture: (candidates.live_fuel_moisture - 105) / 28,
      road_proximity: (candidates.road_proximity - 8) / 7.5,
      population_density: (Math.log(candidates.population_density + 1) - 3.8) / 1.15
    };
    const latent = -3.72 + 1.05 * baseline[0] + 0.72 * baseline[1] - 0.55 * baseline[3] +
      0.42 * baseline[4] + 0.36 * baseline[6] + 0.28 * baseline[8] + 0.22 * baseline[10] - 0.18 * baseline[12] +
      Object.entries(z).reduce((sum, [id, value]) => sum + CANDIDATES.find(c => c.id === id).trueCoef * value, 0);
    rows.push({ baseline, candidates, label: random() < sigmoid(latent) ? 1 : 0 });
  }
  return { rows, prevalence: rows.reduce((s, r) => s + r.label, 0) / rows.length, seed, n };
}

function features(rows, candidateId = null) {
  return rows.map(row => [...row.baseline, ...(candidateId ? [row.candidates[candidateId]] : [])]);
}
function fitTransform(X) {
  const means = X[0].map((_, j) => X.reduce((s, r) => s + r[j], 0) / X.length);
  const scales = X[0].map((_, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - means[j]) ** 2, 0) / X.length) || 1);
  return { means, scales, apply: values => values.map(row => row.map((x, j) => (x - means[j]) / scales[j])) };
}
function solve(matrix, vector) {
  const a = matrix.map((row, i) => [...row, vector[i]]);
  const n = vector.length;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col] || 1e-12;
    for (let j = col; j <= n; j++) a[col][j] /= divisor;
    for (let row = 0; row < n; row++) if (row !== col) {
      const factor = a[row][col];
      for (let j = col; j <= n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map(row => row[n]);
}
export function ridgeFit(X, y, lambda = 1) {
  if (!X.length || X.length !== y.length || X.some(row => row.length !== X[0].length)) throw new TypeError('X and y must be non-empty rectangular data with matching rows');
  const transform = fitTransform(X);
  const standardized = transform.apply(X), d = X[0].length + 1;
  const gram = Array.from({ length: d }, () => Array(d).fill(0));
  const rhs = Array(d).fill(0);
  standardized.forEach((row, i) => {
    const v = [1, ...row];
    for (let j = 0; j < d; j++) {
      rhs[j] += v[j] * y[i];
      for (let k = 0; k < d; k++) gram[j][k] += v[j] * v[k];
    }
  });
  for (let j = 1; j < d; j++) gram[j][j] += lambda;
  return { coefficients: solve(gram, rhs), means: transform.means, scales: transform.scales };
}
export function ridgePredict(model, X) {
  return X.map(row => clamp(model.coefficients[0] + row.reduce((s, x, j) => s + model.coefficients[j + 1] * (x - model.means[j]) / model.scales[j], 0), 0.001, 0.999));
}
export function aucScore(y, p) {
  const pairs = y.map((label, i) => ({ label, p:p[i] })).sort((a,b) => a.p - b.p);
  const positives = y.reduce((s,v)=>s+v,0), negatives = y.length - positives;
  if (!positives || !negatives) return 0.5;
  let rankSum = 0, rank = 1;
  for (let i = 0; i < pairs.length;) {
    let j = i + 1; while (j < pairs.length && pairs[j].p === pairs[i].p) j++;
    const avgRank = (rank + rank + (j-i) - 1) / 2;
    for (let k=i;k<j;k++) if (pairs[k].label) rankSum += avgRank;
    rank += j-i; i=j;
  }
  return (rankSum - positives * (positives + 1) / 2) / (positives * negatives);
}
export function auprcScore(y, p) {
  const order = y.map((_,i)=>i).sort((a,b)=>p[b]-p[a]);
  let tp=0, fp=0, ap=0, previousRecall=0, positives=y.reduce((s,v)=>s+v,0);
  if (!positives) return 0;
  for (const i of order) {
    if (y[i]) tp++; else fp++;
    const recall=tp/positives, precision=tp/(tp+fp);
    if (y[i]) ap += (recall-previousRecall)*precision;
    previousRecall=recall;
  }
  return ap;
}
export function brierScore(y,p) { return y.reduce((s,v,i)=>s+(v-clamp(p[i],0.001,0.999))**2,0)/y.length; }
export function crossValidate(rows, candidateId = null, folds = 5) {
  if (!Number.isInteger(folds) || folds < 2 || rows.length < folds) throw new RangeError('folds must be at least 2 and no greater than the row count');
  const X=features(rows,candidateId), y=rows.map(r=>r.label), foldScores=[];
  for (let fold=0;fold<folds;fold++) {
    const train=[], trainY=[], test=[], testY=[];
    rows.forEach((_,i)=>{ if(i%folds===fold) { test.push(X[i]); testY.push(y[i]); } else { train.push(X[i]); trainY.push(y[i]); } });
    const fitted=ridgeFit(train,trainY,8);
    const predictions=ridgePredict(fitted,test);
    foldScores.push({auprc:auprcScore(testY,predictions),auc:aucScore(testY,predictions),brier:brierScore(testY,predictions)});
  }
  return Object.fromEntries(['auprc','auc','brier'].map(metric=>[metric,foldScores.reduce((sum,score)=>sum+score[metric],0)/folds]));
}
export function runComparison(rows,candidateId) {
  if (!CANDIDATES.some(c=>c.id===candidateId)) throw new RangeError('Unknown candidate id');
  const baseline=crossValidate(rows,null), plusOne=crossValidate(rows,candidateId);
  return { baseline, plusOne, delta:{ auprc:plusOne.auprc-baseline.auprc, auc:plusOne.auc-baseline.auc, brier:plusOne.brier-baseline.brier } };
}
export function runAblation(rows) {
  const baseline=crossValidate(rows,null);
  return CANDIDATES.map(c=>{ const score=crossValidate(rows,c.id); return { id:c.id, auprc:score.auprc, auc:score.auc, brier:score.brier, deltaAuprc:score.auprc-baseline.auprc }; }).sort((a,b)=>b.auprc-a.auprc);
}
export function assertExactlyOne(selectedIds) {
  if (!Array.isArray(selectedIds) || selectedIds.length !== 1 || !CANDIDATES.some(c=>c.id===selectedIds[0])) throw new Error('Select exactly one valid scalar candidate.');
  return true;
}
export function buildVariableCard(candidate, provenance, checklist) {
  if (!CANDIDATES.some(c=>c.id===candidate?.id)) throw new RangeError('Unknown candidate');
  return { synthetic:true, disclaimer:'SYNTHETIC teaching card. No competition data used; this coefficient is known by construction and is not a real-world effect estimate.', candidate:{ id:candidate.id, name:candidate.name, units:candidate.units, mode:candidate.mode, definition:candidate.definition, rationale:candidate.rationale, trueSyntheticCoefficient:candidate.trueCoef, leakageRisks:candidate.leakageRisks }, provenance:{...provenance}, leakageChecklist:checklist };
}
export function prCurve(y,p) {
  const order=y.map((_,i)=>i).sort((a,b)=>p[b]-p[a]), positives=y.reduce((s,v)=>s+v,0);
  let tp=0,fp=0;
  const points=[{recall:0,precision:1}];
  for(const i of order){ if(y[i])tp++;else fp++; points.push({recall:positives?tp/positives:0,precision:tp/(tp+fp)}); }
  return points;
}
