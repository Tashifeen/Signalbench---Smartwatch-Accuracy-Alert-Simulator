'use strict';
const data = JSON.parse(document.getElementById('dataset').textContent);
const $ = id => document.getElementById(id);
const names = {rest:'Rest', recovery:'Recovery'};
for (let n = 1; n <= 6; n++) names[`stage_${n}`] = `Treadmill stage ${n}`;
const people = [...new Set(data.observations.map(row => row.participant))].sort();
for (const person of people) $('participant').add(new Option(person, person));
$('participant').value = people.includes('P04') ? 'P04' : people[0];
let selection = [], cursor = 0, timer = null;
const format = (value, digits=1) => value === null || value === undefined ? '—' : value.toFixed(digits);
const colours = {ecg:'#087e83', fitbit:'#d4593d', xiaomi:'#486ac8'};

function pause() {
    clearInterval(timer);
    timer = null;
    $('play').textContent = 'Play';
}
function refreshSelection() {
    pause();
    selection = data.observations.filter(row => row.participant === $('participant').value &&
        ($('stage').value === 'all' || row.stage === $('stage').value));
    cursor = 0;
    $('scrub').max = Math.max(0, selection.length - 1);
    render();
    renderMetrics();
    $('rows').innerHTML = selection.map(row => `<tr><td>${row.index}</td><td>${names[row.stage]}</td><td>${row.ecg}</td><td>${row.fitbit ?? '—'}</td><td>${row.xiaomi ?? '—'}</td><td>${row.source_row}</td></tr>`).join('');
}
function renderMetrics() {
    const participant = $('scope').value === 'all' ? 'all' : $('participant').value;
    const group = data.groups.find(g => g.participant === participant && g.stage === $('stage').value && g.mode === $('mode').value);
    $('metric-scope').textContent = `${participant === 'all' ? 'Whole study' : participant} · ${$('stage').selectedOptions[0].text} · ${$('mode').selectedOptions[0].text}`;
    $('metrics').innerHTML = ['fitbit','xiaomi'].map(device => {
        const m = group[device];
        return `<tr><td>${device === 'fitbit' ? 'Fitbit Charge 4' : 'Xiaomi Mi Band 5'}</td><td>${m.paired} / ${m.rows}</td><td>${m.participants}</td><td>${format(m.mae)} BPM</td><td>${format(m.bias)} BPM</td><td>${format(m.mape)}%</td><td>${m.large_error_fraction === null ? '—' : format(m.large_error_fraction * 100) + '%'}</td><td>${format(m.participant_mean_mae)} BPM</td></tr>`;
    }).join('');
    $('availability').textContent = $('mode').value === 'matched' ?
        'Matched mode includes only rows containing both watches and ECG. This makes the comparison use identical observations; it does not demonstrate complete data availability.' :
        'Available mode uses each device’s recorded pairs. Denominators include published rows without that device, including participants who did not wear Xiaomi. These fractions are not watch dropout rates.';
}
function render() {
    const row = selection[cursor];
    $('scrub').value = cursor;
    $('empty').hidden = Boolean(row);
    $('plot').style.display = row ? 'block' : 'none';
    for (const id of ['play','reset','scrub','worst','download']) $(id).disabled = !row;
    $('back').disabled = !row || cursor === 0;
    $('next').disabled = !row || cursor === selection.length - 1;
    $('position').textContent = row ? `${cursor + 1} / ${selection.length} readings · ${names[row.stage]}` : 'No recorded rows';
    for (const device of ['ecg','fitbit','xiaomi']) $(device).textContent = row ? format(row[device],0) : '—';
    for (const device of ['fitbit','xiaomi']) $(device+'-error').textContent = !row || row[device] === null ? 'Not recorded' : `${row[device]-row.ecg > 0 ? '+' : ''}${format(row[device]-row.ecg,0)} BPM versus ECG`;
    $('detail').innerHTML = row ? `<p><strong>${row.participant} · Observation ${row.index}</strong><br>${names[row.stage]} · Workbook row ${row.source_row}</p><p>Fitbit absolute error: <strong>${row.fitbit === null ? 'not recorded' : format(Math.abs(row.fitbit-row.ecg),0)+' BPM'}</strong><br>Xiaomi absolute error: <strong>${row.xiaomi === null ? 'not recorded' : format(Math.abs(row.xiaomi-row.ecg),0)+' BPM'}</strong></p>` : '<p>No data for this selection.</p>';
    if (!row) return;
    const left=55, right=1040, top=25, bottom=270;
    const minIndex=selection[0].index, maxIndex=selection[selection.length-1].index;
    const x = index => left + (index-minIndex)/Math.max(1,maxIndex-minIndex)*(right-left);
    const y = bpm => bottom - (bpm-40)/180*(bottom-top);
    let svg = '';
    for (const bpm of [40,80,120,160,200,220]) svg += `<path d="M${left} ${y(bpm)}H${right}" stroke="#e5eceb"/><text x="12" y="${y(bpm)+4}" font-size="12" fill="#597078">${bpm}</text>`;
    svg += '<text x="10" y="14" font-size="11" fill="#597078">BPM</text>';
    for (const r of selection) {
        svg += `<text x="${x(r.index)}" y="293" text-anchor="middle" font-size="11" fill="#597078">${r.index}</text>`;
    }
    svg += `<text x="550" y="316" text-anchor="middle" font-size="12" fill="#597078">Recorded observation number</text><path d="M${x(row.index)} ${top}V${bottom}" stroke="#b0c8c4" stroke-dasharray="4 5"/>`;
    for (const device of ['ecg','fitbit','xiaomi']) for (const r of selection.slice(0,cursor+1)) {
        if (r[device] === null) continue;
        const selected = r.index === row.index;
        svg += `<circle cx="${x(r.index)}" cy="${y(r[device])}" r="${selected ? 6 : 4}" fill="${colours[device]}" fill-opacity="${selected ? 1 : .65}" stroke="white"><title>${device}: ${r[device]} BPM; observation ${r.index}; ${names[r.stage]}</title></circle>`;
    }
    $('plot').innerHTML = svg;
}
$('participant').onchange = refreshSelection;
$('stage').onchange = refreshSelection;
$('mode').onchange = renderMetrics;
$('scope').onchange = renderMetrics;
$('play').onclick = () => {
    if (timer) { pause(); return; }
    if (cursor === selection.length-1) cursor=0;
    render();
    $('play').textContent = 'Pause';
    timer=setInterval(() => {
        if (cursor < selection.length-1) cursor++;
        render();
        if (cursor === selection.length-1) pause();
    }, Number($('speed').value));
};
$('speed').onchange = () => { if (timer) { pause(); $('play').click(); } };
$('scrub').oninput = () => { pause(); cursor=Number($('scrub').value); render(); };
$('back').onclick = () => { pause(); cursor=Math.max(0,cursor-1); render(); };
$('next').onclick = () => { pause(); cursor=Math.min(selection.length-1,cursor+1); render(); };
$('reset').onclick = () => { pause(); cursor=0; render(); };
$('worst').onclick = () => {
    pause();
    let worst=-1;
    selection.forEach((row,index) => {
        for (const device of ['fitbit','xiaomi']) if (row[device] !== null && Math.abs(row[device]-row.ecg)>worst) {
            worst=Math.abs(row[device]-row.ecg); cursor=index;
        }
    });
    render();
};
$('download').onclick = () => {
    const csv=['participant,observation,stage,ecg_bpm,fitbit_bpm,xiaomi_bpm,source_row',...selection.map(r=>[r.participant,r.index,r.stage,r.ecg,r.fitbit ?? '',r.xiaomi ?? '',r.source_row].join(','))].join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    const a=document.createElement('a'); a.href=url; a.download=`${$('participant').value}_${$('stage').value}.csv`; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
};
refreshSelection();
