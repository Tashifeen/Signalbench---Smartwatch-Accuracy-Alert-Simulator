let alertResult=null;
let plotHover=null;
function alertRule() {
    return {threshold:Number(byId('alertThreshold').value),duration:Number(byId('alertDuration').value),scope:byId('alertScope').value};
}
function restoreAlertRule(rule) {
    byId('alertThreshold').value=Math.min(220,Math.max(80,Number(rule?.threshold)||120));
    byId('alertDuration').value=Math.min(60,Math.max(0,Math.round(Number(rule?.duration) || 0)));
    byId('alertScope').value=['all','exercise','rest'].includes(rule?.scope)?rule.scope:'all';
}
function refreshAlerts() {
    const supported=mode==='simulation' && settings().clothing!=='under';
    for(const id of ['alertThreshold','alertDuration','alertScope'])byId(id).disabled=!supported;
    alertResult=supported?AlertModel.evaluate(rows,alertRule()):null;
    byId('alertResults').hidden=!supported;
    byId('alertUnavailable').hidden=supported;
    byId('alertUnavailable').textContent=mode==='recorded'?'Duration and delay cannot be evaluated: these recorded observations do not have exact timestamps. Graph inspection still shows the original values.':'Alert experiment unavailable: fabric between skin and sensor is an unsupported measurement setup.';
    if(!supported){byId('alertEvents').innerHTML='';return;}
    const c=alertResult.counts,known=c.both+c.missed+c.false+c.neither;
    byId('alertMetrics').innerHTML=[['Both rules active',c.both],['Watch only · false-positive points',c.false],['Reference only · missed-positive points',c.missed],['Neither rule active',c.neither],['Unknown · missing window data',c.unknown],['Pending / outside selected phase',c.pending+c.outside]].map(([label,n])=>`<div><span>${label}</span><strong>${n}</strong></div>`).join('');
    byId('alertDenominator').textContent=`Full session: ${known} comparable sample points; ${c.unknown} unknown; ${c.pending} pending; ${c.outside} outside scope. Points are one second apart, not independent trials. No disease sensitivity/specificity is claimed.`;
    byId('alertEvents').innerHTML=alertResult.referenceEpisodes.length?alertResult.referenceEpisodes.map(event=>`<tr><td><button data-alert-index="${event.start}">${rows[event.start].second}–${rows[event.end].second} s</button></td><td>${event.outcome}</td><td>${event.delay===null?'Not measurable':event.delay+' s'}</td></tr>`).join(''):'<tr><td colspan="3">No reference episodes qualified. This session cannot demonstrate event detection.</td></tr>';
    const b=comparisonBase && comparisonBase.settings.clothing!=='under'?AlertModel.evaluate(comparisonBase.rows,alertRule()):null;
    byId('alertComparison').textContent=b?`Pinned → current, re-evaluated with the same current rule: false-positive points ${b.counts.false} → ${c.false}; missed-positive points ${b.counts.missed} → ${c.missed}; unknown points ${b.counts.unknown} → ${c.unknown}. ${comparisonBase.empirical!==simulation.empirical?'Model families differ; no causal or brand-ranking conclusion.':'Synthetic scenario results only.'}`:comparisonBase?'Pinned setup has fabric under the sensor; alert comparison is unsupported.':'';
}
const alertLabels={both:'Both rules active',false:'Watch-only alert',missed:'Reference-only alert',neither:'Neither rule active',unknown:'Insufficient data',pending:'Duration window pending',outside:'Outside selected phase'};
function renderAlertState() {
    const p=alertResult?.points[Math.floor(position)];
    byId('alertState').textContent=p?`${alertLabels[p.status]} · ${Math.floor(position)} s`:'Alert experiment unavailable';
    byId('alertState').setAttribute('data-state',p?.status||'unknown');
    byId('alertMessage').textContent=!p?'No alert conclusion is available for this data/setup.':p.status==='false'?'Simulated watch notification: the watch qualifies, but the reference does not. False positive relative to this rule; not a health diagnosis.':p.status==='both'?'Simulated watch notification: both traces qualify under the chosen experimental rule. This does not establish medical danger.':p.status==='missed'?'The reference qualifies, but the watch does not. No watch notification at this point.':p.status==='unknown'?'A reading is missing within the required window. We do not count this as a negative result.':p.status==='pending'?'Waiting for a full duration window in the selected phase.':p.status==='outside'?'This phase is not evaluated by the selected rule.':'Neither trace currently meets the full rule. This is not a health clearance.';
}
function inspectPlot(index) {
    const row=rows[index];
    if(!row){byId('plotInspection').textContent='No observations to inspect.';return;}
    const number=n=>Number.isFinite(n)?n.toFixed(1):'Missing';
    const stamp=mode==='recorded'?`Source observation ${row.index} · ${stageName(row.phase)}`:`${row.second} s · ${row.phase}`;
    const error=Number.isFinite(row.reading)?`${(row.reading-row.reference).toFixed(1)} BPM`:'Not available';
    const range=mode==='recorded'?'Not applicable':`${number(row.lower)}–${number(row.upper)} BPM`;
    const p=alertResult?.points[index];
    byId('plotInspection').textContent=`${plotHover===null?'Selected':'Hover'}: ${stamp} | Watch ${number(row.reading)} BPM | Reference ${number(row.reference)} BPM | Signed error ${error} | Model range ${range}${p?' | '+alertLabels[p.status]:''}`;
}
function indexFromPlotX(x,count) {
    return count?Math.max(0,Math.min(count-1,Math.round((x-45)/(1070-45)*(count-1)))):null;
}
function eventPlotIndex(event) {
    const plot=byId('plot');
    const matrix=plot.getScreenCTM?.();
    let x;
    if(matrix && plot.createSVGPoint) {
        const point=plot.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
        x=point.matrixTransform(matrix.inverse()).x;
    } else {
        const bounds=plot.getBoundingClientRect();x=(event.clientX-bounds.left)/bounds.width*1100;
    }
    return indexFromPlotX(x,rows.length);
}
function selectPlotIndex(index) {
    if(index===null || !rows.length)return;
    pause();plotHover=null;position=Math.max(0,Math.min(rows.length-1,index));render();
}
function setupAlertUI() {
    for(const id of ['alertThreshold','alertDuration','alertScope'])byId(id).onchange=()=>{
        restoreAlertRule(alertRule());refreshAlerts();render();renderScenarioSummary();
    };
    byId('plot').onpointermove=event=>{plotHover=eventPlotIndex(event);renderPlot();};
    byId('plot').onpointerleave=()=>{plotHover=null;renderPlot();};
    byId('plot').onclick=event=>selectPlotIndex(eventPlotIndex(event));
    byId('plot').onkeydown=event=>{
        const next={ArrowLeft:Math.floor(position)-1,ArrowRight:Math.floor(position)+1,Home:0,End:rows.length-1}[event.key];
        if(next!==undefined){event.preventDefault();selectPlotIndex(next);}
    };
    byId('alertEvents').onclick=event=>{
        const button=event.target.closest?.('button[data-alert-index]');
        if(button)selectPlotIndex(Number(button.dataset.alertIndex));
    };
}
