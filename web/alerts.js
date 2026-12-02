/* A shared threshold rule for an engineering experiment, not a medical detector.
   Input must be consecutive one-second samples. Unknown data stays unknown. */
const AlertModel = (() => {
    function evaluate(rows, rule) {
        const {threshold, duration, scope} = rule;
        if (!Number.isFinite(threshold) || !Number.isInteger(duration) || duration < 0 || !['all','exercise','rest'].includes(scope)) throw Error('Invalid alert rule');
        if (rows.some((r,i)=>!Number.isFinite(r.second) || (i>0 && r.second!==rows[i-1].second+1))) throw Error('Alert timing requires consecutive one-second samples');
        const eligible = r => scope==='all' || r.phase===scope;
        // D elapsed seconds require D+1 sampled endpoints, including the present one.
        const points=rows.map((row,i)=>{
            if(!eligible(row))return {second:row.second,reference:null,watch:null,status:'outside'};
            const window=rows.slice(Math.max(0,i-duration),i+1);
            if(window.length<duration+1 || window.some(r=>!eligible(r)))return {second:row.second,reference:null,watch:null,status:'pending'};
            const classify=field=>window.some(r=>!Number.isFinite(r[field]))?null:window.every(r=>r[field]>threshold);
            const reference=classify('reference'),watch=classify('reading');
            const status=reference===null || watch===null?'unknown':reference?(watch?'both':'missed'):(watch?'false':'neither');
            return {second:row.second,reference,watch,status};
        });
        const counts={both:0,missed:0,false:0,neither:0,unknown:0,pending:0,outside:0};
        points.forEach(p=>counts[p.status]++);
        function episodes(field) {
            const result=[];
            points.forEach((point,i)=>{
                if(point[field]!==true)return;
                if(i===0 || points[i-1][field]!==true)result.push({start:i,end:i});
                else result[result.length-1].end=i;
            });
            return result;
        }
        const referenceEpisodes=episodes('reference').map(event=>{
            const overlap=points.slice(event.start,event.end+1);
            const offset=overlap.findIndex(p=>p.watch===true);
            return {...event,
                outcome:offset>=0?'detected':overlap.some(p=>p.watch===null)?'indeterminate':'missed',
                delay:offset>=0?points[event.start+offset].second-points[event.start].second:null};
        });
        const watchEpisodes=episodes('watch').map(event=>({...event,
            outcome:points.slice(event.start,event.end+1).some(p=>p.reference===true)?'overlaps reference':
                points.slice(event.start,event.end+1).some(p=>p.reference===null)?'indeterminate':'no reference overlap'}));
        return {rule,points,counts,referenceEpisodes,watchEpisodes};
    }
    return {evaluate};
})();
if(typeof module!=='undefined')module.exports=AlertModel;
