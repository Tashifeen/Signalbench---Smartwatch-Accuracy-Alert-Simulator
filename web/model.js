/* Output-error experiment. This does not reconstruct commercial watch firmware.
   Keeping this module free of browser calls makes the numerical rules testable. */
const SignalModel = (() => {
    const deviceNames = {"fitbit": "Fitbit Charge 4", "xiaomi": "Xiaomi Mi Band 5", "apple": "Apple Watch SE", "garmin": "Garmin Forerunner 55", "apple11": "Apple Watch Series 11", "samsung": "Samsung Galaxy Watch8", "pixel": "Google Pixel Watch 2", "charge6": "Fitbit Charge 6", "venu": "Garmin Venu 4", "huawei": "Huawei Watch GT 6", "band10": "Xiaomi Smart Band 10", "amazfit": "Amazfit Balance 2", "polar": "Polar Vantage M3", "coros": "COROS PACE Pro", "suunto": "Suunto Race S", "withings": "Withings ScanWatch 2", "oneplus": "OnePlus Watch 3", "cmf": "CMF Watch 3 Pro", "generic": "Generic round watch"};
    const motionSpread = {rest:0, walk:4, run:9, cycle:3, weights:12, row:8, swim:12, elliptical:5, hike:6, intervals:10, squat:8, curl:12};
    function random(seed) {
        let state = seed >>> 0;
        return () => {
            state = (Math.imul(1664525, state) + 1013904223) >>> 0;
            return state / 4294967296;
        };
    }
    function percentile(values, fraction) {
        if (!values.length) return null;
        const sorted = [...values].sort((a, b) => a - b);
        const position = (sorted.length - 1) * fraction;
        const lower = Math.floor(position);
        return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower);
    }
    function phaseAt(second, activity) {
        if (activity === 'rest' || second < 20) return 'rest';
        return second >= 140 ? 'recovery' : 'exercise';
    }
    function referenceAt(second, activity, target) {
        if (activity === 'rest') return 72 + Math.sin(second / 12);
        if (second < 20) return 72 + Math.sin(second / 12);
        if (second < 70) return 72 + (target - 72) * (second - 20) / 50;
        const amplitude = Math.min(20, Math.max(0, (target - 72) / 2));
        if (second < 140) return activity === 'intervals' ? target - amplitude + amplitude * Math.cos((second - 70) * Math.PI / 20) : target + 2 * Math.sin(second / 13);
        const recoveryStart = activity === 'intervals' ? target - amplitude : target + 2 * Math.sin(140 / 13);
        return 72 + (recoveryStart - 72) * Math.exp(-(second - 140) / 35);
    }
    function empiricalAllowed(settings) {
        return ['fitbit', 'xiaomi'].includes(settings.watch) &&
            ['rest', 'walk', 'run'].includes(settings.activity) &&
            settings.fit === 'stable' && (!settings.sweat || settings.sweat === 'dry') && (!settings.signal || settings.signal === 'normal') && (!settings.placement || settings.placement === 'above') && (!settings.clothing || settings.clothing !== 'under') && ['indoor', 'outdoor', 'rain'].includes(settings.environment);
    }
    function pool(observations, device, phase) {
        const relevant = observations.filter(row => row[device] !== null && row[device] !== undefined &&
            (phase === 'exercise' ? row.stage.startsWith('stage_') : row.stage === phase));
        const training = relevant.filter(row => Number(row.participant.slice(1)) % 2 === 1);
        const testing = relevant.filter(row => Number(row.participant.slice(1)) % 2 === 0);
        const errors = training.map(row => row[device] - row.ecg);
        const lower = percentile(errors, .05);
        const upper = percentile(errors, .95);
        return {
            errors, lower, upper, median: percentile(errors, .5),
            trainingRows: training.length, testRows: testing.length,
            testPeople: new Set(testing.map(row => row.participant)).size,
            coverage: testing.length && errors.length ? testing.filter(row => {
                const error = row[device] - row.ecg;
                return error >= lower && error <= upper;
            }).length / testing.length : null,
            referenceMin: training.length ? Math.min(...training.map(row => row.ecg)) : null,
            referenceMax: training.length ? Math.max(...training.map(row => row.ecg)) : null
        };
    }
    function simulate(settings, observations, referenceRows = null) {
        const rng = random(settings.seed);
        const empirical = empiricalAllowed(settings);
        const pools = Object.fromEntries(['rest','exercise','recovery'].map(phase =>
            [phase, empirical ? pool(observations, settings.watch, phase) : null]));
        const rows = [];
        let sampledError = 0;
        let previousPhase = '';
        for (let second = 0; second <= 180; second++) {
            // Consume the same noise positions for every setting: enables controlled comparisons.
            const noise = rng(), dropoutNoise = rng();
            const phase = phaseAt(second, settings.activity);
            const reference = referenceRows ? referenceRows[second].reference : referenceAt(second, settings.activity, settings.target);
            const p = pools[phase];
            let lower, upper, centre, reading;
            let status = 'exploratory';
            if (empirical && p.errors.length) {
                if (second % 8 === 0 || phase !== previousPhase)
                    sampledError = p.errors[Math.floor(noise * p.errors.length)];
                centre = reference + p.median;
                lower = Math.max(1, reference + p.lower);
                upper = reference + p.upper;
                reading = Math.max(1, reference + sampledError);
                status = reference >= p.referenceMin && reference <= p.referenceMax ? 'empirical' : 'extrapolated';
            } else {
                // Explicit illustrative coefficients, not estimates of weather/device accuracy.
                const motion = phase === 'exercise' ? motionSpread[settings.activity] : 1;
                const contact = settings.fit === 'loose' ? 9 : 0;
                const condition = (settings.environment === 'cold' || settings.signal === 'weak' ? 5 : 0) + (settings.environment === 'sweat' || settings.sweat === 'wet' ? 6 : 0);
                const spread = 3 + motion + contact + condition;
                if (second % 8 === 0 || phase !== previousPhase) sampledError = (noise * 2 - 1) * spread;
                centre = reference;
                lower = Math.max(1, reference - spread);
                upper = reference + spread;
                const dropoutChance = (settings.fit === 'loose' ? .12 : 0) +
                    (settings.environment === 'sweat' || settings.sweat === 'wet' ? .08 : 0);
                reading = dropoutNoise < dropoutChance ? null : Math.max(1, reference + sampledError);
            }
            rows.push({second, phase, reference, reading, centre, lower, upper, status});
            previousPhase = phase;
        }
        return { rows, empirical, pools };
    }
    return { deviceNames, motionSpread, random, percentile, phaseAt, referenceAt, empiricalAllowed, pool, simulate };
})();
if (typeof module !== 'undefined') module.exports = SignalModel;
