"""Check arithmetic, missingness, pairing and provenance against known examples."""
import csv
import json
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import unittest

EXE = str(Path(sys.argv.pop(1)).resolve())
ROOT = Path(__file__).resolve().parents[1]
HEADER = 'participant,observation,stage,reference_bpm,fitbit_bpm,xiaomi_bpm,source_row\n'


class AnalysisTests(unittest.TestCase):
    def run_case(self, rows, ok=True):
        with tempfile.TemporaryDirectory() as folder:
            source, output = Path(folder)/'in.csv', Path(folder)/'out.json'
            source.write_text(HEADER+rows)
            proc = subprocess.run([EXE,str(source),str(output)],capture_output=True,text=True)
            if not ok:
                self.assertNotEqual(proc.returncode,0)
                return
            self.assertEqual(proc.returncode,0,proc.stderr)
            return json.loads(output.read_text())

    def group(self, data, mode='available', participant='all', stage='all'):
        return next(g for g in data['groups'] if (g['participant'],g['stage'],g['mode']) == (participant,stage,mode))

    def test_metrics_and_missing(self):
        data=self.run_case('P01,1,rest,100,110,90,1\nP01,2,rest,100,130,,2\n')
        g=self.group(data)
        self.assertEqual(g['fitbit']['mae'],20)
        self.assertEqual(g['fitbit']['bias'],20)
        self.assertEqual(g['fitbit']['large_error_fraction'],.5)
        self.assertEqual(g['xiaomi']['paired'],1)
        self.assertEqual(g['xiaomi']['available_fraction'],.5)
        self.assertEqual(g['xiaomi']['bias'],-10)
        self.assertIsNone(data['observations'][1]['xiaomi'])

    def test_matched_rows(self):
        data=self.run_case('P01,1,rest,100,110,90,1\nP01,2,rest,100,130,,2\n')
        g=self.group(data,'matched')
        self.assertEqual(g['fitbit']['mae'],10)
        self.assertEqual(g['fitbit']['rows'],1)
        self.assertEqual(g['xiaomi']['paired'],1)

    def test_no_pairs_yields_null(self):
        g=self.group(self.run_case('P01,1,rest,100,,,1\n'),'matched')
        self.assertIsNone(g['fitbit']['mae'])
        self.assertEqual(g['fitbit']['rows'],0)

    def test_participant_weighting(self):
        rows='P01,1,rest,100,100,100,1\nP01,2,rest,100,100,100,2\nP02,1,rest,100,130,130,3\n'
        g=self.group(self.run_case(rows))
        self.assertEqual(g['fitbit']['mae'],10)
        self.assertEqual(g['fitbit']['participant_mean_mae'],15)

    def test_invalid_numeric_values(self):
        for value in ['nan','inf','-2','0','12oops']:
            with self.subTest(value=value):
                self.run_case(f'P01,1,rest,100,{value},100,1\n',ok=False)

    def test_invalid_identifiers_and_duplicates(self):
        for rows in ['P01,1,rest,100,100,100,1\nP01,1,rest,100,100,100,2\n',
                     'P01,1,swimming,100,100,100,1\n',
                     'P01,1,rest,100,100,100,1\nP02,1,rest,100,100,100,1\n']:
            self.run_case(rows,ok=False)

    def test_source_reconciliation(self):
        result=json.loads((ROOT/'output/analysis.json').read_text())
        with (ROOT/'data/measurements.csv').open() as f: rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),557)
        for device, count, mape in [('fitbit',557,10.19),('xiaomi',509,6.89)]:
            values=[(float(r['reference_bpm']),float(r[device+'_bpm'])) for r in rows if r[device+'_bpm']]
            g=self.group(result)[device]
            self.assertEqual(g['paired'],count)
            self.assertAlmostEqual(g['mae'],statistics.mean(abs(w-e) for e,w in values),places=8)
            self.assertAlmostEqual(g['mape'],mape,places=2)
        # Stage counts independently reported in Table 3 of the study.
        for stage, f, x in [('rest',93,84),('stage_1',90,81),('stage_2',93,84),('stage_3',90,81),('stage_4',70,67),('stage_5',25,25),('stage_6',6,6),('recovery',90,81)]:
            g=self.group(result,stage=stage)
            self.assertEqual((g['fitbit']['paired'],g['xiaomi']['paired']),(f,x))
        for person in ['P01','P02','P03']:
            self.assertEqual(self.group(result,participant=person)['xiaomi']['paired'],0)

    def test_source_not_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            source=Path(folder)/'in.csv'
            text=HEADER+'P01,1,rest,100,100,100,1\n'
            source.write_text(text)
            proc=subprocess.run([EXE,str(source),str(source)],capture_output=True)
            self.assertNotEqual(proc.returncode,0)
            self.assertEqual(source.read_text(),text)


if __name__ == '__main__':
    unittest.main()
