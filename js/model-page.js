/* =====================================================================
   "How the Model Works" page: renders window.MODEL as documentation.
   Needs: model-config.js, then model-engine.js, then this file.
   ===================================================================== */

(function () {
  const M = window.MODEL;
  const E = window.SimEngine;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
  const sign = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero');
  const whenLabel = (when) => Object.entries(when).map(([v, o]) => `${v}-${o}`).join(' + ');
  const cite = (s) => {
    const [k, loc] = String(s).split(/:(.+)/);
    const ref = (M.REFERENCES || {})[k];
    return esc(ref ? ref.cite : k) + (loc ? ' ' + esc(loc) + '.' : '');
  };
  const codes = E.indIds(M);
  const indHead = codes.map((k) => `<th scope="col" title="${esc(M.INDS[k].name)}">${k}</th>`).join('');

  /* ---------- Model check ---------- */
  const check = E.validate(M);
  if (check.errors.length) {
    check.errors.forEach((e) => console.error(e));
    $('model-alert').innerHTML = `<div class="alert error"><strong>model-config.js has ${check.errors.length} error${check.errors.length > 1 ? 's' : ''}.</strong><ul>${check.errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  }
  check.warnings.forEach((w) => console.warn(w));

  /* ---------- Stats ---------- */
  const S = E.stats(M);
  document.querySelectorAll('[data-stat]').forEach((el) => {
    const val = el.dataset.stat.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
    if (val != null) el.textContent = val;
  });
  $('range-text').textContent = `${M.settings.min}–${M.settings.max}`;

  /* ---------- 1. Variables ---------- */
  $('variables-table').innerHTML = `
    <thead><tr><th scope="col">Variable</th>${E.optKeys(M, E.varIds(M)[0]).map((k) => `<th scope="col">Option ${k}</th>`).join('')}<th scope="col">Main sources</th></tr></thead>
    <tbody>${E.varIds(M).map((v) => {
      const V = M.VARS[v];
      return `<tr>
        <th scope="row"><span class="var-code">${v}</span> ${esc(V.name)}<small>${esc(V.question)}</small></th>
        ${E.optKeys(M, v).map((k) => {
          const O = V.options[k];
          return `<td><strong>${esc(O.label)}</strong>${O.basis === 'proposed' ? ' <em class="basis">Proposed approach</em>' : ''}<small>${esc(O.desc)}</small></td>`;
        }).join('')}
        <td class="cites">${(V.src || []).map(cite).join('<br>')}</td>
      </tr>`;
    }).join('')}</tbody>`;

  /* ---------- 2. Indicators ---------- */
  const affects = {};
  codes.forEach((k) => (affects[k] = new Set()));
  M.RULES.forEach((r) => Object.entries(r.e).forEach(([k, w]) => {
    if (w && affects[k]) Object.keys(r.when).forEach((v) => affects[k].add(v));
  }));
  $('indicators-table').innerHTML = `
    <thead><tr><th scope="col">Code</th><th scope="col">Indicator</th><th scope="col">What it measures</th><th scope="col">Affected by</th></tr></thead>
    <tbody>${codes.map((k) => `<tr>
      <th scope="row"><strong>${k}</strong></th>
      <td><strong>${esc(M.INDS[k].name)}</strong></td>
      <td>${esc(M.INDS[k].desc)}</td>
      <td class="nowrap">${[...affects[k]].sort().join(', ') || '—'}</td>
    </tr>`).join('')}</tbody>`;

  /* ---------- 3. Scale ---------- */
  $('bands-table').innerHTML = `
    <thead><tr><th scope="col">Range</th><th scope="col">Level</th><th scope="col">Meaning</th></tr></thead>
    <tbody>${M.settings.bands.map((b) => `<tr>
      <td class="nowrap">${b.min}–${b.max}</td>
      <td><span class="badge ${b.key}">${esc(b.label)}</span></td>
      <td>${esc(b.desc)}</td>
    </tr>`).join('')}</tbody>`;

  const scale = [...M.settings.weightScale].sort((a, b) => b.w - a.w);
  $('weights-table').innerHTML = `
    <thead><tr><th scope="col">Weight</th><th scope="col">Meaning</th><th scope="col">Used</th></tr></thead>
    <tbody>${[
      ...scale.map((s) => ({ w: s.w, label: s.label.replace(/effect/i, 'positive effect') })),
      { w: 0, label: 'No direct effect' },
      ...[...scale].reverse().map((s) => ({ w: -s.w, label: s.label.replace(/effect/i, 'negative effect') }))
    ].map((s) => {
      const used = M.RULES.reduce((n, r) => n + Object.values(r.e).filter((w) => w === s.w && s.w !== 0).length, 0);
      return `<tr><td class="${sign(s.w)}">${fmt(s.w)}</td><td>${esc(s.label)}</td><td>${s.w === 0 ? '—' : used + '×'}</td></tr>`;
    }).join('')}</tbody>`;

  /* ---------- 4. Main effects ---------- */
  const mainRules = M.RULES.filter((r) => !r.inter);
  $('main-table').innerHTML = `
    <thead><tr><th scope="col">Decision option</th>${indHead}</tr></thead>
    <tbody>${mainRules.map((r) => `<tr title="${esc(r.b)}">
      <th scope="row">${esc(r.c || r.id)}${r.basis === 'reasoned' ? ' <em class="tag">reasoned</em>' : ''}</th>
      ${codes.map((k) => `<td class="${sign(r.e[k] || 0)}">${fmt(r.e[k] || 0)}</td>`).join('')}
    </tr>`).join('')}</tbody>`;

  /* ---------- 5. Interactions ---------- */
  const interRules = M.RULES.filter((r) => r.inter);
  $('interaction-table').innerHTML = interRules.length ? `
    <thead><tr><th scope="col">Rule</th><th scope="col">Combination</th><th scope="col">Effect</th><th scope="col">Why</th></tr></thead>
    <tbody>${interRules.map((r) => `<tr>
      <th scope="row">${esc(r.id)}</th>
      <td class="nowrap">${whenLabel(r.when)}</td>
      <td class="nowrap">${Object.entries(r.e).filter(([, w]) => w).map(([k, w]) => `<span class="${sign(w)}">${k} ${fmt(w)}</span>`).join(', ')}</td>
      <td>${esc(r.b)}</td>
    </tr>`).join('')}</tbody>` : '<tbody><tr><td>No interaction rules.</td></tr></tbody>';

  /* ---------- 6. Worked example ---------- */
  (function () {
    let ex = M.settings.example;
    if (!ex || !ex.picks || !M.INDS[ex.indicator]) {
      const r = interRules[0];
      if (!r) return;
      ex = { picks: r.when, indicator: Object.keys(r.e)[0] };
    }
    const k = ex.indicator;
    const active = E.activeRules(M, ex.picks).filter((r) => (r.e[k] || 0) !== 0);
    const s = E.score(M, ex.picks)[k];
    const terms = [M.settings.baseline, ...active.map((r) => r.e[k])];
    const eq = terms.map((t, i) => (i === 0 ? t : t < 0 ? ` − ${Math.abs(t)}` : ` + ${t}`)).join('') + ` = ${s.raw}`;

    $('worked-example').innerHTML = `
      <h3 class="model-h3">Example: ${esc(M.INDS[k].name)} (${k}) when ${whenLabel(ex.picks)} are chosen</h3>
      <div class="table-scroll example-table"><table class="breakdown model-table">
        <thead><tr><th scope="col">Source</th><th scope="col">Effect</th></tr></thead>
        <tbody>
          <tr class="start"><th scope="row">Starting score</th><td>${M.settings.baseline}</td></tr>
          ${active.map((r) => `<tr class="${r.inter ? 'int' : ''}"><th scope="row">${esc(r.c || r.id)}</th><td class="${sign(r.e[k])}">${fmt(r.e[k])}</td></tr>`).join('')}
          <tr class="total"><th scope="row">Final score</th><td class="${s.band.key}">${s.final}</td></tr>
        </tbody>
      </table></div>
      <div class="formula small">${eq}${s.clamped ? ` → limited to ${s.final}` : ''}</div>
      <p class="model-note">Interaction effects are added separately because they represent an additional consequence of combining two decisions, not a repeat of either main effect.</p>`;
  })();

  /* ---------- 7. Testing ---------- */
  $('testing-table').innerHTML = `
    <thead><tr><th scope="col">Indicator</th><th scope="col">Min</th><th scope="col">Max</th><th scope="col">Spread</th><th scope="col">Mean</th><th scope="col">Clamped</th></tr></thead>
    <tbody>${codes.map((k) => {
      const r = S.range[k];
      return `<tr><th scope="row"><strong>${k}</strong> ${esc(M.INDS[k].name)}</th>
        <td>${r.min}</td><td>${r.max}</td><td>${r.max - r.min}</td><td>${r.mean}</td><td>${r.clampedCombos}</td></tr>`;
    }).join('')}</tbody>`;

  /* ---------- 8. People ---------- */
  $('people-table').innerHTML = `
    <thead><tr><th scope="col">Household</th><th scope="col">Situation</th><th scope="col">Issue illustrated</th><th scope="col">Shaped by</th></tr></thead>
    <tbody>${(M.PEOPLE || []).map((p) => {
      const vars = [...new Set(p.outcomes.flatMap((o) => Object.keys(o.when)))].sort();
      return `<tr><th scope="row"><strong>${esc(p.name)}</strong></th><td>${esc(p.situation)}</td><td>${esc(p.issue)}</td><td class="nowrap">${vars.join(', ')}</td></tr>`;
    }).join('')}</tbody>`;
})();
