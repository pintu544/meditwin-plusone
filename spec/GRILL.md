# GRILL — PlusOne Lab (MeDiTwin MESOGEOS +1 prep)

Verified 19 Dec 2026 from official Kaggle rules page (crawled 2026-12-10):
- Exactly one interpretable scalar added to 24-variable MESOGEOS baseline; modes dynamic_forecast (30d), dynamic_history (29d+missing), static.
- Frozen HandoffLSTM, preprocessing, splits, seed 12345, 30 epochs, batch 256, Adam lr 0.004, wd 0.0063, hidden 128, dropout 0.5. Only input-dim change allowed.
- No ensembles/blending/seed averaging; no future/target-derived/hidden-label recovery; metadata fields (lat/lon/time/label etc.) cannot be the predictor.
- External data encouraged; must be lawful, documented, verifiable; first place: open reusable data + Apache-2.0 participant code.
- Metric AUPRC; submission competition_id,prediction, exactly 4,107 rows, 0–1.
- Prize €1,900 (1000/600/300); deadline 23 Jan 2027 23:59 Athens = 21:59 UTC; worldwide individuals/teams subject to Kaggle eligibility; organisers/MESOGEOS creators/baseline devs prize-ineligible.

Hard constraints for this prep build:
- NO competition data download before the competitor accepts rules in browser (parent step). Synthetic-only, labelled everywhere.
- No leaderboard claim. Synthetic effect sizes are known-by-construction teaching values.
- Exactly-one enforcement must be demonstrable in UI + tests.
- Final Kaggle submission only with explicit competitor go.
Questions resolved by defaults (named): vanilla JS no deps (fast, auditable); ridge-from-scratch proxy model (NOT HandoffLSTM — labelled proxy); candidate shortlist = VPD, soil-moisture deficit, lightning density, live fuel moisture, road proximity, population density.
