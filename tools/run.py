"""Build the C++ analysis and produce a standalone browser replay."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def main():
    subprocess.run([sys.executable, str(ROOT / 'tools/import_data.py')], check=True)
    compiler = os.environ.get('CXX') or shutil.which('g++') or shutil.which('clang++') or shutil.which('cl')
    if not compiler:
        raise SystemExit('Install a C++17 compiler, or open the included output/report.html without building.')
    build = ROOT / 'build'
    build.mkdir(exist_ok=True)
    executable = build / ('analyze.exe' if os.name == 'nt' else 'analyze')
    source = ROOT / 'src/analyze.cpp'
    if Path(compiler).stem.lower() == 'cl':
        command = [compiler, '/nologo', '/std:c++17', '/EHsc', '/W4', '/O2', str(source), '/Fe:'+str(executable)]
    else:
        command = [compiler, '-std=c++17', '-Wall', '-Wextra', '-Wpedantic', '-Werror', '-O2', str(source), '-o', str(executable)]
    subprocess.run(command, cwd=build, check=True)
    output = ROOT / 'output'
    output.mkdir(exist_ok=True)
    subprocess.run([str(executable), str(ROOT / 'data/measurements.csv'), str(output / 'analysis.json')], check=True)
    subprocess.run([sys.executable, str(ROOT / 'tests/test_analysis.py'), str(executable)], check=True)
    data = json.loads((output / 'analysis.json').read_text())
    template = (ROOT / 'web/template.html').read_text()
    payload = json.dumps(data, separators=(',', ':'), allow_nan=False).replace('<', '\\u003c')
    document = (template.replace('__DATA__', payload)
                .replace('__STYLE__', (ROOT / 'web/style.css').read_text())
                .replace('__CATALOG__', (ROOT / 'web/watches.js').read_text())
                .replace('__MODEL__', (ROOT / 'web/model.js').read_text())
                .replace('__ALERT_MODEL__', (ROOT / 'web/alerts.js').read_text())
                .replace('__ALERT_UI__', (ROOT / 'web/alert-ui.js').read_text())
                .replace('__SCENARIO__', (ROOT / 'web/scenario.js').read_text())
                .replace('__SCRIPT__', (ROOT / 'web/app.js').read_text()))
    original = ((ROOT / 'web/recorded-template.html').read_text()
                .replace('__DATA__', payload)
                .replace('__SCRIPT__', (ROOT / 'web/recorded-app.js').read_text()))
    (output / 'recorded-report.html').write_text(original, encoding='utf-8')
    (output / 'report.html').write_text(document, encoding='utf-8')
    print('Open output/report.html in your browser. No server or internet needed.')


if __name__ == '__main__':
    main()
