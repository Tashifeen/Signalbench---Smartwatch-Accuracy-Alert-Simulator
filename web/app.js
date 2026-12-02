'use strict';
const data = JSON.parse(document.getElementById('dataset').textContent);
const byId = id => document.getElementById(id);
const names = SignalModel.deviceNames;
const activityNames = {rest:'Resting', walk:'Walking', run:'Running', cycle:'Cycling', weights:'Weight training', row:'Rowing', swim:'Swimming', elliptical:'Elliptical', hike:'Hiking', intervals:'Interval running', squat:'Squats', curl:'Biceps curls'};
const stageName = stage => stage.startsWith('stage_') ? `Treadmill stage ${stage.slice(6)}` : stage === 'rest' ? 'Rest' : 'Recovery';
const people = [...new Set(data.observations.map(row => row.participant))].sort();
people.forEach(id => byId('participant').add(new Option(`Participant ${Number(id.slice(1))}`, id)));
byId('participant').value = 'P04';
let mode = 'simulation';
let seed = 42;
let position = 0;
let playing = false;
let previousFrame = 0;
let simulation;
let rows = [];
let lastRenderedSecond = -1;
let comparisonBase = null;
let savedActivity = 'walk';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function settings() {
    return {
        watch: byId('watch').value, activity: byId('activity').value,
        target: Number(byId('target').value), fit: byId('fit').value,
        environment: byId('environment').value,
        temperature: Number(byId('temperature').value), humidity: Number(byId('humidity').value),
        sweat: byId('sweat').value, signal: byId('signal').value,
        placement: byId('placement').value, clothing: byId('clothing').value, seed
    };
}
function value(number) { return number === null || number === undefined ? '—' : Math.round(number).toString(); }
function currentRow() { return rows[Math.min(rows.length - 1, Math.floor(position))]; }
function pause() {
    playing = false;
    byId('play').textContent = 'Play';
}
function setMode(next) {
    if (mode === 'simulation') savedActivity = byId('activity').value;
    mode = next;
    if (mode === 'recorded') comparisonBase = null;
    const recorded = mode === 'recorded';
    byId('simMode').setAttribute('aria-pressed', String(!recorded));
    byId('recordMode').setAttribute('aria-pressed', String(recorded));
    byId('simControls').hidden = recorded;
    byId('recordControls').hidden = !recorded;
    byId('activity').disabled = recorded;
    byId('newSeed').hidden = recorded;
    for (const option of byId('watch').options) option.disabled = recorded && !['fitbit','xiaomi'].includes(option.value);
    if (recorded && !['fitbit','xiaomi'].includes(byId('watch').value)) byId('watch').value = 'fitbit';
    if (recorded) {
        byId('activity').innerHTML = '<option value="treadmill">Treadmill test · recorded phases</option>';
    } else {
        byId('activity').innerHTML = Object.entries(activityNames).map(([id, label]) => `<option value="${id}">${label}</option>`).join('');
        byId('activity').value = savedActivity;
    }
    rebuild();
}
function rebuild() {
    pause();
    position = 0;
    plotHover = null;
    const s = settings();
    byId('targetValue').textContent = `${s.target} BPM`;
    if (mode === 'simulation') {
        simulation = SignalModel.simulate(s, data.observations, comparisonBase?.rows);
        rows = simulation.rows;
    } else {
        rows = data.observations.filter(row => row.participant === byId('participant').value &&
            (byId('stage').value === 'all' || row.stage === byId('stage').value)).map(row => ({
                ...row, reference:row.ecg, reading:row[s.watch], phase:row.stage,
                lower:null, upper:null, centre:null
            }));
    }
    refreshAlerts();
    byId('scrub').max = Math.max(0, rows.length - 1);
    byId('play').disabled = rows.length < 2;
    byId('scrub').disabled = !rows.length;
    byId('export').disabled = !rows.length;
    byId('target').disabled = s.activity === 'rest' || !!comparisonBase;
    byId('newSeed').disabled = !!comparisonBase;
    byId('pinScenario').disabled = mode === 'recorded';
    byId('saveScenario').disabled = mode === 'recorded';
    byId('exerciseJump').disabled = !rows.some(row => row.phase === 'exercise' || row.phase.startsWith('stage_'));
    render();
    renderExplanation();
    renderScenarioSummary();
    renderComparison();
}
function render() {
    const row = currentRow();
    const recorded = mode === 'recorded';
    const s = settings();
    byId('scrub').value = Math.floor(position);
    byId('reading').textContent = value(row?.reading);
    byId('reference').textContent = value(row?.reference);
    byId('readingTitle').textContent = recorded ? 'Recorded watch reading' : simulation.empirical ? 'Simulated watch output' : 'Generic simulated output';
    byId('referenceTitle').textContent = recorded ? 'Recorded ECG-derived reference' : 'Underlying synthetic heart rate';
    byId('rangeTitle').textContent = recorded ? 'Prediction range' : 'Illustrative model range';
    byId('range').textContent = recorded ? 'Not applicable' : row ? `${value(row.lower)}–${value(row.upper)} BPM` : '—';
    byId('rangeNote').textContent = recorded ? 'These are observed values, not model predictions.' : simulation.empirical ?
        'Pooled residual percentiles. Not a validated conditional 90% interval.' : 'Assumed range. No validated probability or device-specific prediction.';
    byId('evidence').textContent = recorded ? 'Recorded · treadmill study' : simulation.empirical ?
        (row?.status === 'extrapolated' ? 'Modelled · outside calibration HR range' : 'Modelled · treadmill residuals') : 'Exploratory · assumed effects';
    if (!recorded && s.clothing === 'under') byId('evidence').textContent = 'Unsupported wear setup · demonstration only';
    byId('phaseLabel').textContent = row ? (recorded ? stageName(row.phase) : `${activityNames[s.activity]} / ${row.phase}`) : 'No observations in this phase';
    byId('time').textContent = recorded ? (rows.length ? `${Math.floor(position)+1} / ${rows.length} points` : 'No data') : `${Math.floor(position)} / 180 s`;
    byId('timelineNote').textContent = recorded ?
        'Original observation order; approximately one reading per minute, without exact timestamps. Each playback second reveals one observation. Animation illustrates treadmill activity, not measured gait. Gaps are not interpolated.' :
        `${comparisonBase ? 'Comparison reference trace locked. ' : ''}Synthetic 180-second scenario. The band describes possible watch output under the model; it is not uncertainty in the known synthetic reference. Orange steps are one repeatable simulated run. No raw PPG waveform is generated.`;
    renderScene();
    renderPlot();
    renderAlertState();
}
function renderExplanation() {
    const s = settings();
    const recorded = mode === 'recorded';
    const device = names[s.watch];
    byId('whySources').innerHTML = recorded || simulation.empirical ? '<a href="https://doi.org/10.3390/s22010060">Original study</a> · <a href="https://doi.org/10.5281/zenodo.5075267">Paired data</a>. Residual pooling, the participant split and generated timing are our modelling choices.' : 'Numerical rules are project assumptions (web/model.js). Referenced mechanisms and their limits are listed for each variable below.';
    const appearanceOnly = !['fitbit','xiaomi','generic'].includes(s.watch);
    const profile = WatchCatalog[s.watch];
    byId('deviceName').textContent = profile.name;
    byId('deviceSensing').textContent = profile.sensing;
    byId('deviceSpecs').textContent = profile.specs;
    byId('deviceLimit').textContent = profile.limit;
    byId('deviceSource').hidden = !profile.source;
    byId('deviceSource').href = profile.source || '#';
    byId('deviceSummary').textContent = recorded ? 'This session replays measured watch/reference pairs.' : simulation.empirical ? 'This session adds pooled measured errors to a synthetic heart-rate trajectory. Its percentile band is not a validated conditional prediction interval.' : 'This session uses the generic assumed range. Product specifications and study results above do not calibrate these numbers.';
    byId('watchHelp').textContent = recorded ? 'Only these two devices are present in this study. The graph follows the selected watch.' :
        appearanceOnly ? 'Product facts below; readings use the generic assumed model. Changing between these watches does not change numerical accuracy.' :
        s.watch === 'generic' ? 'Unbranded illustration with an exploratory output model.' : 'Treadmill residuals are available for stable rest/walk/run scenarios. Other conditions switch to a generic exploratory model.';
    byId('seedLabel').textContent = recorded ? 'Recorded person' : 'Repeatable seed';
    byId('seedValue').textContent = recorded ? `Participant ${Number(byId('participant').value.slice(1))}` : String(seed);
    if (recorded) {
        byId('whyTitle').textContent = `${device}, as recorded in the study.`;
        byId('why').textContent = 'The selected person’s ECG-derived reference and watch readings are replayed without adding intermediate values. The phase selector follows the treadmill protocol. A missing reading means no value was recorded; it does not establish a sensor failure.';
        byId('support').textContent = 'Measured · one study';
        byId('validation').textContent = 'Summary below uses the C++ analyzer’s available-reading result for the entire selected phase. Use the detailed study report for matched-device comparisons.';
        const group = data.groups.find(g => g.participant === byId('participant').value && g.stage === byId('stage').value && g.mode === 'available');
        const metrics = group?.[s.watch];
        byId('mae').textContent = metrics?.mae == null ? 'No recorded pairs' : `${metrics.mae.toFixed(1)} BPM · recorded`;
        byId('coverage').textContent = metrics ? `${metrics.paired} / ${metrics.rows} source rows` : 'No recorded pairs';
    } else {
        byId('whyTitle').textContent = simulation.empirical ? 'A real error distribution, in a synthetic exercise.' : 'A controlled experiment with explicit assumptions.';
        byId('why').textContent = simulation.empirical ?
            `${device} errors from odd-numbered study participants are added to the chosen heart-rate profile. The range uses their 5th–95th residual percentiles. All treadmill exercise stages are pooled, so walking and running share the same error model; their animation differs. This is not a calibrated prediction for a new person. ${s.environment === 'rain' ? 'Rain changes appearance only.' : 'Indoor/outdoor changes appearance only.'}` :
            `The known heart-rate profile is combined with assumed output disturbances: activity during the exercise phase, intermittent contact when loose, the separately selected weak-signal and sweat disturbances. Air temperature and humidity are context only. The size of these effects is not calibrated to people, weather or brands. ${appearanceOnly ? device + ' changes appearance only; the numbers belong to the generic model.' : 'These numbers are generic, not a measured accuracy result for ' + device + '.'} Rain and person appearance do not alter the numbers.`;
        byId('support').textContent = simulation.empirical ? 'Limited · pooled treadmill residuals' : 'Exploratory · uncalibrated';
        byId('validation').textContent = simulation.empirical ? ['rest','exercise','recovery'].map(phase => {
            const p = simulation.pools[phase];
            return `${phase}: ${p.testRows} held-out rows / ${p.testPeople} people, ${p.coverage === null ? 'no' : (p.coverage*100).toFixed(0)+'%'} interval coverage`;
        }).join(' · ') + '. This is a descriptive even-participant check, not coverage validation for the selected scenario.' :
            'Engineering assumptions: base ±3 BPM plus the selected motion contribution (listed below); loose fit +9, weak signal +5, sweat +6. Loose/sweaty settings assume missing-output probabilities of 12%/8% per simulated second. Temperature/humidity add no numerical effect. See web/model.js; these are not research findings.';
        const available = rows.filter(row => row.reading !== null);
        const mae = available.reduce((sum, row) => sum + Math.abs(row.reading-row.reference), 0) / Math.max(1, available.length);
        byId('mae').textContent = `${mae.toFixed(1)} BPM · synthetic run`;
        byId('coverage').textContent = `${available.length} / ${rows.length} synthetic samples`;
    }
}

// A small articulated drawing keeps motion and watch placement tied together.
function renderScene() {
    const row = currentRow();
    const s = settings();
    const recorded = mode === 'recorded';
    let activity = recorded ? (row?.phase?.startsWith('stage_') ? 'walk' : 'rest') :
        row?.phase === 'exercise' ? s.activity : 'rest';
    const t = reducedMotion ? 0 : position;
    const running = ['run','intervals'].includes(activity);
    const cadence = running ? 10 : ['walk','hike'].includes(activity) ? 6 : 4;
    const swing = Math.sin(t * cadence);
    const skin = byId('skin').value;
    const thickness = {slim:26, medium:34, broad:47}[byId('build').value];
    const environment = recorded ? 'indoor' : s.environment;
    const outdoor = environment !== 'indoor';
    const background = environment === 'cold' ? '#e2ebec' : outdoor ? '#e8ecdf' : '#eeeee7';
    let svg = `<rect x="0" y="0" width="900" height="430" fill="${background}"/>`;
    svg += '<path d="M45 367H855" stroke="#a6aea3"/><ellipse cx="440" cy="370" rx="115" ry="12" fill="#ced4c6"/>';
    if (outdoor) svg += '<path d="M0 315Q120 255 260 315T540 300T900 305V365H0Z" fill="#d8e0d0"/><path d="M735 335V175M735 190l-35 45m35-20 42 30" stroke="#b8c5b3" stroke-width="7"/>';
    else svg += '<path d="M80 90H240V270H80ZM160 90V270M80 180H240" fill="none" stroke="#d9ddd3" stroke-width="3"/><path d="M730 90V325M725 90H785" stroke="#d9ddd3" stroke-width="3"/>';
    if (environment === 'rain') for (let i=0;i<45;i++) {
        const x = (i * 113) % 880;
        const y = (i * 61 + t * 80) % 340;
        svg += `<path d="M${x} ${y}l-5 15" stroke="#93adb7" opacity=".6"/>`;
    }
    if (environment === 'cold') svg += '<text x="40" y="45" fill="#647d86" font-size="12">COLD SCENE / assumed weak-signal effect</text>';
    if (!recorded && s.sweat === 'wet') svg += '<text x="40" y="45" fill="#7a7460" font-size="12">SWEAT / assumed contact disturbance</text>';
    const bob = activity === 'run' ? Math.abs(swing)*8 : activity === 'walk' ? Math.abs(swing)*3 : 0;
    let hip = [440,265-bob], shoulder = [435,166-bob], head = [433,125-bob];
    let elbow, wrist, knee1, foot1, knee2, foot2;
    if (activity === 'cycle') {
        hip=[430,256]; shoulder=[474,175]; head=[493,137];
        elbow=[507,205]; wrist=[540,206];
        const pedal=[476+28*Math.cos(t*5),310+28*Math.sin(t*5)];
        knee1=[490,258]; foot1=pedal; knee2=[430,292]; foot2=[952-pedal[0],620-pedal[1]];
        svg += '<g fill="none" stroke="#87978b" stroke-width="6"><circle cx="365" cy="324" r="44"/><circle cx="565" cy="324" r="44"/><path d="M365 324l65-72 46 58H365m65-72 105-5 30 91m-89-14 59-77 5-27h20M412 252h35"/></g>';
    } else {
        const stride = running ? 62 : ['walk','hike','elliptical'].includes(activity) ? 38 : 0;
        knee1=[440+stride*swing*.6,310-bob]; foot1=[440+stride*swing,362-Math.max(0,-swing)*stride*.35];
        knee2=[440-stride*swing*.6,310-bob]; foot2=[440-stride*swing,362-Math.max(0,swing)*stride*.35];
        elbow=[480+stride*swing*.25,214-bob]; wrist=[494+stride*swing*.5,255-bob];
        if (running) { elbow=[471+stride*swing*.3,210-bob]; wrist=[510+stride*swing*.3,181-bob]; }
        if (['weights','curl'].includes(activity)) { elbow=[481,218]; wrist=[505,239-65*(swing+1)/2]; }
    }
    if (activity === 'row') {
        const reach=(swing+1)/2;
        hip=[412,280]; shoulder=[418+35*reach,198]; head=[420+35*reach,157];
        elbow=[470+40*reach,225]; wrist=[480+70*reach,240];
        knee1=[465,278]; foot1=[535,330]; knee2=[451,295]; foot2=[520,335];
        svg+='<path d="M350 345H580M400 290h40M550 240v105" stroke="#87978b" stroke-width="8" fill="none"/>';
        svg+=`<path d="M${wrist[0]} ${wrist[1]}L550 240" stroke="#596b60" stroke-width="3"/>`;
    }
    if (activity === 'squat') {
        const down=25*(swing+1);
        hip=[420,252+down]; shoulder=[447,156+down]; head=[447,115+down];
        elbow=[490,180+down]; wrist=[525,180+down];
        knee1=[480,310]; knee2=[400,310]; foot1=[475,365]; foot2=[390,365];
    }
    if (activity === 'swim') {
        hip=[385,252]; shoulder=[485,245]; head=[525,240];
        elbow=[520,207+25*swing]; wrist=[565,222+35*swing];
        knee1=[335,245+12*swing]; foot1=[285,255+18*swing]; knee2=[340,263-12*swing]; foot2=[290,267-18*swing];
        svg+='<rect x="50" y="275" width="800" height="85" fill="#c7dde4"/><path d="M50 275q25-12 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0" stroke="#719cae" fill="none"/>';
    }
    if (activity === 'elliptical') svg+='<path d="M350 380H550M395 355l-20-160m110 160 40-160M380 195h25m100 0h25" fill="none" stroke="#87978b" stroke-width="7"/>';
    if (activity === 'hike') svg+=`<path d="M${wrist[0]} ${wrist[1]}L540 370" stroke="#74634d" stroke-width="4"/><rect x="${shoulder[0]-42}" y="${shoulder[1]+5}" width="28" height="65" rx="8" fill="#a58551"/>`;
    const line=(points,colour,width)=>`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    svg += line([hip,knee2,foot2],'#71837a',thickness*.58);
    svg += line([shoulder,[405,220-bob],[391,254-bob]],skin,thickness*.36);
    svg += line([hip,knee1,foot1],'#344d43',thickness*.65);
    svg += line([[foot1[0]-7,foot1[1]],[foot1[0]+20,foot1[1]]],'#29312c',10);
    svg += line([[foot2[0]-7,foot2[1]],[foot2[0]+20,foot2[1]]],'#536259',10);
    svg += line([hip,shoulder],'#476c5a',thickness*1.65);
    svg += line([shoulder,head],skin,17);
    svg += `<ellipse cx="${head[0]}" cy="${head[1]}" rx="22" ry="27" fill="${skin}"/><path d="M${head[0]-22} ${head[1]-4}q-4-35 26-27q23 5 19 23q-22-18-45 4" fill="#39362e"/><circle cx="${head[0]+13}" cy="${head[1]}" r="2" fill="#39362e"/>`;
    svg += line([shoulder,elbow,wrist],skin,thickness*.42);
    if (['weights','curl'].includes(activity)) svg += `<path d="M${wrist[0]-21} ${wrist[1]}h43" stroke="#303831" stroke-width="7"/><path d="M${wrist[0]-21} ${wrist[1]-12}v24m43-24v24" stroke="#303831" stroke-width="10"/>`;
    const watchScale = Number(byId('wrist').value)/100;
    const watchPoint = [elbow[0] + .78*(wrist[0]-elbow[0]), elbow[1] + .78*(wrist[1]-elbow[1])];
    svg += `<circle cx="${wrist[0]+3}" cy="${wrist[1]}" r="${thickness*.24}" fill="${skin}"/>`;
    const round = WatchCatalog[s.watch].shape === 'round';
    const narrow = WatchCatalog[s.watch].shape === 'band';
    svg += `<g transform="translate(${watchPoint[0]} ${watchPoint[1]}) scale(${watchScale})"><rect x="-6" y="-17" width="12" height="34" rx="3" fill="${s.watch==='xiaomi'?'#38384d':'#252c29'}"/>`;
    svg += round ? '<circle r="12" fill="#18211e" stroke="#73877b" stroke-width="3"/>' : `<rect x="-${narrow?7:10}" y="-12" width="${narrow?14:20}" height="24" rx="${narrow?7:4}" fill="#18211e" stroke="#73877b" stroke-width="2"/>`;
    svg += `<text y="3" text-anchor="middle" fill="#d6edcf" font-size="7">${value(row?.reading)}</text></g>`;
    if (!recorded && s.sweat === 'wet') svg += `<path d="M${head[0]+25} ${head[1]+4}q-6 9 0 9q6 0 0-9" fill="#6e9aab"/>`;
    svg += `<path d="M${watchPoint[0]+10} ${watchPoint[1]}L625 150H805" fill="none" stroke="#ba4c28"/><circle cx="${watchPoint[0]+10}" cy="${watchPoint[1]}" r="3" fill="#ba4c28"/>`;
    svg += `<text x="637" y="112" fill="#86523d" font-size="11">${recorded?names[s.watch]:simulation.empirical?names[s.watch]:'GENERIC MODEL OUTPUT'}</text><text x="637" y="141" fill="#ba4c28" font-size="25">${value(row?.reading)} <tspan font-size="11">BPM</tspan></text>`;
    const alertPoint=alertResult?.points[Math.floor(position)];
    if(alertPoint?.watch===true) svg+='<text x="637" y="174" fill="#ba4c28" font-size="11">WATCH RULE ACTIVE · SIMULATED</text>';
    else if(alertPoint?.status==='unknown') svg+='<text x="637" y="174" fill="#665b88" font-size="11">WINDOW DATA MISSING</text>';
    svg += `<path d="M${shoulder[0]} ${shoulder[1]+25}L300 110H100" fill="none" stroke="#277361"/><text x="100" y="71" fill="#277361" font-size="11">${recorded?'ECG REFERENCE':'SYNTHETIC REFERENCE'}</text><text x="100" y="101" fill="#277361" font-size="25">${value(row?.reference)} <tspan font-size="11">BPM</tspan></text>`;
    svg += `<text x="35" y="410" fill="#727d70" font-size="10">ILLUSTRATIVE MOVEMENT · ${recorded?'NOT RECORDED VIDEO':'APPEARANCE DOES NOT CHANGE PHYSIOLOGY'}</text>`;
    if (!row) svg += '<rect x="230" y="160" width="440" height="85" fill="#f4f2ed"/><text x="450" y="205" text-anchor="middle" font-size="17">No observations — choose another phase.</text>';
    byId('scene').innerHTML = svg;
}
function renderPlot() {
    const recorded = mode === 'recorded';
    const left=45, right=1070, top=12, bottom=175;
    const values=rows.flatMap(row => [row.reference,row.reading,row.lower,row.upper]).filter(n=>n!==null && n!==undefined);
    if(alertResult)values.push(alertResult.rule.threshold);
    const low=Math.min(40,Math.floor(Math.min(...values,40)/20)*20);
    const high=Math.max(180,Math.ceil(Math.max(...values,180)/20)*20);
    const x=i=>left+i/Math.max(1,rows.length-1)*(right-left);
    const y=n=>bottom-(n-low)/(high-low)*(bottom-top);
    let svg='';
    for(let bpm=low;bpm<=high;bpm+=40) svg+=`<path d="M${left} ${y(bpm)}H${right}" stroke="#dadcd3"/><text x="4" y="${y(bpm)+4}" fill="#697267" font-size="10">${bpm}</text>`;
    const visible=rows;
    if (!recorded && visible.length) {
        const upper=visible.map((r,i)=>`${x(i)},${y(r.upper)}`).join(' ');
        const lower=visible.map((r,i)=>`${x(i)},${y(r.lower)}`).reverse().join(' ');
        svg+=`<polygon points="${upper} ${lower}" fill="#ba4c28" opacity=".12"/>`;
    }
    for(const [field,colour] of [['reference','#277361'],['reading','#ba4c28']]) {
        if(recorded) visible.forEach((row,i)=>{
            if(row[field]!==null) svg+=`<circle cx="${x(i)}" cy="${y(row[field])}" r="4" fill="${colour}"><title>${field}: ${row[field]} BPM; source observation ${row.index}</title></circle>`;
        });
        else {
            let path='', previous=null;
            visible.forEach((row,i)=>{
                if(row[field]===null){previous=null;return;}
                path+=previous===null?`M${x(i)} ${y(row[field])}`:field==='reading'?`H${x(i)}V${y(row[field])}`:`L${x(i)} ${y(row[field])}`;
                previous=row;
            });
            svg+=`<path d="${path}" fill="none" stroke="${colour}" stroke-width="2"/>`;
        }
    }
    for(let step=0;step<=6;step++) {
        const i=Math.round((rows.length-1)*step/6);
        if(i<0)continue;
        svg+=`<text x="${x(i)}" y="202" text-anchor="middle" fill="#697267" font-size="10">${recorded ? (rows[i]?.index ?? '') : i+'s'}</text>`;
    }
    if(alertResult) {
        const thresholdY=y(alertResult.rule.threshold);
        svg+=`<path d="M${left} ${thresholdY}H${right}" stroke="#665b88" stroke-dasharray="7 5"/><text x="${right}" y="${thresholdY-5}" text-anchor="end" fill="#665b88" font-size="10">Rule &gt; ${alertResult.rule.threshold} BPM / ${alertResult.rule.duration}s</text>`;
        for(const [events,colour,offset] of [[alertResult.watchEpisodes,'#ba4c28',0],[alertResult.referenceEpisodes,'#277361',9]]) {
            for(const event of events) svg+=`<path d="M${x(event.start)-4} ${top+offset}l8 0 -4 7Z" fill="${colour}"/>`;
        }
    }
    if(plotHover!==null && rows.length) {
        svg+=`<path d="M${x(plotHover)} ${top}V${bottom}" stroke="#665b88" stroke-dasharray="2 3"/>`;
        for(const field of ['reference','reading'])if(Number.isFinite(rows[plotHover][field]))svg+=`<circle cx="${x(plotHover)}" cy="${y(rows[plotHover][field])}" r="4" fill="${field==='reference'?'#277361':'#ba4c28'}"/>`;
    }
    if(rows.length) svg+=`<path d="M${x(position)} ${top}V${bottom}" stroke="#727d70" stroke-dasharray="3 4"/>`;
    byId('plot').innerHTML=svg;
    inspectPlot(plotHover===null?Math.floor(position):plotHover);
}
function frame(now) {
    const elapsed = previousFrame ? Math.min((now-previousFrame)/1000,.15) : 0;
    previousFrame=now;
    if(playing) {
        position=Math.min(rows.length-1,position+elapsed*Number(byId('speed').value));
        if(Math.floor(position)!==lastRenderedSecond) {
            render(); lastRenderedSecond=Math.floor(position);
        } else renderScene();
        if(position>=rows.length-1) pause();
    }
    requestAnimationFrame(frame);
}
byId('simMode').onclick=()=>setMode('simulation');
byId('recordMode').onclick=()=>setMode('recorded');
for(const id of ['activity','watch','fit','environment','participant','stage']) byId(id).onchange=rebuild;
byId('target').oninput=rebuild;
for(const id of ['skin','build','wrist']) byId(id).oninput=()=>{renderScene();renderScenarioSummary();renderComparison();};
for(const id of ['sweat','signal','placement','clothing']) byId(id).onchange=rebuild;
for(const id of ['temperature','humidity']) byId(id).onchange=()=>{
 const el=byId(id); const lo=id==='temperature'?-10:0, hi=id==='temperature'?45:100;
 el.value=Math.min(hi,Math.max(lo,Number.isFinite(Number(el.value))?Number(el.value):lo));rebuild();
};
byId('play').onclick=()=>{
    if(playing){pause();return;}
    if(position>=rows.length-1)position=0;
    playing=true; byId('play').textContent='Pause';
};
byId('reset').onclick=()=>{pause();position=0;render();};
byId('exerciseJump').onclick=()=>{
    pause();
    position=mode==='simulation'?70:Math.max(0,rows.findIndex(row=>row.phase.startsWith('stage_')));
    render();
};
byId('scrub').oninput=()=>{pause();position=Number(byId('scrub').value);render();};
byId('newSeed').onclick=()=>{seed++;rebuild();};
byId('export').onclick=()=>{
    const payload={
        version:'0.6', mode,
        alertExperiment: {rule:alertRule(),result:alertResult,unavailableReason:alertResult?null:byId('alertUnavailable').textContent},
        explanation: scenarioNotes(),
        references: ScenarioSources,
        comparison: comparisonBase ? {baseline:comparisonBase, note:'Current rows use the baseline reference trace and seed; model family may differ.'} : null,
        watchProfile: WatchCatalog[byId('watch').value],
        evidenceNote: 'Only original Charge 4 / Mi Band 5 residuals are fitted. Other products share generic assumptions. Published study findings are separate from simulated output.', settings:mode==='simulation'?settings():{
            watch:byId('watch').value,participant:byId('participant').value,stage:byId('stage').value
        },
        model:mode==='recorded'?'Original study observations':simulation.empirical?'Pooled residual model; conditional coverage unvalidated':'Generic exploratory assumptions',
        scope:'Full selected session, including points not yet played',
        source:'https://doi.org/10.5281/zenodo.5075267',
        appearance:{build:byId('build').value,skin:byId('skin').value,wristScale:Number(byId('wrist').value)},
        rows
    };
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='signalbench-session.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
};
setupScenarios();
setupAlertUI();
rebuild();
requestAnimationFrame(frame);
