/* The guide pages' two extras: tables that sort by any column, and the damage
   calculator. Without this file the pages still read in full. */
(function () {
  'use strict';

  document.querySelectorAll('table.sortable').forEach(function (table) {
    var body = table.tBodies[0], heads = [].slice.call(table.tHead.rows[0].cells);
    var value = function (row, i) { var c = row.cells[i], v = c.getAttribute('data-v'); return v !== null ? +v : heads[i].classList.contains('num') ? parseFloat(c.textContent) : c.textContent.trim(); };
    heads.forEach(function (th, i) {
      var button = document.createElement('button');
      button.type = 'button'; button.textContent = th.textContent; th.textContent = ''; th.appendChild(button);
      button.addEventListener('click', function () {
        var now = th.getAttribute('aria-sort'), down = now ? now === 'ascending' : th.classList.contains('num'), dir = down ? -1 : 1;   // numbers start with the largest
        [].slice.call(body.rows).map(function (r) { return [value(r, i), r]; }).sort(function (a, b) {
          var x = a[0], y = b[0];
          return dir * (isNaN(x) || isNaN(y) ? String(x).localeCompare(String(y)) : x - y);
        }).forEach(function (r) { body.appendChild(r[1]); });
        heads.forEach(function (h) { h.removeAttribute('aria-sort'); });
        th.setAttribute('aria-sort', down ? 'descending' : 'ascending');
      });
    });
  });

  // The same steps as js/builder.js: scale, one sum of bonuses, boss, statuses, crit.
  function damage(o) {
    var scaled = o.base * (1 + o.stat / o.div), sum = scaled * Math.max(0, 1 + o.multi / 100), hit = sum * o.boss * o.status, cc = Math.max(0, o.cc);
    var avg = cc <= 100 ? 1 + cc / 100 * (o.cm - 1) : o.cm + (Math.floor(cc / 100) - 1) + (cc % 100) / 100;
    return { scaled: scaled, sum: sum, hit: hit, crit: hit * o.cm, average: hit * avg };
  }
  window._pageDamage = damage;

  var form = document.getElementById('dmg-calc');
  if (!form) return;
  var out = document.getElementById('dmg-out');
  var show = function (v) { return (Math.round(v * 10) / 10).toLocaleString('en-US'); };
  function update() {
    var num = function (n) { var v = parseFloat(form.elements[n].value); return isFinite(v) ? v : 0; };
    var type = form.elements.type.value, res = JSON.parse(form.elements.boss.value)[type], boss = res === undefined ? 1 : res, status = 1;
    [].forEach.call(form.querySelectorAll('[name=st]'), function (c) {
      var fits = !c.dataset.only || c.dataset.only.split(',').indexOf(type) !== -1;
      c.disabled = !fits; c.parentNode.classList.toggle('off', !fits);
      if (c.checked && fits) status *= +c.value;
    });
    if (num('div') <= 0 || num('hits') < 1 || num('base') < 0) { out.textContent = 'Scaling must be above 0, and there has to be at least one hit.'; return; }
    var hits = Math.floor(num('hits')), d = damage({ base: num('base'), stat: num('stat'), div: num('div'), multi: num('multi'), boss: boss, status: status, cc: num('cc'), cm: num('cm') });
    if (boss < 0) { out.innerHTML = 'This target is <strong>healed</strong> by ' + type + ' damage.'; return; }
    out.innerHTML = 'Normal hit <strong>' + show(d.hit * hits) + '</strong> · Crit <strong>' + show(d.crit * hits) + '</strong> · Average <strong>' + show(d.average * hits) + '</strong><br>'
      + show(d.scaled) + ' after scaling → ' + show(d.sum) + ' with your bonuses → ×' + boss + ' from the target → ×' + (Math.round(status * 1000) / 1000) + ' from statuses' + (hits > 1 ? ' → × ' + hits + ' hits' : '');
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();
