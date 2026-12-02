// Browser-independent controller checks. This is not a layout/browser validation.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const elements={};
const defaults={activity:'walk',watch:'fitbit',target:'125',fit:'stable',environment:'indoor',stage:'all',skin:'#ba7f58',build:'medium',wrist:'100',speed:'1',temperature:'23',humidity:'50',sweat:'dry',signal:'normal',placement:'above',clothing:'clear',alertThreshold:'120',alertDuration:'10',alertScope:'all'};
const html=fs.readFileSync(path.join(root,'web/template.html'),'utf8');
const ids=new Set([...html.matchAll(/id="([^"]+)"/g)].map(match=>match[1]));
function element(id) {
    assert(ids.has(id),`Unknown interface element ${id}`);
    if(!elements[id]) elements[id]={
        value:defaults[id]??'',textContent:'',_html:'',disabled:false,hidden:false,options:[],style:{},attributes:{},
        set innerHTML(text){this._html=text;if(id==='activity'){this.options=[...text.matchAll(/value="([^"]+)"/g)].map(m=>({value:m[1]}));this.value=this.options[0]?.value??'';}},
        get innerHTML(){return this._html;},
        getBoundingClientRect(){return {left:0,width:1100};},
        add(option){this.options.push(option);},setAttribute(name,value){this.attributes[name]=value;},
        click(){if(!this.disabled&&this.onclick)this.onclick();}
    };
    return elements[id];
}
element('dataset').textContent=fs.readFileSync(path.join(root,'output/analysis.json'),'utf8');
element('watch').options=Object.keys(require('../web/watches.js')).map(value=>({value}));
let frame,exported;
const storage={};
const sandbox={console,localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},
    document:{getElementById:element,createElement:()=>({click(){}})},
    window:{matchMedia:()=>({matches:false})},
    requestAnimationFrame:fn=>{frame=fn;},
    Option:function(text,value){this.text=text;this.value=value;},
    setTimeout:fn=>fn(),URL:{createObjectURL:()=>'',revokeObjectURL(){}},
    Blob:function(parts){exported=JSON.parse(parts[0]);}
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/watches.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/model.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/alerts.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/alert-ui.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/scenario.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(root,'web/app.js'),'utf8'),sandbox);
const choose=(id,value)=>{element(id).value=value;element(id).onchange();};
const scrub=second=>{element('scrub').value=second;element('scrub').oninput();};
assert.equal(element('participant').options.length,31);
assert.equal(element('participant').options[4].text,'Participant 5');
assert.match(element('evidence').textContent,/Modelled/);
element('exerciseJump').click();assert.equal(element('scrub').value,70);
const runReading=element('reading').textContent;
element('reset').click();element('exerciseJump').click();assert.equal(element('reading').textContent,runReading);
const before=element('scene').innerHTML;
choose('activity','cycle');element('exerciseJump').click();
assert.notEqual(element('scene').innerHTML,before);
assert.match(element('evidence').textContent,/Exploratory/);
const cycleBefore=element('scene').innerHTML;
element('play').click();frame(1000);frame(1150);
assert.notEqual(element('scene').innerHTML,cycleBefore,'Playback must animate the person between samples');
element('play').click();
choose('watch','apple');assert.match(element('watchHelp').textContent,/generic assumed model/i);
for (const id of Object.keys(require('../web/watches.js'))) {
 choose('watch',id);
 assert(element('deviceName').textContent);
 assert(element('deviceLimit').textContent);
 assert(!element('scene').innerHTML.includes('NaN'));
}
choose('watch','apple');
choose('sweat','wet');choose('fit','loose');scrub(70);
element('export').click();
assert.equal(exported.rows.length,181);assert.equal(exported.settings.seed,42);assert.match(exported.model,/exploratory/);
const unchanged=JSON.stringify(exported.rows);
element('skin').value='#70432d';element('skin').oninput();element('build').value='broad';element('build').oninput();
element('export').click();assert.equal(JSON.stringify(exported.rows),unchanged);
element('recordMode').click();
assert.equal(element('activity').disabled,true);assert.equal(element('watch').value,'fitbit');
assert.equal(element('reference').textContent,'66');
choose('participant','P01');choose('watch','xiaomi');assert.equal(element('reading').textContent,'—');
choose('stage','stage_6');assert.equal(element('play').disabled,true);assert.match(element('scene').innerHTML,/No observations/);
element('simMode').click();assert.equal(element('activity').value,'cycle');assert.equal(element('activity').disabled,false);
choose('activity','run');choose('watch','fitbit');choose('fit','stable');choose('environment','indoor');scrub(90);
assert(!element('scene').innerHTML.includes('NaN'));assert(!element('plot').innerHTML.includes('NaN'));
if(process.env.SCENE_ARTIFACT_DIR){
    fs.mkdirSync(process.env.SCENE_ARTIFACT_DIR,{recursive:true});
    fs.writeFileSync(path.join(process.env.SCENE_ARTIFACT_DIR,'scene.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 430">${element('scene').innerHTML}</svg>`);
    fs.writeFileSync(path.join(process.env.SCENE_ARTIFACT_DIR,'plot.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 210">${element('plot').innerHTML}</svg>`);
}
// Save/load must reproduce every sample, not just selected labels.
element('scenarioName').value='Rowing & <test>';
choose('activity','row');choose('humidity','85');element('saveScenario').click();
element('export').click();const savedRows=JSON.stringify(exported.rows);
choose('activity','swim');choose('humidity','25');element('newSeed').click();
element('savedScenarios').value='0';element('loadScenario').click();element('export').click();
assert.equal(JSON.stringify(exported.rows),savedRows);assert.equal(element('humidity').value,85);
assert(element('savedScenarios').innerHTML.includes('&lt;test&gt;'));
element('pinScenario').click();element('export').click();const locked=exported.rows.map(r=>r.reference);
choose('activity','intervals');element('export').click();
assert.deepEqual(exported.rows.map(r=>r.reference),locked);
assert.equal(element('target').disabled,true);assert.equal(element('newSeed').disabled,true);
assert(exported.explanation.some(n=>n.label==='Relative humidity'));
assert(exported.references.humidity.url.includes('noaa.gov'));
element('clearComparison').click();assert.equal(element('target').disabled,false);
for(const activity of ['rest','walk','run','cycle','weights','row','swim','elliptical','hike','intervals','squat','curl']) {
 choose('activity',activity);scrub(90);
 assert(!element('scene').innerHTML.includes('NaN'));assert(!element('plot').innerHTML.includes('NaN'));
 assert(element('scenarioSummary').innerHTML.includes('humidity'));
 if(process.env.SCENE_ARTIFACT_DIR) {
 fs.mkdirSync(process.env.SCENE_ARTIFACT_DIR,{recursive:true});
 fs.writeFileSync(path.join(process.env.SCENE_ARTIFACT_DIR,activity+'.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 430">${element('scene').innerHTML}</svg>`);
 }
}
console.log('PASS scenario saving, restoring, locked comparison, source export and all sports');
console.log('PASS scene controller: control IDs, person labels, motion, repeat, mode changes, empty/missing data, export, appearance invariance');

choose('activity','walk');choose('watch','fitbit');choose('fit','stable');choose('sweat','dry');choose('signal','normal');choose('placement','above');choose('clothing','clear');
element('pinScenario').click();choose('activity','row');assert.match(element('comparisonNote').textContent,/Model family changed/);
element('clearComparison').click();
choose('humidity','150');assert.equal(Number(element('humidity').value),100);
choose('temperature','-99');assert.equal(Number(element('temperature').value),-10);
sandbox.localStorage.setItem=()=>{throw Error('storage blocked');};element('saveScenario').click();assert.match(element('saveStatus').textContent,/unavailable/);
console.log('PASS family-change warning, numeric bounds and blocked-storage fallback');

// Graph hover must inspect without seeking; click and keys seek and pause.
choose('clothing','clear');choose('activity','run');scrub(20);
element('plot').onpointermove({clientX:1070,clientY:100});
assert.equal(Number(element('scrub').value),20);assert.match(element('plotInspection').textContent,/Hover: 180 s/);
element('plot').onclick({clientX:1070,clientY:100});assert.equal(Number(element('scrub').value),180);
element('plot').onkeydown({key:'Home',preventDefault(){}});assert.equal(Number(element('scrub').value),0);
element('plot').onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(Number(element('scrub').value),1);
element('plot').onpointerleave();assert.match(element('plotInspection').textContent,/Selected: 1 s/);
choose('alertThreshold','115');choose('alertDuration','0');element('export').click();
assert.equal(exported.alertExperiment.rule.threshold,115);assert.equal(exported.alertExperiment.rule.duration,0);
assert.equal(exported.alertExperiment.result.points.length,181);
element('saveScenario').click();const savedIndex=vm.runInContext('savedScenarios.length-1',sandbox);
choose('alertThreshold','160');choose('alertDuration','20');element('savedScenarios').value=String(savedIndex);element('loadScenario').click();
assert.equal(Number(element('alertThreshold').value),115);assert.equal(Number(element('alertDuration').value),0);
element('recordMode').click();assert.equal(element('alertResults').hidden,true);assert.match(element('alertUnavailable').textContent,/timestamps/);
choose('stage','all');element('plot').onclick({clientX:45,clientY:100});assert.match(element('plotInspection').textContent,/Source observation/);
choose('participant','P01');choose('watch','xiaomi');choose('stage','stage_6');element('plot').onclick({clientX:45,clientY:100});assert.match(element('plotInspection').textContent,/No observations/);
element('simMode').click();choose('clothing','under');assert.equal(element('alertResults').hidden,true);
console.log('PASS alert UI: rules, save/load, export, recorded/unsupported gating, graph hover/click/keyboard and empty selection');
