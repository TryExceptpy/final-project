/* =====================================================================
   Simulator UI: renders whatever is in window.MODEL.
   Needs: model-config.js, then model-engine.js, then this file.
   ===================================================================== */

(function () {
  const M = window.MODEL;
  const E = window.SimEngine;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0');
  const sign = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero');
  const whenLabel = (when) => Object.entries(when).map(([v, o]) => `${v}-${o}`).join(' + ');
  const TONE_LABEL = { achieved: 'Achieved', reservations: 'With Reservations', missed: 'Missed', pending: 'Select Decisions' };
  const TONE_DESC = { achieved: 'Got their ayuda correctly and fairly', reservations: 'Got their ayuda, but with a delay, risk, or cost', missed: 'Mistreated, or at the risk of it', pending: 'Choose the decisions for this household' };

  const picks = {};

  /* ---------- Load-time check ---------- */
  const check = E.validate(M);
  if (check.errors.length || check.warnings.length) {
    console.group('MODEL check');
    check.errors.forEach((e) => console.error(e));
    check.warnings.forEach((w) => console.warn(w));
    console.groupEnd();
  }
  if (check.errors.length || check.warnings.length) {
    const list = (arr) => `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    $('model-alert').innerHTML =
      (check.errors.length
        ? `<div class="alert error"><strong>model-config.js has ${check.errors.length} error${check.errors.length > 1 ? 's' : ''}.</strong> Affected rules or outcomes will not work as intended.${list(check.errors)}</div>`
        : '') +
      (check.warnings.length
        ? `<details class="alert warning"><summary>${check.warnings.length} model warning${check.warnings.length > 1 ? 's' : ''}</summary>${list(check.warnings)}</details>`
        : '');
  }

  /* ---------- Dynamic counts ---------- */
  const S = E.stats(M);
  document.querySelectorAll('[data-stat]').forEach((el) => {
    const val = el.dataset.stat.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
    if (val != null) el.textContent = val;
  });

  /* ---------- Static renders ---------- */
  function renderPresets() {
    if (!M.PRESETS || !M.PRESETS.length) { $('preset-bar').hidden = true; return; }
    $('preset-list').innerHTML = M.PRESETS.map((p) =>
      `<button type="button" class="preset" data-preset="${esc(p.id)}" title="${esc(p.desc || '')}">${esc(p.name)}</button>`).join('');
  }

  function renderDecisions() {
    $('decision-form').innerHTML = E.varIds(M).map((v) => {
      const V = M.VARS[v];
      const sources = (V.src || []).map((s) => {
        const [k, loc] = String(s).split(/:(.+)/);
        const ref = (M.REFERENCES || {})[k];
        return `<li>${esc(ref ? ref.cite : k)}${loc ? ' ' + esc(loc) + '.' : ''}</li>`;
      }).join('');
      return `
        <fieldset class="decision">
          <legend><span class="var-code">${v}</span>${esc(V.name)}</legend>
          <p class="decision-q">${esc(V.question || '')}</p>
          <div class="option-pair">
            ${E.optKeys(M, v).map((k) => {
              const O = V.options[k];
              return `
              <label class="option">
                <input type="radio" name="${v}" value="${k}">
                <span class="option-body">
                  <span class="option-tag">Option ${k}${O.basis === 'proposed' ? '<em class="basis">Proposed approach</em>' : ''}</span>
                  <span class="option-label">${esc(O.label)}</span>
                  <span class="option-desc">${esc(O.desc || '')}</span>
                </span>
              </label>`;
            }).join('')}
          </div>
          ${sources ? `<details class="sources"><summary>Sources</summary><ul>${sources}</ul></details>` : ''}
        </fieldset>`;
    }).join('');
  }

  function renderLegend() {
    $('legend').innerHTML = M.settings.bands.map((b) =>
      `<span title="${esc(b.desc || '')}"><i class="dot ${b.key}"></i>${b.min}–${b.max} ${esc(b.label)}</span>`).join('');
  }

  function renderSummary() {
    const rows = E.indIds(M).map((k) => {
      const r = S.range[k];
      return `<tr>
        <th scope="row"><abbr title="${esc(M.INDS[k].name)}">${k}</abbr> ${esc(M.INDS[k].name)}</th>
        <td>${r.min}</td><td>${r.max}</td><td>${r.max - r.min}</td><td>${r.mean}</td><td>${r.clampedCombos}</td>
      </tr>`;
    }).join('');
    $('summary-table').innerHTML = `
      <thead><tr><th scope="col">Indicator</th><th scope="col">Min</th><th scope="col">Max</th><th scope="col">Spread</th><th scope="col">Mean</th><th scope="col">Clamped</th></tr></thead>
      <tbody>${rows}</tbody>`;
  }

  /* ---------- Live renders ---------- */
  function renderIndicators(scores) {
    const base = M.settings.baseline;
    const span = M.settings.max - M.settings.min;
    $('indicator-list').innerHTML = E.indIds(M).map((k) => {
      const s = scores[k];
      const delta = s.final - base;
      const pct = ((s.final - M.settings.min) / span) * 100;
      const mid = ((base - M.settings.min) / span) * 100;
      return `
        <li class="indicator">
          <div class="indicator-head">
            <span class="indicator-name" title="${esc(M.INDS[k].desc || '')}"><abbr>${k}</abbr> ${esc(M.INDS[k].name)}</span>
            <span class="indicator-score">${s.final}</span>
          </div>
          <div class="bar"><span class="bar-fill ${s.band.key}" style="width:${pct}%"></span><span class="bar-mid" style="left:${mid}%"></span></div>
          <div class="indicator-meta">
            <span class="badge ${s.band.key}">${esc(s.band.label)}</span>
            <span class="delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta === 0 ? 'No change' : fmt(delta) + ' from start'}</span>
          </div>
        </li>`;
    }).join('');
  }

  function renderPeople() {
    $('household-grid').innerHTML = (M.PEOPLE || []).map((p) => {
      const r = E.person(M, p, picks);
      const body = r.hits.map((h) => `<p>${esc(h.text)}</p>`).join('');
      const hint = r.missing.length
        ? `<p class="hh-hint">Choose ${r.missing.join(' and ')} to see ${r.hits.length ? 'the rest of ' : ''}what happens.</p>`
        : '';
      return `
        <article class="household ${r.tone}">
          <div class="hh-top">
            <h3>${esc(p.name)}</h3>
            <span class="hh-status ${r.tone}" title="${TONE_DESC[r.tone]}">${TONE_LABEL[r.tone]}</span>
          </div>
          <p class="hh-situation">${esc(p.situation || '')}</p>
          <p class="hh-issue"><span>${r.primary.join(' + ')}</span>${esc(p.issue || '')}</p>
          <div class="hh-body">${body}${hint}</div>
        </article>`;
    }).join('');
  }

  function renderInteractions(active) {
    const list = active.filter((r) => r.inter);
    $('interaction-list').innerHTML = list.length
      ? list.map((r) => {
          const total = Object.values(r.e).reduce((a, b) => a + b, 0);
          const effects = Object.entries(r.e).filter(([, w]) => w).map(([k, w]) => `${k} ${fmt(w)}`).join(', ');
          return `
            <div class="interaction ${total >= 0 ? 'up' : 'down'}">
              <div class="interaction-head">
                <strong>${esc(r.id)}</strong>
                <span>${whenLabel(r.when)}</span>
                <span class="interaction-effect">${effects}</span>
              </div>
              <p>${esc(r.b || '')}</p>
            </div>`;
        }).join('')
      : '<p class="empty">No interaction rules are active for the current combination.</p>';
  }

  function renderBreakdown(scores, active) {
    const codes = E.indIds(M);
    const cell = (n) => `<td class="${sign(n)}">${fmt(n)}</td>`;
    const row = (r) => `<tr class="${r.inter ? 'int' : ''}">
      <th scope="row">${esc(r.c || (r.id + ': ' + whenLabel(r.when)))}${r.b ? `<span class="rule-why">${esc(r.b)}</span>` : ''}</th>
      ${codes.map((k) => cell(r.e[k] || 0)).join('')}</tr>`;

    const body =
      `<tr class="start"><th scope="row">Starting score</th>${codes.map(() => `<td>${M.settings.baseline}</td>`).join('')}</tr>` +
      active.filter((r) => !r.inter).map(row).join('') +
      active.filter((r) => r.inter).map(row).join('') +
      `<tr class="total"><th scope="row">Final score</th>${codes.map((k) =>
        `<td class="${scores[k].band.key}"${scores[k].clamped ? ` title="Limited from ${scores[k].raw}"` : ''}>${scores[k].final}${scores[k].clamped ? '*' : ''}</td>`).join('')}</tr>`;

    $('breakdown-table').innerHTML = `
      <thead><tr><th scope="col">Source</th>${codes.map((k) => `<th scope="col" title="${esc(M.INDS[k].name)}">${k}</th>`).join('')}</tr></thead>
      <tbody>${body}</tbody>`;
  }

  function syncPresets() {
    document.querySelectorAll('.preset').forEach((btn) => {
      const p = M.PRESETS.find((x) => x.id === btn.dataset.preset);
      btn.classList.toggle('active', !!p && E.varIds(M).every((v) => picks[v] === p.picks[v]));
    });
  }

  function update() {
    const scores = E.score(M, picks);
    const active = E.activeRules(M, picks);
    $('decision-count').textContent = Object.keys(picks).length;
    renderIndicators(scores);
    renderPeople();
    renderInteractions(active);
    renderBreakdown(scores, active);
    syncPresets();
  }

  function setPicks(next) {
    Object.keys(picks).forEach((k) => delete picks[k]);
    $('decision-form').reset();
    Object.entries(next).forEach(([v, o]) => {
      const input = document.querySelector(`input[name="${v}"][value="${o}"]`);
      if (input) { input.checked = true; picks[v] = o; }
    });
    update();
  }

  /* ---------- Init ---------- */
  renderPresets();
  renderDecisions();
  renderLegend();
  renderSummary();
  update();

  $('decision-form').addEventListener('change', (e) => {
    if (e.target.type === 'radio') { picks[e.target.name] = e.target.value; update(); }
  });
  $('preset-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.preset');
    if (btn) setPicks(M.PRESETS.find((p) => p.id === btn.dataset.preset).picks);
  });
  $('reset-btn').addEventListener('click', () => setPicks({}));
})();
