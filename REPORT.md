# Signalbench movement lab — engineering report

Version 0.6 · 12 November 2026

## Purpose and evidence boundary

The project asks how wearable heart-rate readings differ from an independent reference during activity. It now offers an illustrated recording replay and an experimental output simulator. The interface is an explanation and investigation tool, not a clinical validation or current buying recommendation.

The new scene is procedurally drawn. It does not reconstruct any study participant's body, movement, cadence or watch placement. Watch illustrations are stylised and not scale-accurate product models.

## Measurements versus predictions

The recorded study includes 31 people, Fitbit Charge 4, Xiaomi Mi Band 5, an ECG-derived reference and treadmill phase labels. Values were recorded approximately once per minute. There are no exact timestamps, raw ECG/PPG waveforms or complete continuously sampled watch outputs. The importer preserves 557 Fitbit pairs and 509 Xiaomi pairs. Three participants did not wear Xiaomi; their absence is not classified as dropout. Column mapping is inferred and checked against published results, not supplied by a definitive author dictionary.

Recorded mode plots measured points. Experimental mode generates 181 samples over 180 illustrative seconds. That increased sampling does not add information to the original study. Timing, temporal dependence and physiological trajectories are assumptions.

The original C++ analyzer remains unchanged. It computes recorded study summaries. The new browser-side JavaScript model generates experimental outputs; no commercial firmware or smartwatch API is used.

## Empirical residual model

For each supported device and broad phase (rest, pooled exercise, recovery):

1. Fit to odd-numbered participants only; use even-numbered participants only for the separate interval check.
2. Define residual = watch BPM minus ECG-reference BPM.
3. Let the model centre be the synthetic reference plus median training residual.
4. Let range endpoints be the synthetic reference plus training residual percentiles 5 and 95 (lower endpoint clipped to at least 1 BPM).
5. Draw a training residual using a seeded pseudorandom generator. Hold it for eight simulated seconds or until the phase changes. That persistence has not been estimated from data.

The centre determines the model distribution's location; the prominently displayed orange number is one simulated realisation, which may fall outside the illustrative band. The reference is a known input. The band does not estimate the uncertainty in that reference.

Stable indoor/outdoor/rain rest, walking and running presets can use this model for Fitbit/Xiaomi. Outdoor and rain only change the scene. Pooling treadmill exercise stages means this version cannot quantify a walking-versus-running accuracy difference. No relationship between synthetic activity and this person's actual cardiovascular response is inferred. An extrapolation label appears when synthetic reference HR lies outside the training phase's HR range.

### Held-out interval check

This tests whether held-out residuals lie between the training percentiles; it does not validate the generated timing or the chosen scenario. Rows from one participant are correlated. The summary is row-weighted, not participant-balanced, and no population confidence claim is made.

| Device | Phase | Training rows | Held-out rows | Held-out people | Error interval (BPM) | Held-out coverage |
|---|---|---:|---:|---:|---:|---:|
| Fitbit Charge 4 | Rest | 48 | 45 | 15 | −27.55 to +9.00 | 82.2% |
| Fitbit Charge 4 | Pooled exercise | 187 | 187 | 15 | −60.00 to +10.10 | 96.8% |
| Fitbit Charge 4 | Recovery | 45 | 45 | 15 | −38.80 to +7.80 | 86.7% |
| Xiaomi Mi Band 5 | Rest | 42 | 42 | 14 | −11.95 to +42.05 | 95.2% |
| Xiaomi Mi Band 5 | Pooled exercise | 166 | 178 | 14 | −28.75 to +8.00 | 89.3% |
| Xiaomi Mi Band 5 | Recovery | 39 | 42 | 14 | −7.30 to +16.70 | 83.3% |

These broad and uneven ranges expose limitations rather than justify a guaranteed “90% reliable” badge. In particular, applying large pooled exercise errors to lower reference rates can produce implausible outputs. Future modelling needs reference-HR conditioning and more data, with validation at the participant level.

## Exploratory model

Generic numerical rules apply to additional named devices, cycling, weights, the new sports, loose contact, weak-signal and sweat settings. Placement on the wrist bone or fabric under the sensor also falls outside empirical scope; no quantitative placement/clothing coefficient is fitted. They demonstrate controlled changes, not measured effects. The generic model uses a symmetric range reference ± spread, with one seeded uniform disturbance held between updates.

| Parameter | Assumed numerical effect | Evidence status |
|---|---|---|
| Base | ±3 BPM contribution | Engineering choice |
| Activity during exercise | Walk +4, run +9, cycle +3, weights +12, row +8, swim +12, elliptical +5, hike +6, intervals +10, squat +8, curl +12 BPM to spread | Engineering choice; not activity-validation results |
| Rest/recovery movement | +1 BPM to spread | Engineering choice |
| Loose fit | +9 BPM spread; 12% missing-output probability per simulated second | Mechanism plausible; coefficient uncalibrated |
| Separately selected weak signal | +5 BPM spread | Weak skin-perfusion mechanism documented; coefficient uncalibrated; air temperature does not activate it |
| Sweat | +6 BPM spread; 8% missing-output probability | Exploratory contact assumption; coefficient uncalibrated |
| Combined loose + sweat | Sum contributions and missing probabilities | Unvalidated interaction assumption |
| Rain, indoor/outdoor | No numerical effect | Appearance only; not evidence of no real effect |
| Build, skin appearance, wrist/watch scale | No numerical effect | Appearance only; no demographic accuracy claim |
| Apple/Garmin appearance options | Same generic model | No brand-specific performance evidence included |

The generic band is an assumed envelope, not a probability-calibrated prediction interval. Comparing an empirical stable scenario with an exploratory loose scenario changes model families as well as settings. It cannot isolate a causal effect of fit. To compare exploratory mechanisms internally, select the generic model and keep its seed fixed.

## Reference trajectory and animation

Non-rest scenarios use approximately 72 BPM for the first 20 seconds, a linear rise to the user-selected target by 70 seconds, a small oscillation until 140 seconds and exponential recovery thereafter. Rest uses a small oscillation around 72 BPM. These constants are illustrative and are not fitted to age, fitness, body size or a particular exercise.

Rest/warm-up/recovery show a resting figure; exercise shows the chosen gait. “Exercise phase” jumps to 70 seconds. Recorded treadmill movement is a generic walking illustration because exact gait is unavailable. Changing person appearance does not change the numerical result.

## Proposed real-world pilot — not yet performed

Start with a feasibility study, not a population-level accuracy claim. For university participant research, confirm the applicable ethics/consent procedure before recruitment. Use ordinary comfortable activity and no deliberate hypoxia, extreme heat/cold or unsafe strap tightening.

1. Select export-capable watches and an independently validated electrical chest strap or ECG reference. Check output cadence, timestamps, units and missing-value conventions before collecting data.
2. Synchronise device clocks and log a shared start marker. Document any alignment correction. Never choose an alignment solely to minimise reported error.
3. Suggested initial session: five minutes seated rest, three minutes comfortable walking, three minutes brisk walking or comfortable jogging, then five minutes recovery. Cycling can be a separate session. Adapt activities to participants and the approved protocol.
4. Repeat on another day. Keep the primary comparison at the manufacturer's recommended fit. Counterbalance wrist side/device order across sessions where feasible, rather than always fixing each brand to one side.
5. Record firmware, workout mode, placement, fit, ambient temperature/humidity, participant ID and relevant consented characteristics. Treat measured personal characteristics as covariates, not deterministic error penalties.
6. Compare one condition at a time. Log naturally occurring sweat and ambient conditions before claiming a calibrated environment model.
7. Keep entire participants or sessions aside for final validation. Make sample size and demographic coverage appropriate to the claims; a few volunteers can test feasibility but not establish group fairness.
8. Preserve raw exported files and a documented conversion. Reference artefacts also need checking; ECG/chest straps are not automatically perfect under motion.

### Planned evaluation

- Mean absolute error and signed bias, by activity and participant.
- Error distributions and agreement plots; correlation alone is insufficient.
- Fraction of available readings and a separate reason for absent devices.
- Predeclared engineering error thresholds, never relabelled as medical safety limits.
- Repeated-session variability and participant-level uncertainty estimates.
- Tracking delay only for adequately timestamped/frequent measurements.
- Model interval coverage and interval width on held-out recordings, by phase and reference-HR range.
- Performance compared with simple baseline models, including constant bias and pooled residuals.

## Biosensing roadmap

Only heart rate is implemented in this release. These are planned extensions, not working sensor outputs:

| Measurement | Required comparison/reference | Key limit |
|---|---|---|
| HRV at rest | ECG beat intervals, same window and metric (e.g. RMSSD) | Cannot reconstruct HRV from minute-average BPM; PPG pulse variability need not equal ECG HRV during movement |
| Steps/cadence | Counted/video-labelled steps and duration | Movement sensing, not optical biosensing |
| Breathing rate | Respiratory belt/airflow reference; counted breaths for a basic resting pilot | Some watches expose overnight estimates only |
| SpO₂ | Medical oximeter for exploratory agreement; arterial blood reference for formal validation | Two optical devices can share bias; healthy near-normal readings do not validate low-oxygen performance |
| Skin temperature | Calibrated nearby skin sensor | Wrist skin temperature and core temperature are different quantities |
| Energy expenditure | Indirect calorimetry | Calories are model estimates; another consumer watch is not ground truth |
| Proprietary stress/readiness | Explicit construct and suitable independent outcomes | No universal reference number; do not treat proprietary scores as direct physiology |

## Source register

- Jachymek et al., 2022: https://doi.org/10.3390/s22010060 — primary Fitbit/Xiaomi comparison; does not identify CPU/memory as a cause of errors.
- Original data, 2021: https://doi.org/10.5281/zenodo.5075267 — the only device-performance dataset fitted in this release, CC BY 4.0.
- Apple fit/motion/perfusion guidance: https://support.apple.com/en-gb/105002 — qualitative mechanism support; does not supply our environmental coefficients.
- INTERLIVE validation recommendations: https://pmc.ncbi.nlm.nih.gov/articles/PMC8273688/ — design and evaluation guidance; not another calibration dataset.
- Wearable sleep/HR/HRV validation study: https://pubmed.ncbi.nlm.nih.gov/36016077/ — example of independent references and modality-specific validation.
- Respiratory rate validation: https://www.nature.com/articles/s41746-021-00493-6 — example of a respiratory estimate evaluated using sleep-study data.
- FDA pulse oximeter information: https://www.fda.gov/medical-devices/products-and-medical-procedures/pulse-oximeters — limitations; does not make a wrist-watch oxygen model valid.
- Wrist-temperature measurement: https://support.apple.com/en-gb/102674 — overnight baseline changes, not core temperature.
- Energy-expenditure comparison: https://pubmed.ncbi.nlm.nih.gov/27280592/ — indirect calorimetry as the reference.

## Acceptance and remaining gaps

Implemented and controller-tested: watch appearance, activity movement, person/environment controls, numeric provenance, seeded repeatability, model ranges, original study replay, export and empty data handling. Existing C++ arithmetic remains unchanged.

Not completed: full browser/mobile visual validation (managed environment blocked local HTML), consumer-watch live connections, additional measured brands, calibrated environment/person effects, raw optical waveforms, independent physiological experiments or real-world pilot collection. SVG components were rasterised and visually checked; this does not establish full browser layout correctness.

## Expanded watch research — version 0.4

The catalogue covers 14 brands, including fitness bands. Each entry below records an exact model, mechanism, selected published specifications, source and limitation. This is a representative catalogue, not a current market-share ranking or a complete list of models. Product facts were reviewed on 12 November 2026. Unknown sampling frequencies, firmware internals and error distributions are not invented.

The numerical model and original C++ analysis are unchanged. Adding a catalogue entry does not fit an accuracy model. Only Charge 4 and Mi Band 5 residuals are fitted. Additional products share the generic model; changing their name or illustrated case with the same settings/seed must produce identical outputs. The UI displays published study results separately.

### Fitbit Charge 4

Optical wrist heart-rate sensing. Original paired treadmill recordings are included.

Limit: Measured residuals available for stable rest, walking and running; exercise stages are pooled.

Source: https://doi.org/10.3390/s22010060

### Xiaomi Mi Band 5

Optical wrist heart-rate sensing. Original paired treadmill recordings are included.

Limit: Measured residuals available for stable rest, walking and running; exercise stages are pooled.

Source: https://doi.org/10.5281/zenodo.5075267

### Apple Watch SE

Optical wrist heart-rate sensing. Appearance retained from v0.3; generation not specified.

Limit: No SE generation-specific calibration is included.

Source: https://support.apple.com/en-us/120277

### Garmin Forerunner 55

Wrist heart-rate monitoring. Appearance retained from v0.3.

Limit: No paired Forerunner 55 recordings are included.

Source: https://www.garmin.com/en-GB/p/741137

### Apple Watch Series 11

Third-generation optical heart sensor; separate electrical heart sensor. S10 dual-core processor; 64 GB storage; accelerometer and gyroscope.

Limit: Specifications explain the hardware, not its exercise error distribution.

Source: https://support.apple.com/en-bh/125093

### Samsung Galaxy Watch8

BioActive: optical, electrical and bioimpedance sensing. Exynos W1000; 2 GB memory; 32 GB storage for standard Watch8.

Limit: GalaxyPPG uses Watch5, so its results cannot calibrate Watch8.

Source: https://news.samsung.com/uk/samsung-galaxy-watch8-series-ultra-comfort-from-sleep-to-workout

### Google Pixel Watch 2

10 optical channels; published 15-layer neural network, approximately 300,000 parameters. Published processing description: one heart-rate output per second.

Limit: Manufacturer paper reports exercise 95% agreement limits −10.34 to +8.66 BPM. These are study agreement limits, not a personalised prediction range.

Source: https://research.google/pubs/pixel-watch-robust-heart-rate-sensing-from-multipath-ppg-and-on-device-deep-learning-trained-on-10000-hours-of-free-living-and-fitness-data/

### Fitbit Charge 6

Optical HR, accelerometer, red/infrared SpO₂ sensors and separate electrical sensors. Stores HR every second during exercise and every five seconds otherwise; this is not the optical sample rate.

Limit: Published study evidence is shown below; no Charge 6 recordings are fitted here.

Source: https://store.google.com/product/fitbit_charge_6_specs?hl=en-US

### Garmin Venu 4

Garmin Elevate wrist heart-rate sensor. Official specifications identify the sensor family.

Limit: Vivoactive 5 / Vivosmart 5 study results do not establish Venu 4 accuracy.

Source: https://www.garmin.com.sg/products/wearables/venu-4-45-black/

### Huawei Watch GT 6

Optical HR, motion and temperature sensors. 46 mm and 41 mm versions have different case sizes and wrist-fit ranges.

Limit: Older GT-series validation cannot be treated as GT 6 calibration.

Source: https://consumer.huawei.com/sa-en/wearables/watch-gt6/specs/

### Xiaomi Smart Band 10

Optical HR/oximeter, accelerometer and gyroscope. Standard body: 15.95 g without strap; 233 mAh battery.

Limit: Mi Band 5 data cannot be reassigned to Smart Band 10.

Source: https://www.mi.com/uk/product/xiaomi-smart-band-10/specs/

### Amazfit Balance 2

BioTracker 6.0 PPG: five photodiodes and two LEDs. 43 g without strap; 658 mAh battery.

Limit: LED and detector counts alone cannot establish accuracy.

Source: https://us.amazfit.com/products/balance-2

### Polar Vantage M3

Fourth-generation optical HR; separate ECG, SpO₂ and skin-temperature sensors. 275 MHz CPU; 37 MB memory; 32 GB storage.

Limit: Ignite 3 / Pacer study results do not calibrate Vantage M3.

Source: https://www.polar.com/uk-en/vantage/m3

### COROS PACE Pro

Optical HR and SpO₂ monitoring. Manufacturer identifies the Ambiq Apollo510 processor.

Limit: No matched exercise recordings for this model are included.

Source: https://coros.com/uk/pacepro

### Suunto Race S

Integrated optical wrist heart-rate monitoring. Steel version: 45 × 45 × 11.4 mm; 60 g.

Limit: Physical specifications do not determine an error range.

Source: https://www.suunto.com/Products/sports-watches/suunto-race-s/suunto-race-s-all-black/?epslanguage=en

### Withings ScanWatch 2

Multi-wavelength PPG: four wavelengths and 16 channels. Multi-channel optical sensor differs from the original ScanWatch.

Limit: Do not transfer original ScanWatch validation to this generation.

Source: https://media.withings.com/press/press-releases/scanwatch-gen-2/withings-scanwatch-gen-2-PR-UK.pdf

### OnePlus Watch 3

Optical HR, pulse oximeter, temperature and movement sensors. Snapdragon W5 + BES2800BP; 32 GB storage. Standard Watch 3, not the 43 mm variant.

Limit: No model-specific exercise error distribution is fitted here.

Source: https://www.oneplus.com/us/oneplus-watch-3/specs

### CMF Watch 3 Pro

Manufacturer announcement describes a four-channel HR sensor. Supports exercise and daily heart-rate monitoring.

Limit: Four channels are a hardware claim, not an accuracy score.

Source: https://nothing.community/d/37556-cmf-watch-3-pro-move-smart

### Independent study evidence

https://formative.jmir.org/2026/1/e85186 — 45 participants; 10, 23 and 36°C; cognitive stress and walking protocol. Reported overall median MAE: Charge 6 4.5 BPM, Pixel Watch 2 4.9 BPM, Vivoactive 5 5.1 BPM, Vivosmart 5 7.0 BPM. No significant temperature effect was found within this protocol. Raw data were not imported. These are not universal accuracy rankings, and cannot calibrate different product generations.

https://zenodo.org/records/14635823 — GalaxyPPG: 24 participants; Galaxy Watch5 PPG with Polar H10 ECG. Candidate for future integration only: inspect files, clarify reuse terms, align clocks, assess reference artefacts and validate with held-out participants before use. No claim that this release includes these recordings.

### Limits and next work

- Hardware counts and CPU/memory do not determine commercial firmware performance. Manufacturer descriptions and independent validation are distinct evidence types.
- Optical sampling frequency, HR output cadence, stored data cadence and screen refresh rate must not be conflated.
- MAE is not a prediction interval. Published agreement limits describe a tested population/protocol; they are not a guaranteed personal range.
- The generic range is an assumed envelope. The empirical band is a pooled 5th–95th residual-percentile band, with an even-participant descriptive check; neither is a validated conditional 90% prediction interval.
- Environment effects are illustrative coefficients, not a calibrated temperature or sweat response. The climate study does not justify a universal weather penalty.
- Appearance has no numerical effect. Skin tone, build and wrist illustration size do not substitute for measured covariates or justify group-level accuracy penalties.
- Watch drawings remain stylised. No sensor connection, raw PPG reconstruction or real-world trial has been added.
- Future work: import additional permitted paired datasets, preserve model/firmware/protocol metadata, compare identical reference traces, validate by participant, and follow the pilot and biosensing roadmap above.

### Version 0.4 checks

Passed: eight C++ analysis tests; 950 model scenarios; all catalogue profiles through the scene controller; recorded replay checks; additional-model invariance and appearance invariance. Original C++ source, analysis JSON and numerical model function bodies were compared with v0.3 and are unchanged. Browser visual testing could not run: Chromium was blocked by the environment (socket operation not permitted). Desktop/mobile layout therefore remains unverified.

## Version 0.5 — scenario explanations and additional sports

This section supersedes earlier release-specific descriptions. Seven activities were added: rowing, swimming, elliptical, hiking, interval running, squats and biceps curls. Each has a schematic pose/movement; no recorded gait or commercial product rendering is claimed. The interval reference uses a demonstration oscillation after the initial rise, capped so the trough does not fall below 72 BPM for targets above 72. The reference target is not an exercise-intensity prescription.

Temperature (−10 to 45°C) and relative humidity (0–100%) are independent context inputs. The UI ranges are software bounds, not recommended exercise conditions. Neither changes numerical output, sweat or physiological HR automatically. Sweat and weak signal are separate explicit assumptions. Old cold/sweat environment presets are no longer in the UI.

### References at the point of explanation

The generated scenario bullets link the factual mechanism to its source. Model coefficients and unsupported extrapolations are labelled as project choices. Exports include the complete explanations, source URLs, selected product profile and rows. The summary covers watch, sport, chosen target, location, temperature, humidity, sweat, signal setting, fit, placement, clothing, appearance, range and seed. Recorded mode explains the source participant/phase and makes clear that experimental controls are inactive.

- [Apple fit/perfusion guidance](https://support.apple.com/en-us/105002): contact and cold-related perfusion concerns; not the source of our +5/+9 BPM coefficients.
- [Huawei guidance](https://consumer.huawei.com/en/support/content/en-us00733859/): placement, sweat/contamination and wrist-bending concerns. Rowing application is a stated inference, not rowing validation.
- [NOAA humidity explanation](https://www.noaa.gov/jetstream/synoptic/heat-index): reduced evaporative cooling at higher humidity. Does not establish a watch error or a numerical personal heart-rate response.
- [Apple technical paper](https://www.apple.com/health/pdf/Heart_Rate_Calorimetry_Activity_on_Apple_Watch_November_2024.pdf): swimming contact/perfusion mechanisms. Does not establish other models' underwater accuracy or water suitability.
- [Climate study](https://formative.jmir.org/2026/1/e85186): tested conditions did not show a significant temperature effect. Does not establish the absence of effects outside that protocol.

### Saved scenarios and comparisons

Up to 30 named scenarios can be stored locally in the browser. Save includes settings, appearance, seed, results, explanations, references and any pinned comparison. Loading recomputes the same version's output from those settings and the pinned reference, if present. Storage may be blocked or full (especially for local files); the UI reports this and the list remains in memory. The existing JSON export is the portable backup; a JSON import UI is not implemented. Browser saves are not account-synchronised.

“Compare from here” pins all baseline rows, settings and model family. The current scenario uses the same reference trajectory and seed; target and new-seed controls are disabled until the comparison ends. The table lists changed settings, while full-session synthetic MAE and availability are compared. Model-family changes and multiple-variable changes receive explicit warnings. Only current output is plotted; comparison statistics are not clinical or causal findings. Switching to recorded mode ends comparison.

Clothing between sensor and skin is marked as unsupported; any displayed generic values are not a prediction of viable optical readings through fabric. Sleeve-over-watch and appearance are context/visual settings with no numerical effect. Temperature, humidity, placement, clothing and personal physiology still lack calibrated relationships. Additional paired datasets have not been imported.

### Validation

Passed eight C++ analysis tests, 2,280 model scenarios, all 12 sport controllers, saved-scenario reproducibility, comparison-reference locking, export of references and explanations, appearance invariance and inactive-weather-variable invariance. Original recorded replay checks pass. Full browser/mobile visual validation remains unavailable due to the environment's Chromium restrictions; controller tests do not verify layout.

Sport SVGs were rendered and visually inspected separately (swimming, rowing, elliptical, hiking, intervals, squats and curls). This does not verify the complete browser layout. Additional checks cover model-family warnings, numeric input bounds, continuity of interval reference transitions and blocked browser storage.

## Version 0.6 — measurement error and threshold alerts

The project now asks whether measurement error changes the output of the same experimental rule applied to the watch trace and the independent reference trace. This section supersedes earlier interface descriptions where relevant. It does not add disease detection, live sensors or a phone connection. The original C++ analysis and existing simulator functions are unchanged.

### Rule definition

The threshold is user-selected (UI bounds 80–220 BPM; default 120). Duration is an integer 0–60 seconds (default 10). These limits/defaults are engineering demonstration choices, not medical thresholds or safe exercise limits. Scope is all phases, exercise only or rest only; recovery does not count as rest. All sampled values in the trailing window must be strictly greater than the threshold. Equality fails. D elapsed seconds at one-second cadence require D+1 endpoints; D=0 is an instantaneous rule. There is no interpolation, additional smoothing, hysteresis or alert cooldown.

A full window must lie in the selected scope. Before this, state is pending; in other phases, it is outside scope. Any missing/nonfinite measurement in a full window yields unknown for that trace. This conservative choice applies even if another known value is below threshold. No missing value is replaced by zero or the previous value. The engine rejects nonconsecutive one-second timestamps.

### Evaluation and denominators

Both traces use exactly the same threshold, duration and scope. At each sample point:

| Reference rule | Watch rule | Classification |
|---|---|---|
| Active | Active | Both rules active |
| Inactive | Active | Watch-only false-positive point |
| Active | Inactive | Reference-only missed-positive point |
| Inactive | Inactive | Neither rule active |
| Unknown | Either, or either with watch unknown | Unknown; excluded from known classifications |

Counts cover the entire selected synthetic session, not just the played portion. They are sample-point counts, not seconds of independently observed exposure, patients, notification counts or clinical sensitivity/specificity. All counts plus pending/outside points sum to the number of rows. Multiple correlated points can belong to one episode. “False” and “missed” are relative to the experimental reference rule, not a disease label.

A reference episode is a contiguous run of qualified reference-positive points. It is detected if any watch-positive point overlaps it. Delay is from the reference qualification timestamp to the first overlapping watch-positive timestamp. If the watch was already active, delay is zero; earlier watch-only points still contribute false positives. No claim of negative detection latency is made. If no overlap occurs and any watch state in the episode is unknown, outcome is indeterminate; otherwise it is missed. Unknown interruptions can split watch episodes. Event outcomes and watch episodes are exported, but the main comparison counts points to avoid suggesting episode counts are interchangeable. Episodes ending at the session boundary may be truncated; delay beyond the session is not measured.

The model range remains separate from the alert decision. It is not used as a calibrated probability that a threshold was medically exceeded. Pooled minute-spaced residual data and assumed eight-second persistence cannot validate real high-frequency alert behaviour. Generic named watches remain numerically identical for the same scenario/seed.

### UI and reproducibility

The full-session plot shows a threshold line and orange/green onset markers for watch/reference qualification. Hover inspects the nearest sample without changing playback. Click/tap pauses and selects it; arrow keys and Home/End provide keyboard selection. Readouts include original observation/time, phase, watch/reference BPM, signed error, model range and alert state; values are shown to one decimal, while exports retain numerical precision. Missing values remain explicitly missing. Recorded mode uses observation order, not invented seconds.

An on-screen notification demonstration and the watch overlay report the current rule state; they are not phone notifications. Clicking a reference episode jumps to its start. A pinned scenario is re-evaluated using the same current rule as the present scenario. Changes in model family remain flagged. Unsupported fabric-under-sensor setups disable alert evaluation.

Saved scenarios now preserve the alert rule; version 0.5 saves load with the new default rule. JSON export includes the rule, per-point states, counts, episodes, delay and relevant source links. Original recorded mode disables duration/alert evaluation because exact timestamps are absent; graph inspection remains available.

### Source and medical boundary

[Google/Fitbit documentation](https://support.google.com/googlehealth/answer/14237938?hl=en) describes high/low HR notifications during at least ten minutes of inactivity for supported products, and personalisable thresholds. That manufacturer feature is context, not the algorithm implemented here. Our shorter experiment deliberately evaluates a different rule during activity. The selected threshold does not imply danger, and the absence of a rule activation does not establish health. AF, stroke and other medical diagnoses cannot be inferred from this tool.

Future validation requires synchronised, sufficiently frequent watch/reference recordings, predeclared threshold rules and event definitions, independent people/sessions for testing, reference artefact checks, missing-data reporting and activity-stratified results. False-positive burden, missed episodes and delay should be evaluated with participant-level uncertainty; synthetic results cannot support clinical or device-purchasing claims.

### Checks

The alert engine is tested with hand-constructed cases for strict threshold equality, elapsed duration, transient peaks, false/missed classifications, missing windows, phase resets, early/late overlap, zero duration, empty input and rejected timestamp gaps. Prefix tests verify future data never changes past decisions. Controller checks cover graph hover/click/keyboard, saved alert rules, export, empty recorded phases and disabled unsupported setups. Existing C++ analysis, 2,280 simulator scenarios and recorded-replay tests remain in the suite. Browser/mobile layout validation remains unverified in the restricted environment.

The final chart SVG was separately rasterised and visually inspected. Cloud browser preview rejected the local-file protocol, so full browser/mobile layout remains unverified. Source comparison confirms the original C++ analyzer, numerical simulation module and recorded analysis results are unchanged from v0.5.
