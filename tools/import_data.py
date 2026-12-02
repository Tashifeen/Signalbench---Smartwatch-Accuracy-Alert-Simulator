"""Import the pinned Zenodo workbook using Python's standard library.

The workbook has no headings. B=ECG, C=Fitbit, D=Xiaomi is an inferred
mapping cross-checked against the publication's overall and stage metrics.
Never apply this mapping to an arbitrary spreadsheet.
"""
import csv
import hashlib
import json
from pathlib import Path
import statistics
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://zenodo.org/records/5075267/files/Database.xlsx'
MD5 = 'cbf5b8f01f2e44019f377c0fdabb5dfb'
STAGES = {'spoczynek': 'rest', 'odpoczynek': 'recovery', **{f'etap {i}': f'stage_{i}' for i in range(1, 7)}}


def import_workbook(path):
    if hashlib.md5(path.read_bytes()).hexdigest() != MD5:
        raise ValueError('Workbook checksum changed. Review the source before importing.')
    ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile(path) as archive:
        strings = [''.join(node.itertext()) for node in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
        sheet = ET.fromstring(archive.read('xl/worksheets/sheet1.xml'))
    records, participant, observation = [], None, 0
    for row in sheet.findall('.//s:row', ns):
        cells = {}
        for cell in row:
            value = cell.find('s:v', ns)
            if value is not None and value.text:
                cells[cell.attrib['r'].rstrip('0123456789')] = strings[int(value.text)] if cell.get('t') == 's' else value.text
        if not cells:
            continue
        if 'A' in cells:
            participant = f"P{int(cells['A']):02d}"
            observation = 0
        if participant is None or 'B' not in cells or 'E' not in cells:
            raise ValueError(f'Incomplete source row {row.attrib["r"]}')
        observation += 1
        records.append({'participant': participant, 'observation': observation,
                        'stage': STAGES[cells['E']], 'reference_bpm': cells['B'],
                        'fitbit_bpm': cells.get('C', ''), 'xiaomi_bpm': cells.get('D', ''),
                        'source_row': row.attrib['r']})
    if len(records) != 557 or len({r['participant'] for r in records}) != 31:
        raise ValueError('Unexpected source dimensions')
    checks = {}
    for device, expected in [('fitbit', 10.19), ('xiaomi', 6.89)]:
        pairs = [(float(r['reference_bpm']), float(r[device + '_bpm'])) for r in records if r[device + '_bpm']]
        mape = statistics.mean(abs(w - e) / e * 100 for e, w in pairs)
        if abs(mape - expected) > 0.005:
            raise ValueError('Column mapping no longer reproduces published MAPE')
        checks[device] = {'pairs': len(pairs), 'mape_pct': mape,
                          'mae_bpm': statistics.mean(abs(w - e) for e, w in pairs)}
    return records, checks


def main():
    raw = ROOT / 'data/raw/Database.xlsx'
    raw.parent.mkdir(parents=True, exist_ok=True)
    if not raw.exists():
        with urllib.request.urlopen(URL, timeout=60) as response:
            raw.write_bytes(response.read())
    records, checks = import_workbook(raw)
    with (ROOT / 'data/measurements.csv').open('w', newline='') as file:
        writer = csv.DictWriter(file, fieldnames=records[0].keys())
        writer.writeheader()
        writer.writerows(records)
    provenance = {
        'dataset': 'Jachymek et al., Validation of heart rate measurement of Fitbit Charge 4 and Xiaomi Mi Band 5 (2021)',
        'doi': '10.5281/zenodo.5075267', 'url': URL, 'license': 'CC BY 4.0',
        'md5': MD5, 'sha256': hashlib.sha256(raw.read_bytes()).hexdigest(),
        'mapping': 'A=participant markers (forward-filled), B=ECG HR, C=Fitbit HR, D=Xiaomi HR, E=stage',
        'mapping_status': 'Inferred from unheaded workbook, cross-checked against published MAPE, stage counts and missing-device pattern; not an author-supplied dictionary.',
        'time': 'Source row order only. Protocol says once per minute; exact timestamps and missing-time positions are absent. No reconstructed clock.',
        'transformations': ['Translate stage labels', 'Forward-fill participant ID only', 'Preserve missing HR as blank', 'Exclude empty rows', 'Omit demographic columns from dashboard'],
        'checks': checks,
    }
    (ROOT / 'data/provenance.json').write_text(json.dumps(provenance, indent=2) + '\n')
    print('Imported 557 observation rows from 31 participants; published MAPE reproduced.')


if __name__ == '__main__':
    main()
