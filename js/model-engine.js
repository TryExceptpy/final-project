/* =====================================================================
   Scoring engine: reads window.MODEL, holds no model values.
   Final Score = clamp(baseline + Σ main effects + Σ interactions, min, max)
   ===================================================================== */

window.SimEngine = (function () {
  const TONES = ['achieved', 'reservations', 'missed'];

  const varIds = (m) => Object.keys(m.VARS);
  const indIds = (m) => Object.keys(m.INDS);
  const optKeys = (m, v) => Object.keys(m.VARS[v].options);
  const clamp = (m, n) => Math.min(m.settings.max, Math.max(m.settings.min, n));
  const srcKey = (s) => String(s).split(':')[0];

  /* true when every condition in `when` is met by `picks` */
  const matches = (when, picks) => Object.entries(when).every(([v, o]) => picks[v] === o);

  function band(m, score) {
    return m.settings.bands.find((b) => score >= b.min && score <= b.max) || m.settings.bands[0];
  }

  function activeRules(m, picks) {
    return m.RULES.filter((r) => matches(r.when, picks));
  }

  function score(m, picks) {
    const active = activeRules(m, picks);
    const out = {};
    indIds(m).forEach((k) => {
      let main = 0, inter = 0;
      active.forEach((r) => {
        const w = r.e[k] || 0;
        if (r.inter) inter += w; else main += w;
      });
      const raw = m.settings.baseline + main + inter;
      const final = clamp(m, raw);
      out[k] = { main, inter, raw, final, clamped: raw !== final, band: band(m, final) };
    });
    return out;
  }

  /* every full combination of options (product of option counts) */
  function combos(m) {
    return varIds(m).reduce(
      (acc, v) => acc.flatMap((p) => optKeys(m, v).map((o) => ({ ...p, [v]: o }))),
      [{}]
    );
  }

  /* household narrative: outcomes whose `when` matches */
  function person(m, p, picks) {
    const hits = p.outcomes.filter((o) => matches(o.when, picks));
    const primary = [...new Set(p.outcomes.filter((o) => Object.keys(o.when).length === 1).flatMap((o) => Object.keys(o.when)))];
    const vars = [...new Set(p.outcomes.flatMap((o) => Object.keys(o.when)))];
    const missing = primary.filter((v) => !picks[v]);
    let tone = 'pending';
    if (hits.length) {
      const t = hits.map((h) => h.tone);
      if (t.every((x) => x === 'achieved')) tone = 'achieved';
      else if (t.every((x) => x === 'missed')) tone = 'missed';
      else tone = 'reservations';
    }
    return { hits, tone, primary, vars, missing };
  }

  /* counts and testing stats, all derived from the model */
  function stats(m) {
    const all = combos(m);
    const mainRules = m.RULES.filter((r) => !r.inter);
    const interRules = m.RULES.filter((r) => r.inter);
    const pairs = new Set(interRules.map((r) => Object.keys(r.when).sort().join('+')));
    const range = {};
    indIds(m).forEach((k) => (range[k] = { min: Infinity, max: -Infinity, sum: 0, clampedCombos: 0 }));

    all.forEach((p) => {
      const s = score(m, p);
      indIds(m).forEach((k) => {
        const r = range[k];
        r.min = Math.min(r.min, s[k].final);
        r.max = Math.max(r.max, s[k].final);
        r.sum += s[k].final;
        if (s[k].clamped) r.clampedCombos++;
      });
    });
    indIds(m).forEach((k) => {
      range[k].mean = Math.round((range[k].sum / all.length) * 10) / 10;
      delete range[k].sum;
    });

    return {
      variables: varIds(m).length,
      options: varIds(m).reduce((n, v) => n + optKeys(m, v).length, 0),
      indicators: indIds(m).length,
      rules: m.RULES.length,
      mainRules: mainRules.length,
      interactionRules: interRules.length,
      interactionPairs: pairs.size,
      combinations: all.length,
      presets: (m.PRESETS || []).length,
      people: (m.PEOPLE || []).length,
      references: Object.keys(m.REFERENCES || {}).length,
      baseline: m.settings.baseline,
      min: m.settings.min,
      max: m.settings.max,
      range
    };
  }

  /* load-time contract check */
  function validate(m) {
    const errors = [];
    const warnings = [];
    const err = (s) => errors.push(s);
    const warn = (s) => warnings.push(s);

    if (!m || !m.VARS || !m.INDS || !m.RULES || !m.settings) {
      err('MODEL must define settings, INDS, VARS and RULES.');
      return { errors, warnings };
    }

    const scale = (m.settings.weightScale || []).map((x) => x.w);
    const refs = m.REFERENCES || {};

    const checkWhen = (where, when) => {
      if (!when || typeof when !== 'object' || !Object.keys(when).length) {
        err(`${where}: "when" must be a non-empty object.`);
        return;
      }
      Object.entries(when).forEach(([v, o]) => {
        if (!m.VARS[v]) err(`${where}: when key "${v}" is not in VARS.`);
        else if (!m.VARS[v].options[o]) err(`${where}: option "${o}" does not exist for ${v}.`);
      });
    };
    const checkSrc = (where, src) => {
      (src || []).forEach((s) => {
        if (!refs[srcKey(s)]) warn(`${where}: reference "${srcKey(s)}" is not in REFERENCES.`);
      });
    };

    /* variables */
    varIds(m).forEach((v) => {
      if (optKeys(m, v).length < 2) err(`${v}: needs at least two options.`);
      checkSrc(v, m.VARS[v].src);
    });

    /* rules */
    const seen = new Set();
    const mainFor = new Set();
    m.RULES.forEach((r, i) => {
      const where = `RULES[${i}]${r.id ? ' (' + r.id + ')' : ''}`;
      if (!r.id) err(`${where}: missing "id".`);
      else if (seen.has(r.id)) err(`${where}: duplicate id "${r.id}".`);
      seen.add(r.id);

      checkWhen(where, r.when);

      if (!r.e || typeof r.e !== 'object') err(`${where}: "e" must be an object.`);
      else Object.entries(r.e).forEach(([k, w]) => {
        if (!m.INDS[k]) err(`${where}: e key "${k}" is not in INDS.`);
        if (typeof w !== 'number' || Number.isNaN(w)) err(`${where}: weight for ${k} must be a number.`);
        else if (w !== 0 && scale.length && !scale.includes(Math.abs(w)))
          warn(`${where}: weight ${w} on ${k} is not on the weight scale (±${scale.join(', ±')}).`);
      });

      if (typeof r.inter !== 'boolean') err(`${where}: "inter" must be true or false.`);
      const n = r.when ? Object.keys(r.when).length : 0;
      if (r.inter === false && n !== 1) warn(`${where}: main effects should depend on exactly one variable.`);
      if (r.inter === true && n < 2) warn(`${where}: interactions should depend on two or more variables.`);
      if (r.inter === false && n === 1) {
        const key = Object.entries(r.when)[0].join('-');
        if (mainFor.has(key)) warn(`${where}: more than one main-effect rule for ${key}; effects will add up.`);
        mainFor.add(key);
      }
      checkSrc(where, r.src);
    });

    varIds(m).forEach((v) => optKeys(m, v).forEach((o) => {
      if (!mainFor.has(`${v}-${o}`)) warn(`${v}-${o} has no main-effect rule.`);
    }));

    /* presets */
    (m.PRESETS || []).forEach((p, i) => {
      const where = `PRESETS[${i}]${p.id ? ' (' + p.id + ')' : ''}`;
      checkWhen(where, p.picks);
      varIds(m).forEach((v) => { if (p.picks && !p.picks[v]) warn(`${where}: no pick for ${v}.`); });
    });

    /* people */
    (m.PEOPLE || []).forEach((p, i) => {
      const where = `PEOPLE[${i}]${p.id ? ' (' + p.id + ')' : ''}`;
      if (!Array.isArray(p.outcomes) || !p.outcomes.length) { err(`${where}: needs an "outcomes" list.`); return; }
      p.outcomes.forEach((o, j) => {
        checkWhen(`${where}.outcomes[${j}]`, o.when);
        if (!TONES.includes(o.tone)) err(`${where}.outcomes[${j}]: tone must be ${TONES.join(', ')}.`);
      });
    });

    /* bands */
    const b = [...m.settings.bands].sort((x, y) => x.min - y.min);
    if (b.length && (b[0].min > m.settings.min || b[b.length - 1].max < m.settings.max))
      warn('settings.bands do not cover the full score range.');
    b.slice(1).forEach((x, i) => {
      if (x.min !== b[i].max + 1) warn(`settings.bands: gap or overlap between "${b[i].key}" and "${x.key}".`);
    });

    return { errors, warnings };
  }

  return { matches, band, activeRules, score, combos, person, stats, validate, varIds, indIds, optKeys, srcKey };
})();
