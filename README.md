# PlusOne Lab

PlusOne Lab is a small, dependency-free workspace for exploring whether one interpretable scalar can add useful information to the frozen 24-variable MESOGEOS fire-risk baseline.

Live: https://meditwin-plusone.vercel.app

## Synthetic honesty

This build contains no competition data and makes no leaderboard claim. All records are deterministic synthetic teaching data (seed 12345, 1,800 rows). Candidate coefficients are known by construction, not empirical effect estimates. Its ridge model is a comparison proxy and is **not HandoffLSTM**. The interface discloses the coefficients and labels every result synthetic.

## Run, test, build

Use a recent Node.js runtime with built-in ES modules and `node:test`:

```sh
npm test
npm run build
```

To view the page locally, serve the repository root with any static file server, or open `index.html` in a browser that supports ES modules. The build copies `index.html` and `src/` into `dist/`.

## Candidate shortlist

| ID | Candidate | Units | Mode |
| --- | --- | --- | --- |
| `vpd` | Vapour-pressure deficit | kPa | `dynamic_forecast` |
| `soil_moisture_deficit` | Soil-moisture deficit | m³/m³ deficit | `dynamic_history` |
| `lightning_density` | Lightning density | strikes/km²/day | `dynamic_history` |
| `live_fuel_moisture` | Live fuel moisture | % | `dynamic_history` |
| `road_proximity` | Road proximity | km | `static` |
| `population_density` | Population density | people/km² (log-like) | `static` |

Source templates are suggestions only. Before real use, record exact source, release, resolution, license, retrieval date, alignment, and missing-data handling.

## Challenge rules summary

Test exactly one interpretable scalar with the frozen baseline. Keep preprocessing, splits, seed, and HandoffLSTM fixed; only the input dimension changes. Do not blend, average seeds, use future or target-derived information, recover hidden labels, or use metadata as the predictor. Document lawful, reusable external data. A final submission expects `competition_id` and `prediction`, exactly 4,107 rows, with predictions from 0 to 1. Real data work is gated on accepting the rules in the competition interface.

## License note

The project code is licensed under Apache-2.0. Candidate source templates can have separate terms. Verify the selected source's exact license and attribution requirements before using its data.
