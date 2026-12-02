const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../web/model.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname,'../output/analysis.json'))).observations;
const base = {watch:'fitbit',activity:'run',target:140,fit:'stable',environment:'indoor',seed:42};
const original = model.simulate(base,data);
assert.deepEqual(original,model.simulate(base,data), 'Same seed must reproduce exact results');
assert.notDeepEqual(original.rows,model.simulate({...base,seed:43},data).rows);
const changedTestData = data.map(row=>Number(row.participant.slice(1))%2===0?{...row,fitbit:999}:row);
assert.deepEqual(original.rows,model.simulate(base,changedTestData).rows,'Held-out people must not influence simulated outputs or bands');
assert.deepEqual(original.rows,model.simulate({...base,environment:'rain'},data).rows,'Visual rain must not invent an accuracy effect');
for(const device of ['fitbit','xiaomi']) for(const phase of ['rest','exercise','recovery']) {
    const pool = model.pool(data,device,phase);
    assert(pool.trainingRows>0 && pool.testRows>0);
    assert(pool.lower<=pool.median && pool.median<=pool.upper);
    assert(pool.coverage>=0 && pool.coverage<=1);
}
let scenarios=0;
for(const watch of Object.keys(model.deviceNames)) for(const activity of Object.keys(model.motionSpread))
for(const fit of ['stable','loose']) for(const environment of ['indoor','outdoor','rain','cold','sweat']) {
    const result = model.simulate({...base,watch,activity,fit,environment},data);
    assert.equal(result.rows.length,181);
    for(const row of result.rows) {
        assert(Number.isFinite(row.reference));
        assert(Number.isFinite(row.lower) && Number.isFinite(row.upper));
        assert(row.lower<=row.centre && row.centre<=row.upper);
        assert(row.reading===null || (Number.isFinite(row.reading)&&row.reading>0));
    }
    if(['apple','garmin','generic'].includes(watch) || ['cycle','weights'].includes(activity) || fit==='loose' || ['cold','sweat'].includes(environment)) assert.equal(result.empirical,false);
    scenarios++;
}
const generic = model.simulate({...base,watch:'generic'},data);
assert.deepEqual(generic.rows,model.simulate({...base,watch:'apple'},data).rows,'Appearance-only brand must not change numeric accuracy');
assert.deepEqual(generic.rows,model.simulate({...base,watch:'garmin'},data).rows);
const loose=model.simulate({...base,watch:'generic',fit:'loose',environment:'sweat'},data);
assert(loose.rows.some(row=>row.reading===null),'Missing outputs should be represented as null, not zero');
assert.equal(model.percentile([0,10],.5),5);
console.log(`PASS model: ${scenarios} scenarios; seeded repeatability, held-out isolation, visual-only invariance, finite ranges, missing outputs`);

for (const watch of Object.keys(model.deviceNames).filter(id => !['fitbit','xiaomi'].includes(id))) assert.deepEqual(generic.rows, model.simulate({...base,watch},data).rows, watch + ' must not invent calibrated accuracy');

const contextual = {...base,temperature:23,humidity:50,sweat:'dry',signal:'normal',placement:'above',clothing:'clear'};
assert.deepEqual(model.simulate(contextual,data).rows,model.simulate({...contextual,temperature:40,humidity:95},data).rows,'Humidity/temperature have no invented numerical effect');
assert.equal(model.simulate({...contextual,sweat:'wet'},data).empirical,false);
assert.equal(model.simulate({...contextual,placement:'bone'},data).empirical,false);
assert.equal(model.simulate({...contextual,clothing:'under'},data).empirical,false);
const baseline=model.simulate({...contextual,activity:'row'},data);
const compared=model.simulate({...contextual,activity:'intervals'},data,baseline.rows);
assert.deepEqual(compared.rows.map(r=>r.reference),baseline.rows.map(r=>r.reference));

for(const target of [70,125,185])for(const boundary of [70,140])assert(Math.abs(model.referenceAt(boundary,'intervals',target)-model.referenceAt(boundary-0.001,'intervals',target))<0.01,'Interval reference should be continuous');
