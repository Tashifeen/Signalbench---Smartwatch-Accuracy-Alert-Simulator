# Signalbench: watch comparison

One question: **How reliably did two wristbands measure heart rate during a recorded treadmill test?**

This revision uses public measurements from Fitbit Charge 4, Xiaomi Mi Band 5 and a matching ECG-derived heart rate. It contains no generated pulse data. It is a separate project from the earlier synthetic signal analyzer.

## Open it now

Extract the ZIP, open `watchbench/output`, then double-click **report.html**. It is self-contained and works without a server or internet. If Windows asks which application to use, choose your browser. Do not paste the relative filename into a search box.

Choose a participant and phase, press Play, drag the position slider, or jump to the largest error. Summary metrics cover the full selection, not only the portion already played. Choose **Whole study** for cohort summaries. **Both watches recorded** is the default comparison so both devices are evaluated on identical rows.

This is a sequential replay of recorded observations, not a live sensor connection. Readings were manually recorded approximately once per minute; exact timestamps are absent. Playback speed means observations per display second. It does not simulate physiological time. The graph deliberately shows points without fabricated intermediate readings.

## Rebuild from the source

Requirements: Python 3.9+ and a C++17 compiler. There are no Python dependencies.

```bash
python tools/run.py
```

Use `python3` if needed. GCC and Clang are supported; on Windows, use a Visual Studio developer terminal for `cl`, or WSL with `g++`. Linux/GCC was tested; native Windows compilation was not tested here.

The script imports the original workbook, builds C++, runs arithmetic/data checks, and produces `output/report.html`. The workbook is bundled; if removed, the importer downloads the pinned source and verifies its checksum.

Optional controller checks require Node.js:

```bash
node tests/test_ui.cjs
```

The C++ analyzer can run separately after building:

```bash
./build/analyze data/measurements.csv output/analysis.json
```

## Code flow

- `tools/import_data.py`: reads the pinned workbook with standard-library ZIP/XML parsing and writes a canonical CSV. It verifies the source checksum and agreement with published overall MAPE.
- `src/analyze.cpp`: validates rows and calculates paired count, available-row fraction, absolute error, signed error, percentage error and errors exceeding 10 BPM. It also computes participant-weighted mean absolute error.
- `web/app.js`: controls the replay, selections and CSV export. Summary statistics come from the C++ JSON; JavaScript only computes the selected row's difference for inspection.
- `web/template.html`: responsive layout and source/method notes.
- `tools/run.py`: builds and embeds data/scripts into a standalone HTML file.
- `tests/`: known-answer calculations, invalid input, missingness, fair pairing, source reconciliation and controller behavior.

CSV columns are `participant,observation,stage,reference_bpm,fitbit_bpm,xiaomi_bpm,source_row`. Missing watch readings are blank. Participant IDs are P01–P31 in the included source. Observation order starts at one within each participant. The fixed parser accepts unquoted fields for this canonical schema, not arbitrary exported CSVs.

## What the measurements mean

Mean absolute error measures average deviation from ECG. Signed error is watch minus ECG. MAPE divides each absolute error by its ECG reference. The large-error threshold is >10 BPM, an exploratory engineering choice, not a clinical boundary.

**Matched mode** uses rows with both watches and ECG. **Available mode** uses each watch's available pairs independently. Availability is relative to published rows; it is not sensor uptime. Three sessions contain no Xiaomi readings, consistent with the study's three Fitbit-only participants. We do not classify those absences as sensor failures.

Pooled means weight each recorded observation equally; longer sessions contribute more. Participant-mean error gives each contributing participant equal weight. Repeated measurements are not independent participants, and this tool does not report population confidence intervals or claim superiority for current devices.

## Data audit and limitations

The workbook has no headings. The mapping B=ECG, C=Fitbit, D=Xiaomi is inferred, not author-confirmed. It reproduces published overall MAPE (10.19% and 6.89%), all eight phase counts and the missing-Xiaomi pattern. The original row number is retained for inspection.

There are 557 Fitbit pairs and 509 Xiaomi pairs. The article prose says 556 Fitbit pairs, while Table 3 says 557. We retain all 557 workbook rows and document the discrepancy rather than silently deleting one. Mean Fitbit absolute error calculated from the workbook is 12.849 BPM (12.85 rounded); the table prints 12.84. Xiaomi MAE is 7.988 BPM (7.99 rounded).

The source includes stage labels but no clock timestamps. Missing-time positions cannot be reconstructed, so the graph uses observation number. No sub-minute lag, recovery latency, raw ECG/PPG waveform or continuous dropout measure can be calculated from these rows.

This study covers a particular cohort, treadmill protocol and older models. It does not establish effects of price, processor speed, memory, weather, sweat or watch size. No ranking of current watches is provided. This project re-analyzes the study and does not independently validate its measurements. Further devices need documented matched reference data before inclusion.

## Validation performed

- Strict GCC C++17 build (`-Wall -Wextra -Wpedantic -Werror`).
- Eight Python test methods, including invalid numeric cases, duplicate keys, all-missing output, matched comparison, participant weighting, published phase counts and overwrite protection.
- JavaScript controller checks with a small DOM stand-in: play/pause, navigation, scrubbing, missing device, empty phase, scope changes and jump to largest error.
- Browser visual inspection could not run because the available Chromium process was blocked by the environment's socket restrictions. Controller checks do not establish rendered layout or actual browser download behavior.

## Attribution and reuse

Data: Magdalena Jachymek, Michał Jachymek, Radosław Kiedrowicz, Jarosław Kaźmierczak and Małgorzata Peregud-Pogorzelska (2021), *Validation of heart rate measurement of Fitbit Charge 4 and Xiaomi Mi Band 5*. Zenodo. https://doi.org/10.5281/zenodo.5075267

Dataset license: **Creative Commons Attribution 4.0** (confirmed in Zenodo record metadata). https://creativecommons.org/licenses/by/4.0/

Study: Jachymek et al., *Wristbands in Home-Based Rehabilitation—Validation of Heart Rate Measurement*, Sensors 2022, 22(1), 60. https://doi.org/10.3390/s22010060

Changes to the data representation: translate phase labels, carry participant identifiers forward, omit entirely empty rows, preserve missing measurements, and omit demographic columns from the dashboard. Original workbook included unchanged. See `data/provenance.json` for hashes and transformations. Software written for this project is separate from the attributed study data.
