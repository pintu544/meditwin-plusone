# DESIGN — PlusOne Lab

Stack: vanilla HTML/CSS/JS ES modules, zero runtime deps. `src/model.js` pure (RNG, synthetic gen, ridge, metrics, CV, candidates, variable-card builder) — unit-tested with node:test. `src/app.js` DOM rendering. Build = copy to dist/ via scripts/build.mjs. Deploy static to personal Vercel.

Visual: dark charcoal + ember amber accent, card layout, big metric numerals, sticky synthetic banner, candidate cards as radio group, PR curve inline SVG, delta pills (green/red honest sign). Mobile-first single column → 2-col ≥900px. System font stack. No emoji icons (inline SVG flame/gauge marks allowed, text labels primary).

Data flow: generateSynthetic(seed=12345,n=1800) → runComparison(candidateId) 5-fold CV baseline vs +1 → render. Ablation runs each candidate alone (same folds). Export builds card from candidate + checklist + provenance inputs; download via Blob.

Honesty: proxy model labelled "ridge proxy — not HandoffLSTM"; synthetic coefficients table disclosed in UI ("known signal by construction").
