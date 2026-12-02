/* Explanations distinguish published mechanisms from our demonstration rules. */
const ScenarioSources = {
    alerts: {title:'Google/Fitbit: real device HR notifications', url:'https://support.google.com/googlehealth/answer/14237938?hl=en'},
    apple: {title:'Apple: fit, movement and skin perfusion', url:'https://support.apple.com/en-us/105002'},
    huawei: {title:'Huawei: placement, motion and sensor cleanliness', url:'https://consumer.huawei.com/en/support/content/en-us00733859/'},
    humidity: {title:'NOAA: humidity and evaporation', url:'https://www.noaa.gov/jetstream/synoptic/heat-index'},
    swimming: {title:'Apple: heart-rate sensing technical paper (2024)', url:'https://www.apple.com/health/pdf/Heart_Rate_Calorimetry_Activity_on_Apple_Watch_November_2024.pdf'},
    climate: {title:'Ten-device climate validation study', url:'https://formative.jmir.org/2026/1/e85186'},
    original: {title:'Original treadmill study', url:'https://doi.org/10.3390/s22010060'},
    data: {title:'Original paired data', url:'https://doi.org/10.5281/zenodo.5075267'}
};
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function appearanceSettings() {
    return {build:byId('build').value,skin:byId('skin').value,wrist:Number(byId('wrist').value)};
}
function scenarioNotes() {
    const s=settings(), a=appearanceSettings(), profile=WatchCatalog[s.watch];
    if(mode==='recorded') return [
        {label:'Watch',text:profile.name+'. Original observations, not simulated output.',sources:['original','data']},
        {label:'Participant and phase',text:`Participant ${Number(byId('participant').value.slice(1))}; ${byId('stage').value==='all'?'all phases':stageName(byId('stage').value)}. Anonymous identifier, not a known appearance.`,sources:['data']},
        {label:'Timing and gaps',text:'Approximately minute-spaced observations without exact timestamps. No interpolation; absent values do not prove sensor failure.',sources:['original','data']},
        {label:'Person appearance',text:`${a.build} build; skin colour ${a.skin}; wrist illustration ${a.wrist}%. Visual only; no measured demographics are inferred.`,sources:[]},
        {label:'Scenario controls',text:'Sport, weather, wearing conditions and target from the experimental scene are inactive in recorded mode.',sources:[]}
    ];
    const empirical=simulation.empirical;
    const notes=[
        {label:'Alert experiment',text:`Rule: every sampled reading strictly above ${alertRule().threshold} BPM over ${alertRule().duration} elapsed seconds, scope ${alertRule().scope}. Same rule on watch and reference; these are project choices, not medical limits. Missing windows are unknown. Manufacturer documentation describes a different inactivity-based feature.`,sources:['alerts']},
        {label:'Watch',text:`${profile.name}. ${empirical?'Pooled measured residuals are applied to a synthetic reference.':'Generic numerical model; product specifications do not calibrate this output.'} ${profile.limit}`,sources:empirical?['original','data']:[],url:profile.source},
        {label:'Sport',text:`${activityNames[s.activity]}. ${empirical?'All treadmill exercise stages share one residual pool; walking and running are not separately calibrated.':`Our exercise-phase spread contribution is +${SignalModel.motionSpread[s.activity]} BPM (rest/recovery +1). This is an engineering choice, not a measured sport effect.`} Movement is schematic, not captured motion.`,sources:empirical?['original']:[]},
        {label:'Effort / reference',text:comparisonBase?`Reference trace locked to the pinned scenario (${comparisonBase.settings.target} BPM target). Sport changes affect motion and the error model, not the reference trace.`:`Chosen target ${s.target} BPM${s.activity==='rest'?' (inactive during rest)':''}. The reference is an illustrative rise, exercise and recovery profile${s.activity==='intervals'?' with an assumed interval oscillation':''}; it is not a physiological prediction or a fitness score.`,sources:[]},
        {label:'Setting',text:`${s.environment==='indoor'?'Indoors':s.environment==='rain'?'Rain':'Outdoors'}. Scene only; no direct numerical effect. This is a modelling boundary, not evidence that location or rain can never matter.`,sources:[]},
        {label:'Air temperature',text:`${s.temperature}°C. Context only, with no automatic HR or error adjustment. Cold-related low skin perfusion can hinder optical sensing; a ten-device study found no significant temperature effect within its protocol. Neither supplies a general temperature-to-error formula.`,sources:['apple','climate']},
        {label:'Relative humidity',text:`${s.humidity}%. Higher humidity can reduce sweat evaporation. This concerns cooling, not a measured watch-error coefficient. No numerical effect here, and humidity does not automatically select sweat.`,sources:['humidity']},
        {label:'Sweat',text:s.sweat==='wet'?'Sweaty scenario. Manufacturer guidance identifies sweat/contamination as a possible optical-sensing problem. Our +6 BPM spread and 8% missing-output probability are unvalidated assumptions.':'Dry scenario. No added sweat disturbance; dryness is selected, not inferred from humidity.',sources:s.sweat==='wet'?['huawei']:[]},
        {label:'Signal scenario',text:s.signal==='weak'?'Weak signal selected: assumed +5 BPM spread. Cold/perfusion guidance motivates the demonstration, but does not establish this coefficient. This setting is independent of air temperature.':'No added weak-signal disturbance. This is a model setting, not a signal-quality measurement.',sources:s.signal==='weak'?['apple']:[]},
        {label:'Strap fit',text:s.fit==='loose'?'Loose contact: assumed +9 BPM spread and 12% missing-output probability. Fit matters for optical contact, but these coefficients are ours.':'Stable contact selected. Recommended contact supports optical sensing; it does not guarantee accuracy.',sources:['apple']},
        {label:'Placement',text:s.placement==='above'?'Above wrist bone. Manufacturer guidance supports this placement; no separate placement coefficient is applied.':'On wrist bone. Outside our residual-model scope; switches to a generic example without a calibrated placement penalty. Manufacturer guidance recommends above the wrist bone.',sources:['huawei']},
        {label:'Clothing',text:s.clothing==='under'?'Fabric between skin and sensor: unsupported setup. Optical skin contact is not assured; generic displayed values are only a demonstration, not a prediction that the watch can read through fabric.':s.clothing==='over'?'Sleeve over the watch, with sensor on skin. Recorded as context only; sleeve pressure and microclimate are not modelled.':'Wrist uncovered; sensor assumed on skin. No added clothing effect.',sources:s.clothing==='under'?['apple']:[]},
        {label:'Person appearance',text:`${a.build} build; skin colour ${a.skin}; wrist illustration ${a.wrist}%. Visual only. No demographic accuracy penalty, body-size correction or fitness prediction is applied.`,sources:[]},
        {label:'Range and repeatability',text:empirical?`5th–95th training-residual percentiles added to the known reference; not a validated conditional 90% interval. Seed ${seed}; one residual held for eight seconds (our timing assumption).`:`Assumed envelope around a known reference, not a probability-calibrated interval. Seed ${seed}; disturbance held for eight seconds. Loose/sweat missing probabilities are added, an unvalidated interaction rule.`,sources:empirical?['data']:[]}
    ];
    if(s.activity==='swim') notes.splice(2,0,{label:'Swimming evidence',text:'Apple discusses water disrupting sensor contact and cold-water perfusion effects. This does not establish underwater accuracy or water suitability for the selected watch. Air temperature is not water temperature; water temperature is not modelled.',sources:['swimming']});
    if(['weights','curl','squat','row'].includes(s.activity)) notes.splice(2,0,{label:'Wrist movement',text:'Huawei discusses wrist bending during strength activities as a possible source of measurement difficulty. Applying this concern to rowing is a mechanism-based inference, not rowing validation. None of our sport coefficients comes from that guidance.',sources:['huawei']});
    return notes;
}
function renderScenarioSummary() {
    byId('scenarioScope').textContent='Each bullet states its effect in this app. Source links support the described facts or mechanisms, not the invented numerical coefficients. Unlinked implementation choices are documented in web/model.js and REPORT.md.';
    byId('scenarioSummary').innerHTML=scenarioNotes().map(note=>{
        const links=note.sources.map(id=>`<a href="${ScenarioSources[id].url}" target="_blank" rel="noopener">${escapeHtml(ScenarioSources[id].title)}</a>`);
        if(note.url) links.push(`<a href="${escapeHtml(note.url)}" target="_blank" rel="noopener">Watch source</a>`);
        return `<li><strong>${escapeHtml(note.label)}.</strong> ${escapeHtml(note.text)}${links.length?' <span class="help">Sources: '+links.join('; ')+'.</span>':''}</li>`;
    }).join('');
}
function runStats(list) {
    const valid=list.filter(r=>r.reading!==null);
    return {mae:valid.reduce((sum,r)=>sum+Math.abs(r.reading-r.reference),0)/Math.max(1,valid.length),available:valid.length};
}
function renderComparison() {
    byId('comparison').hidden=!comparisonBase;
    byId('clearComparison').hidden=!comparisonBase;
    if(!comparisonBase)return;
    const current={...settings(),...appearanceSettings()};
    const previous={...comparisonBase.settings,...comparisonBase.appearance};
    const changed=Object.keys(current).filter(key=>current[key]!==previous[key]);
    const labels={watch:'Watch',activity:'Sport',target:'Target BPM',fit:'Fit',environment:'Setting',temperature:'Temperature °C',humidity:'Humidity %',sweat:'Sweat',signal:'Signal',placement:'Placement',clothing:'Clothing',seed:'Seed',build:'Build',skin:'Skin appearance',wrist:'Wrist scale %'};
    const display=(key,v)=>key==='watch'?names[v]:key==='activity'?activityNames[v]:v;
    byId('comparisonChanges').innerHTML=changed.length?changed.map(k=>`<tr><td>${labels[k]}</td><td>${escapeHtml(display(k,previous[k]))}</td><td>${escapeHtml(display(k,current[k]))}</td></tr>`).join(''):'<tr><td colspan="3">No settings changed.</td></tr>';
    const familyChanged=comparisonBase.empirical!==simulation.empirical;
    byId('comparisonNote').textContent=`Same synthetic reference trace and seed ${seed}. ${familyChanged?'Model family changed: measured residuals ↔ generic assumptions. This cannot isolate a causal effect.':changed.length>1?'Multiple settings changed; differences cannot be attributed to one variable.':'A controlled model comparison, not a real-world causal estimate.'}`;
    const before=runStats(comparisonBase.rows),after=runStats(rows);
    byId('comparisonStats').textContent=`Full-session synthetic MAE: ${before.mae.toFixed(1)} → ${after.mae.toFixed(1)} BPM. Available outputs: ${before.available} → ${after.available} / 181. The trace and range above show the current scenario.`;
}
const scenarioStorageKey='signalbench-scenarios-v05';
let savedScenarios=[];
function refreshSavedScenarios() {
    byId('savedScenarios').innerHTML='<option value="">Choose a saved scenario</option>'+savedScenarios.map((s,i)=>`<option value="${i}">${escapeHtml(s.name)}</option>`).join('');
}
function persistScenarios() {
    try {localStorage.setItem(scenarioStorageKey,JSON.stringify(savedScenarios));return true;}
    catch {byId('saveStatus').textContent='Browser storage unavailable or full. This list remains in memory for this page only; export the session to keep a copy.';return false;}
}
function setupScenarios() {
    try {
        const stored=JSON.parse(localStorage.getItem(scenarioStorageKey)||'[]');
        if(Array.isArray(stored))savedScenarios=stored.filter(item=>['0.5','0.6'].includes(item?.version) && typeof item.name==='string' && item.settings && WatchCatalog[item.settings.watch] && activityNames[item.settings.activity] && item.appearance).slice(0,30);
    } catch {byId('saveStatus').textContent='Saved scenarios could not be read. You can still export sessions.';}
    refreshSavedScenarios();
    byId('pinScenario').onclick=()=>{
        if(mode!=='simulation')return;
        comparisonBase={settings:settings(),appearance:appearanceSettings(),rows:JSON.parse(JSON.stringify(rows)),empirical:simulation.empirical};
        rebuild();
    };
    byId('clearComparison').onclick=()=>{comparisonBase=null;rebuild();};
    byId('saveScenario').onclick=()=>{
        if(savedScenarios.length>=30){byId('saveStatus').textContent='30 saved scenarios. Delete one before saving another.';return;}
        const name=byId('scenarioName').value.trim() || `${activityNames[settings().activity]} — ${names[settings().watch]}`;
        savedScenarios.push({version:'0.6',name,alertRule:alertRule(),settings:settings(),appearance:appearanceSettings(),comparison:comparisonBase,notes:scenarioNotes(),sources:ScenarioSources,watchProfile:WatchCatalog[settings().watch],rows:JSON.parse(JSON.stringify(rows))});
        refreshSavedScenarios();if(persistScenarios())byId('saveStatus').textContent=`Saved “${name}” in this browser. Export for a portable copy.`;
    };
    byId('loadScenario').onclick=()=>{
        const selected=byId('savedScenarios').value;
        if(selected==='')return;
        const saved=savedScenarios[Number(selected)];if(!saved)return;
        if(mode!=='simulation')setMode('simulation');
        comparisonBase=saved.comparison||null;seed=saved.settings.seed;
        restoreAlertRule(saved.alertRule||{threshold:120,duration:10,scope:'all'});
        for(const [key,v] of Object.entries(saved.settings))if(key!=='seed')byId(key).value=v;
        for(const [key,v] of Object.entries(saved.appearance))byId(key).value=v;
        byId('scenarioName').value=saved.name;
        rebuild();byId('saveStatus').textContent=`Loaded “${saved.name}”, including its seed and comparison reference if pinned.`;
    };
    byId('deleteScenario').onclick=()=>{
        const selected=byId('savedScenarios').value;if(selected==='')return;
        savedScenarios.splice(Number(selected),1);refreshSavedScenarios();
        if(persistScenarios())byId('saveStatus').textContent='Deleted the selected saved scenario.';
    };
}
