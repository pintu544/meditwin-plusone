# SPEC — PlusOne Lab

Audience: the competitor deciding which ONE external scalar to test on the frozen MESOGEOS baseline after rules acceptance; secondarily judges/reviewers checking honesty.

## Requirements
1. Candidate explorer: ≥5 interpretable candidates, each with definition, units, mode (dynamic_forecast/dynamic_history/static), plausible open source template, availability lag, leakage risks, scientific rationale.
2. Exactly-one picker: radio semantics, visible 1/1 counter, attempting a second selection replaces (never stacks); ablation table evaluates each candidate ALONE vs baseline.
3. Synthetic seeded dataset (seed 12345 echo), 24 simulated baseline variables + all candidate columns generated with known true coefficients; prevalence and construction disclosed; "SYNTHETIC" banner + per-chart labels.
4. Frozen-proxy comparison: ridge regression from scratch, identical folds/preprocessing for baseline (24) vs baseline+1 (25); 5-fold CV; AUPRC (primary, matches competition), AUC, Brier; deltas shown; PR curve SVG.
5. Leakage checklist: future info, target-derived, hidden-label recovery, metadata-as-predictor, availability-at-prediction-time, license/open-reuse, single-scalar-not-concealed-vector. Export readiness gated on all checked.
6. Provenance template form (source, version, resolution, license, retrieval date, alignment, missing-data rule) + export variable card as JSON and Markdown download.
7. Reproducibility checklist mirroring official finalist materials.
8. Kaggle notebook skeleton (no data): frozen config constants, ExtraFeatureDataset mode validation sketch, exactly-one assert, submission format assert (4,107 rows) — clearly TODO after acceptance.
9. Mobile-first, accessible (labels, focus, contrast), English, no PII, no external network calls.

## Non-goals
Real MESOGEOS data, HandoffLSTM training, leaderboard estimates, auto-submission.
