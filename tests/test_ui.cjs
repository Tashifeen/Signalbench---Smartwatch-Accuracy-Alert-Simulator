// Controller checks using a small DOM stand-in. This does not verify browser layout.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname,'..');
const data = fs.readFileSync(path.join(root,'output/analysis.json'),'utf8');
const elements = {};
function element(id) {
  if (!elements[id]) elements[id] = {
    value:'', textContent:'', innerHTML:'', disabled:false, hidden:false, style:{}, options:[],
    add(option) { this.options.push(option); },
    get selectedOptions() { return [{text:this.value}]; },
    click() { if(this.onclick && !this.disabled) this.onclick(); }
  };
  return elements[id];
}
element('dataset').textContent = data;
element('stage').value='all'; element('scope').value='selected';
element('mode').value='matched'; element('speed').value='1000';
let tick=null;
const sandbox = {
  document:{getElementById:element,createElement:()=>({click(){}})},
  Option:function(text,value){this.text=text;this.value=value;},
  setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{tick=null;},
  setTimeout:fn=>fn(),URL:{createObjectURL:()=>'',revokeObjectURL(){}},Blob:function(){},console
};
vm.runInNewContext(fs.readFileSync(path.join(root,'web/recorded-app.js'),'utf8'),sandbox);
assert.equal(element('participant').options.length,31);
assert.equal(element('ecg').textContent,'66');
element('next').click(); assert.equal(element('ecg').textContent,'62');
element('reset').click(); assert.equal(element('scrub').value,0);
element('play').click(); tick(); tick(); assert.equal(element('scrub').value,2);
element('play').click(); assert.equal(tick,null);
element('participant').value='P01'; element('participant').onchange();
assert.equal(element('xiaomi').textContent,'—');
assert(element('metrics').innerHTML.includes('0 / 0'));
element('mode').value='available';element('mode').onchange();
assert(element('metrics').innerHTML.includes('0 / 16'));
element('stage').value='stage_6';element('stage').onchange();
assert.equal(element('empty').hidden,false);assert.equal(element('play').disabled,true);
element('stage').value='all';element('stage').onchange();
element('worst').click();assert(element('scrub').value>0);
element('scope').value='all';element('scope').onchange();
assert(element('metrics').innerHTML.includes('557 / 557'));
element('mode').value='matched';element('mode').onchange();
assert(element('metrics').innerHTML.includes('509 / 509'));
element('scrub').value=3;element('scrub').oninput();assert.equal(element('scrub').value,3);
console.log('PASS replay controller: navigation, playback, missing data, empty phase, scope, pairing and error jump');
