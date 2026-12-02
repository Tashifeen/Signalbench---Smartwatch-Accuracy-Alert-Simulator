# Signalbench — Movement lab, version 0.3

An interactive exercise scene for exploring recorded wrist heart-rate measurements and explicitly approximate scenarios.

## Open

Extract the ZIP. Open **watchbench/output/report.html** in your browser. No installation, server, account or internet is needed for the interface. The source links require internet.

1. Choose an activity and watch.
2. Press **Exercise phase** to jump past the synthetic warm-up, then **Play**.
3. Adjust contact or environment. The evidence label explains whether the output uses study residuals or generic assumptions.
4. Expand **Person appearance** to change build, skin appearance and watch/wrist scale. These change the drawing only.
5. **Repeat** preserves the seed. **New random run** changes it. **Export this session** downloads JSON with settings, assumptions and every point.
6. Switch to **Recorded study** for actual Fitbit/Xiaomi versus ECG observations. Choose Participant 1–31 and a treadmill phase.

The report also links to `output/recorded-report.html`, which preserves the full C++ study analysis and matched-device comparison.

## What changed

- Exercise scene with articulated rest, walk, run, cycle and weight-training illustrations.
- Watch positioned on the moving wrist; reference and watch readings connected to the person.
- Compact controls, restrained typography and an open scene instead of the previous card-heavy main layout.
- Recorded and experimental modes with explicit provenance.
- Synthetic reference, simulated output and shaded illustrative range kept separate.
- Exercise selector, watch selection, contact settings and indoor/outdoor/cold/rain/sweat scenes.
- Repeatable random runs and export with model provenance.
- Plain-language participant labels, empty-state handling and a reduced-motion preference.
- A report covering model assumptions, held-out interval checks, a real-world pilot and future biosensing metrics.

## Reading the evidence label

**Recorded:** Original study values, no interpolation. Only two watches and treadmill phases are available. No generated range is attached to observed values.

**Modelled / treadmill residuals:** Fitbit or Xiaomi errors from odd-numbered participants are reused in a synthetic rest/exercise/recovery trace. The median gives the model centre, and the 5th–95th error percentiles give the illustrative range. Exercise stages are pooled; walking and running are NOT separately calibrated. Even-numbered participants provide a descriptive held-out check. Results are not validated predictions for a new person or an environmental condition.

**Exploratory:** A generic model with disclosed engineering coefficients. Cycling, weights, cold, sweat and loose fit are not calibrated to those watches. Switching to one of these conditions switches models; differences cannot be interpreted as measured causal effects. Use the generic watch with a fixed seed for internally controlled exploratory comparisons.

Apple Watch SE and Garmin Forerunner 55 are stylised appearance options only. They use identical generic numerical rules, not Apple/Garmin algorithms or performance data. Wrist size, build and skin appearance are visual controls only. Rain is visual only. These labels do not imply that such factors can never affect real measurements; this project lacks a validated numerical relationship.

The synthetic reference is deliberately known. Its uncertainty is not the shaded watch-output range. Actual true-heart-rate inference from an unknown watch reading would require another model.

## Build and test

Python 3.9+, C++17 compiler; Node.js only for the JavaScript checks. No third-party runtime libraries.

```bash
python tools/run.py
node tests/test_ui.cjs
node tests/test_model.cjs
node tests/test_scene.cjs
```

The Python command rebuilds the imported CSV, C++ analysis and both HTML reports and runs eight analysis test methods. The model tests cover 250 combinations plus seeded repeatability, held-out isolation, appearance-only invariance, missing outputs and finite range endpoints. Scene-controller checks exercise the new controls using a DOM stand-in; the original replay controller remains tested separately.

## Code map

- `src/analyze.cpp`: original recorded-data arithmetic, unchanged.
- `tools/import_data.py`: original workbook importer, unchanged.
- `tools/run.py`: compile, validate and bundle both offline reports.
- `web/model.js`: browser-independent experimental output-error model.
- `web/app.js`: controls, articulated SVG scene, playback, graph and export.
- `web/template.html`, `web/style.css`: main interface.
- `web/recorded-*`: preserved detailed study report.
- `REPORT.md`: evaluation, assumptions, limitations and planned experiments.
- `STUDY_NOTES.md`: detailed original dataset audit and attribution.

Simulation calculations run in JavaScript. C++ still calculates the recorded study summaries. The new simulation is not the earlier C++ PPG estimator and does not recreate commercial firmware.

## Verification status

Compilation, eight analysis tests, original replay tests, 250 model scenarios and new scene-controller tests passed. SVG scene and chart were rasterised and visually inspected. A headless browser could not launch because of environment socket restrictions; the desktop browser blocked local HTML pages under its managed policy. Therefore full desktop/mobile browser layout, native download behaviour and actual browser animation remain unverified here. No security restriction was bypassed. Controller tests and SVG inspection are not a substitute for full browser testing.

## Attribution

Original dataset: Jachymek and colleagues, *Validation of heart rate measurement of Fitbit Charge 4 and Xiaomi Mi Band 5* (2021), https://doi.org/10.5281/zenodo.5075267, CC BY 4.0. The workbook is unchanged; imported representation translates phases and carries participant identifiers forward. See `data/provenance.json` and `STUDY_NOTES.md`.

Research: Jachymek et al., *Wristbands in Home-Based Rehabilitation—Validation of Heart Rate Measurement*, https://doi.org/10.3390/s22010060. Manufacturer guidance and validation references appear in the interface and REPORT.md. No manufacturer endorses this project.

## Version 0.4

Open `output/report.html` for the updated movement lab. Watch Notes lists sourced sensing/specification information for 14 brands, plus the original study devices. Published validation summaries are separate from synthetic results. The expanded Limitations section and REPORT.md explain missing data, model-generation differences and uncalibrated assumptions. Source catalogue: `web/watches.js`. No new runtime libraries. Original C++ analysis and numerical simulator are unchanged.

## Version 0.5

Seven additional sports (12 total), temperature/humidity context controls, independent sweat/weak-signal settings, placement and clothing. “What each setting means” lists the effect, evidence or assumption for every scenario input with direct source links. Use “Compare from here” to hold reference and seed fixed; “End comparison” restores target editing. Save/load named scenarios in this browser, or export JSON with explanations/references for a portable copy. Open `output/report.html`; no server or runtime libraries required. Numerical coefficients for new sports are demonstrations, not validated estimates. See the limitations section and REPORT.md.

## Version 0.6 — alert experiment

Open `output/report.html`. Hover over the full graph to inspect readings; click/tap to pause at a sample, or use arrow keys/Home/End. The Alert Experiment applies one user-selected threshold/duration/scope rule to both traces. It reports point-level false/missed classifications, missing-window uncertainty and reference-episode delay. Rule defaults are experimental choices, not health advice.

Alert rules are saved with named scenarios and exported with their complete results. Pinned comparisons use the same current rule on both sessions. Recorded study observations lack exact timestamps, so duration-based alerts are disabled there. No phone connection or disease detector is included. New plain JavaScript modules: `web/alerts.js` and `web/alert-ui.js`. Run `node tests/test_alerts.cjs` and the existing controller/model tests after building.
