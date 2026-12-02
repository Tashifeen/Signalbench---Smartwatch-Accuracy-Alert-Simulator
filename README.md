# Signalbench — Smartwatch Accuracy & Alert Simulator

Signalbench explores how wrist heart-rate measurement errors can affect exercise monitoring and threshold-based alerts. It combines recorded smartwatch measurements against an ECG reference with interactive, explicitly approximate simulations.

Built with C++17, Python and plain JavaScript. Current version: **0.6**.

## Demo

[▶ Watch the Signalbench video walkthrough](https://drive.google.com/file/d/1sTjgYZs0cSQ1ysB-OK8wTvB5K8F3eyKL/view)

## Try it

Download and extract this repository, then open **`output/report.html`** in your browser.

The interface works offline without installation, a server or an account. External references and the demo video require internet access.

1. Choose an activity and watch.
2. Press **Exercise phase**, then **Play**.
3. Adjust watch fit, contact and scenario settings.
4. Hover over the graph to inspect readings. Click or tap to pause at a sample; arrow keys and Home/End also navigate the graph.
5. Open **Alert Experiment** to change the threshold, duration and scope.
6. Switch to **Recorded study** to explore actual Fitbit/Xiaomi measurements against ECG.

The detailed recorded-data report is available at `output/recorded-report.html`.

## Features

- **Recorded ECG comparisons:** explore 31 participants and treadmill phases for Fitbit Charge 4 and Xiaomi Mi Band 5.
- **12 activities:** rest, walking, running, cycling, weight training, rowing, swimming, elliptical, hiking, intervals, squats and biceps curls.
- **Animated exercise scene:** a person wearing the selected watch, with appearance controls.
- **Interactive graph:** inspect reference readings, watch readings, errors and illustrative ranges at individual samples.
- **Watch catalogue:** sourced sensing and specification notes covering 14 brands, alongside the original study devices.
- **Scenario controls:** fit, placement, clothing, sweat, weak signal and environmental context, with explanations of each setting.
- **Repeatable comparisons:** preserve the random seed and reference trace when comparing scenarios.
- **Save and export:** save named scenarios in the browser or export JSON containing settings, results, assumptions and references.
- **Alert experiment:** investigate false alerts, missed alerts, missing-data uncertainty and detection delay.

## Recorded data versus simulation

### Recorded

Original study measurements are displayed without interpolation. The dataset covers two watches and treadmill phases only. No simulated uncertainty range is attached to these observations.

### Modelled from treadmill errors

Errors from odd-numbered participants are reused in a synthetic rest/exercise/recovery session. The median determines the model centre, while the 5th–95th error percentiles define an illustrative output range.

Even-numbered participants provide a descriptive held-out check. Walking and running are not separately calibrated: exercise stages are pooled.

These results are not validated predictions for a new person, sport or environmental condition.

### Exploratory

Other scenarios use generic numerical rules with disclosed engineering assumptions.

Additional watch profiles provide sourced product information and visual variety, but use generic simulation rules. Their simulated readings do not establish those products’ accuracy or reproduce their proprietary algorithms.

The shaded band illustrates variation in simulated watch output around a known synthetic reference. It is not a clinically validated confidence interval or an estimate of someone’s true heart rate from a watch reading.

## Alert experiment

A configurable threshold, duration and scope rule is applied to both the reference and simulated watch signals.

The experiment identifies:

- When both signals satisfy the alert rule.
- When only the watch satisfies it: a false alert relative to the reference rule.
- When only the reference satisfies it: a missed alert.
- When missing readings prevent classification.
- How long detection takes within a reference alert episode.

Point-level classifications are separate from episode-level detection and delay. They should not be interpreted as independent clinical events.

Rules are saved with named scenarios and included in exports. Pinned comparisons apply the same current rule to both sessions.

Duration-based alerts are disabled for the recorded study because its observations lack exact timestamps. They are also disabled for unsupported fabric-under-sensor scenarios.

This is an experimental comparison tool. It does not diagnose illness, detect strokes, connect to a phone or reproduce a manufacturer’s alert system. Default settings are demonstration choices, not medical recommendations.

## Scenario assumptions

Each scenario includes explanations and references through **What each setting means**.

- Build, skin appearance and wrist scale change the illustration only.
- Temperature and humidity provide context without a calibrated numerical accuracy penalty.
- Rain is visual only.
- Sweat, weak signal and fit can introduce exploratory disturbances under disclosed assumptions.
- Additional sports are not individually validated against recorded measurements.
- Changing model families can change the assumptions as well as the scenario. Such comparisons do not demonstrate a real-world causal effect.

The absence of a numerical effect does not mean a factor cannot affect real measurements; it means this project lacks a validated relationship to model it.

## Build and test

Requirements:

- Python 3.9+
- A C++17 compiler (`g++`)
- Node.js for the JavaScript tests

No third-party runtime libraries are required.

```bash
python tools/run.py
node tests/test_alerts.cjs
node tests/test_model.cjs
node tests/test_scene.cjs
node tests/test_ui.cjs
```

The Python command imports the workbook, compiles the C++ analysis, runs eight analysis tests and rebuilds both offline HTML reports.

The JavaScript checks cover:

- 2,280 simulation scenarios.
- Seeded repeatability and held-out participant isolation.
- Appearance-only invariance, missing outputs and finite range endpoints.
- Scenario saving, restoration, comparison locking and exports.
- Alert thresholds, elapsed duration, brief spikes, missing windows and detection delay.
- Graph interaction and recorded/unsupported-mode restrictions.

## How it works

Python imports the source workbook into a consistent CSV representation. C++ calculates the recorded-data summaries. JavaScript generates exploratory sessions and runs the visualisation, comparisons and alert experiment.

The simulation operates on heart-rate readings and output errors. It does not reconstruct raw optical PPG signals or commercial watch firmware.

| File | Purpose |
| --- | --- |
| `src/analyze.cpp` | Recorded-data analysis |
| `tools/import_data.py` | Source workbook import |
| `tools/run.py` | Build, analysis checks and offline report bundling |
| `web/model.js` | Experimental output-error model |
| `web/app.js` | Controls, exercise scene, playback and graph |
| `web/scenario.js` | Scenario persistence and comparison support |
| `web/watches.js` | Watch catalogue and source references |
| `web/alerts.js` | Alert evaluation |
| `web/alert-ui.js` | Alert controls and presentation |
| `web/template.html`, `web/style.css` | Main interface |
| `web/recorded-*` | Detailed recorded-study interface |
| `tests/` | Analysis, model and controller checks |
| `REPORT.md` | Methods, evaluation, limitations and proposed experiments |
| `STUDY_NOTES.md` | Dataset audit and attribution |

## Validation and limitations

The build, eight analysis tests and JavaScript test suites passed during development. SVG scene and chart renderings were also inspected.

Controller tests use a DOM stand-in. Full desktop/mobile browser layout, native downloads and animation behaviour have not been comprehensively validated.

The main evidence limitations are:

- Recorded coverage is restricted to two watches and one treadmill study.
- Additional brands and activities do not have equivalent measured validation.
- Environmental and contact effects are not calibrated product-specific predictions.
- Simulated alert performance does not demonstrate clinical effectiveness.
- Real-world testing remains future work.

`REPORT.md` describes a proposed real-world pilot and possible extensions to other biosensing measurements.

## Data and references

Original dataset:

Jachymek and colleagues, *Validation of heart rate measurement of Fitbit Charge 4 and Xiaomi Mi Band 5* (2021).

https://doi.org/10.5281/zenodo.5075267

The dataset is licensed under **CC BY 4.0**. The source workbook is unchanged; the imported representation translates phase labels and retains participant identifiers. See `data/provenance.json` and `STUDY_NOTES.md`.

Associated publication:

Jachymek et al., *Wristbands in Home-Based Rehabilitation—Validation of Heart Rate Measurement*.

https://doi.org/10.3390/s22010060

Manufacturer guidance and additional research references appear in the interface, `web/watches.js` and `REPORT.md`.

No manufacturer endorses this project.
