(function () {
  'use strict';

  // Uses shared_builds (INSERT + SELECT only).
  // Community builds:  payload._community = 'true', payload._fp = fingerprint
  // Like records:      payload._like = 'true', payload._buildId, payload._fp
  // Delete markers:    payload._deleted = 'true', payload._buildId, payload._fp

  let _allBuilds   = [];
  let _likedSet    = new Set();
  let _sortMode    = 'likes';
  let _searchQuery = '';
  let _searchT     = null;  // debounce handle for the search box
  let _classFilter = 'all';
  let _loaded      = false;
  let _filterOpen  = false;

  // ── Super classes ─────────────────────────────────────────────────────────────
  // Grouped by base class; suffix encodes alignment path: (Or)thodox / (N)eutral / (Ch)aotic
  const SUPER_CLASSES = [
    'Ranger (Or)', 'Rogue (N)', 'Assassin (Ch)',
    'Paladin (Or)', 'Blade Dancer (N)', 'Berserker (Ch)',
    'Elementalist (Or)', 'Hexer (N)', 'Necromancer (Ch)',
    'Monk (Or)', 'Brawler (N)', 'Darkwraith (Ch)',
    'Saint (Or)', 'Lancer (N)', 'Impaler (Ch)',
    'Lionheart (N)', 'Apostate (Ch)', 'Citadel (Or)', 'Arbiter (N)'
  ];
  function _supPath(sup) {
    const m = /\((Or|N|Ch)\)\s*$/.exec(sup || '');
    return m ? m[1].toLowerCase() : '';
  }
  function _supShort(sup) {
    return String(sup || '').replace(/\s*\((Or|N|Ch)\)\s*$/, '');
  }
  // Decode identity fields (super class etc.) from a packed build blob
  function _peekBlob(d) {
    if (!d || typeof window._builderPeekBlob !== 'function') return null;
    return window._builderPeekBlob(d);
  }

  // ── Fingerprint ───────────────────────────────────────────────────────────────
  function _getFingerprint() {
    let fp = localStorage.getItem('alb_visitor');
    if (!fp) {
      fp = 'fp_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('alb_visitor', fp);
    }
    return fp;
  }

  function _loadLikedCache() {
    try { const r = localStorage.getItem('alb_liked_builds'); if (r) _likedSet = new Set(JSON.parse(r)); } catch (_) {}
  }
  function _saveLikedCache() {
    try { localStorage.setItem('alb_liked_builds', JSON.stringify([..._likedSet])); } catch (_) {}
  }

  // ── Parse share link → build code ────────────────────────────────────────────
  function _parseBuildLink(raw) {
    raw = raw.trim();
    try {
      const url = new URL(raw.includes('://') ? raw : 'https://x.com?' + raw.replace(/^\?/, ''));
      const id = url.searchParams.get('id');
      if (id) return id;
    } catch (_) {}
    if (raw.startsWith('bz_') || raw.startsWith('b_')) return raw;
    if (/^[A-Za-z0-9_-]{4,60}$/.test(raw)) return raw;
    return null;
  }

  // ── Decode build code ─────────────────────────────────────────────────────────
  // Parses a share code and returns a small metadata object used for the submit form autofill.
  // Keys: d = raw build data, n = build name, summ = summary HTML, summc = summary text colour
  async function _resolveMeta(code) {
    if (typeof window._builderParseBuildCode !== 'function') return null;
    try {
      const p = await window._builderParseBuildCode(code);
      if (!p) return null;
      return { d: p.d, n: (p.n !== 'Untitled' ? p.n : null), summ: p.summ || null, summc: p.summc || '#dddddd' };
    } catch (_) { return null; }
  }

  // ── Fetch builds + like counts + deleted set ──────────────────────────────────
  async function _fetchBuilds() {
    const sb = window._sbClient;
    if (!sb) return null;

    // Newest first (the server dates every row now), so a new upload is always
    // in the page and a pile of old junk rows cannot push it out.
    const buildsRes = await sb.from('shared_builds').select('id, payload, created_at')
      .filter('payload->>_community', 'eq', 'true').order('created_at', { ascending: false }).limit(300);
    if (buildsRes.error) { console.error('[builds] fetch error:', buildsRes.error.message); return null; }

    const fp = _getFingerprint();
    const counts  = {};
    const deleted = new Set();

    // Likes and delete markers for exactly the builds on this page, one row
    // each (build_meta, supabase/lockdown2.sql). Downloading every like and
    // marker in one capped query let a flood of fake likes push the markers
    // out of the result, and deleted builds came back.
    const ids = (buildsRes.data || []).map(r => r.id);
    const metaRes = ids.length ? await sb.rpc('build_meta', { p_ids: ids, p_fp: fp }) : { data: [] };
    if (!metaRes.error) {
      (metaRes.data || []).forEach(m => {
        counts[m.build_id] = Number(m.likes) || 0;
        if (m.deleted) deleted.add(m.build_id);
        if (m.liked) _likedSet.add(m.build_id);
      });
    } else {
      // The function is not there yet (the SQL has not been run): the old way.
      const old = await sb.from('shared_builds').select('payload')
        .or('payload->>_like.eq.true,payload->>_deleted.eq.true').limit(10000);
      (old.data || []).forEach(row => {
        const p = row.payload;
        if (p._like === 'true' && p._buildId) {
          counts[p._buildId] = (counts[p._buildId] || 0) + 1;
          if (p._fp === fp) _likedSet.add(p._buildId);
        }
        if (p._deleted === 'true' && p._buildId) deleted.add(p._buildId);
      });
    }
    _saveLikedCache();

    return (buildsRes.data || [])
      .filter(row => !deleted.has(row.id))
      .map(row => {
        const peek = _peekBlob(row.payload.d);
        const b = {
          id:           row.id,
          build_code:   row.id,
          build_name:   row.payload._displayName || row.payload.n || 'Untitled',
          build_summary:row.payload.summ || null,
          submitted_by: row.payload._submittedBy || 'Anonymous',
          fp:           row.payload._fp || null,
          owner_id:     row.payload._ownerId || null,
          cls:          peek?.cls || null,
          sup:          peek?.sup || null,
          likes:        counts[row.id] || 0,
          created_at:   row.created_at
        };
        // Derived once here rather than per render. _render runs on every
        // keystroke, class chip and sort toggle, and none of these three change
        // between renders: the sanitiser builds a whole DOMParser document per
        // summary, the sort allocated two Date objects per comparison, and the
        // search lowercased all four fields per build per character.
        b._summHtml = b.build_summary ? _sanitizeSumm(b.build_summary) : '';
        b._ts       = Date.parse(b.created_at) || 0;
        b._hay      = [b.build_name, b.build_summary, b.submitted_by, b.sup]
                        .map(v => (v || '').toLowerCase());
        return b;
      });
  }

  // ── Link autofill ─────────────────────────────────────────────────────────────
  function _setupLinkAutofill() {
    const linkEl = document.getElementById('blds-link-input');
    const nameEl = document.getElementById('blds-name-input');
    const descEl = document.getElementById('blds-desc-input');
    if (!linkEl) return;
    async function tryAutofill() {
      const code = _parseBuildLink(linkEl.value);
      if (!code) return;
      const meta = await _resolveMeta(code);
      if (!meta) return;
      if (nameEl && !nameEl.value.trim() && meta.n)    nameEl.value = meta.n;
      if (descEl && !descEl.value.trim() && meta.summ) descEl.value = meta.summ;
    }
    linkEl.addEventListener('paste', () => setTimeout(tryAutofill, 50));
    linkEl.addEventListener('blur', tryAutofill);
  }

  // ── Ownership check ───────────────────────────────────────────────────────────
  // Decides whether to DRAW the delete button, by the same rule the database
  // applies to the delete marker (supabase/lockdown2.sql): the signed-in
  // account that uploaded the build, whose id the database itself wrote into
  // the payload. Older uploads have no owner and are the admin's to remove.
  function _isOwner(build) {
    const userId = typeof window._sbGetUserId === 'function' ? window._sbGetUserId() : null;
    return !!(userId && build.owner_id && build.owner_id === userId);
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  function _esc(s) {
    return String(s || '').replace(/[\u202A-\u202E\u2066-\u2069]/g, '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // For values interpolated into a JS string inside an inline onclick attribute.
  // HTML entities are decoded before the JS runs, so escaping alone isn't enough —
  // strip quotes/backslashes (JS-string breakout) then HTML-escape (attribute breakout).
  function _escAttrJs(s) {
    return _esc(String(s == null ? '' : s).replace(/['"\\]/g, ''));
  }

  // Sanitize build summary HTML — XSS prevention. Shared implementation lives in
  // core.js (window._sanitizeSummHtml): whitelists block structure (div/p),
  // colour (span/font), inline emphasis (b/strong/i/em/u) and <br>,
  // unwraps everything else to plain text. Runs before injecting into innerHTML.
  function _sanitizeSumm(html) {
    return window._sanitizeSummHtml ? window._sanitizeSummHtml(html) : _esc(html);
  }

  function _buildCard(b) {
    const liked   = _likedSet.has(b.id);
    const owner   = _isOwner(b);
    const isAdmin = typeof window._sbIsAdmin === 'function' && window._sbIsAdmin();
    const date    = new Date(b.created_at).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' });
    const canRemove = owner || isAdmin;
    const safeId = _escAttrJs(b.id); // row ids come from the DB and aren't guaranteed clean
    const clsLabel = b.sup ? _supShort(b.sup) : (b.cls || null);
    const clsBadge = clsLabel
      ? `<span class="blds-card-class${b.sup ? ' blds-path-' + _supPath(b.sup) : ''}">✦ ${_esc(clsLabel)}</span>`
      : '';
    return `
      <div class="blds-card" data-id="${_esc(b.id)}">
        <div class="blds-card-body">
          <div class="blds-card-name-row">
            <div class="blds-card-name">${_esc(b.build_name)}</div>
            ${clsBadge}
          </div>
          ${b._summHtml ? `<div class="blds-card-summary">${b._summHtml}</div>` : ''}
          <div class="blds-card-meta">
            <span class="blds-card-by">by ${_esc(b.submitted_by)}</span>
            <span class="blds-card-dot">·</span>
            <span class="blds-card-date">${date}</span>
          </div>
        </div>
        <div class="blds-card-actions">
          <button class="blds-open-btn" onclick="window._buildsOpen('${_escAttrJs(b.build_code)}')">Open in Builder</button>
          <button class="blds-like-btn${liked ? ' liked' : ''}" onclick="window._buildsToggleLike('${safeId}', this)" title="${liked ? 'Unlike' : 'Like'}">
            <span class="blds-like-icon">${liked ? '♥' : '♡'}</span>
            <span class="blds-like-count">${b.likes}</span>
          </button>
          ${canRemove ? `<button class="blds-delete-btn${isAdmin && !owner ? ' blds-delete-btn--admin' : ''}" onclick="window._buildsDelete('${safeId}', this)" title="${isAdmin && !owner ? 'Remove (admin)' : 'Delete your build'}">✕</button>` : ''}
        </div>
      </div>`;
  }

  function _render() {
    const list = document.getElementById('blds-list');
    if (!list) return;
    let builds = [..._allBuilds];
    if (_classFilter !== 'all') builds = builds.filter(b => b.sup === _classFilter);
    if (_searchQuery) {
      const q = _searchQuery.toLowerCase();
      // Still four separate fields, not one joined string: joining them would
      // let a query match across a field boundary and change what matches.
      builds = builds.filter(b => b._hay.some(h => h.includes(q)));
    }
    builds.sort((a, b) => _sortMode === 'newest'
      ? b._ts - a._ts
      : (b.likes || 0) - (a.likes || 0)
    );
    if (!builds.length) {
      const filtered = _searchQuery || _classFilter !== 'all';
      list.innerHTML = `<div class="blds-state">${filtered ? 'No builds match your filters.' : 'No builds yet — be the first to share one!'}</div>`;
      return;
    }
    list.innerHTML = builds.map(_buildCard).join('');
  }

  // ── Super class filter chips ──────────────────────────────────────────────────
  function _renderClassChips() {
    const wrap = document.getElementById('blds-class-chips');
    if (!wrap) return;
    const counts = {};
    _allBuilds.forEach(b => { if (b.sup) counts[b.sup] = (counts[b.sup] || 0) + 1; });
    const chip = (value, label, path) => {
      const active = _classFilter === value;
      const n      = value === 'all' ? _allBuilds.length : (counts[value] || 0);
      return `<button class="blds-chip blds-class-chip${active ? ' active' : ''}"
        onclick="window._buildsSetClass('${value.replace(/'/g, '')}', this)">
        ${path ? `<span class="blds-chip-dot blds-dot-${path}"></span>` : ''}${_esc(label)}${n ? `<span class="blds-chip-count">${n}</span>` : ''}
      </button>`;
    };
    wrap.innerHTML = chip('all', 'All', '') +
      SUPER_CLASSES.map(sc => chip(sc, _supShort(sc), _supPath(sc))).join('');
  }

  // ── Public API ────────────────────────────────────────────────────────────────
  let _autofillReady = false;
  window._buildsLoad = async function () {
    if (_loaded) { _render(); return; }
    const list = document.getElementById('blds-list');
    if (list) list.innerHTML = '<div class="blds-state">Loading builds…</div>';
    _loadLikedCache();
    if (!_autofillReady) { _setupLinkAutofill(); _autofillReady = true; }
    const got = await _fetchBuilds().catch(e => { console.error('[builds] fetch error:', e); return null; });
    if (!got) {   // not the same thing as "no builds yet", and worth another try
      if (list) list.innerHTML = '<div class="load-failed" role="alert">Couldn’t load the builds. Check your connection and try again.<button type="button" onclick="window._buildsLoad()">Try again</button></div>';
      return;
    }
    _allBuilds = got;
    _loaded    = true;
    _renderClassChips();
    _render();
  };

  // Typing a 6-letter query rebuilt the entire list six times. The query is
  // stored immediately so any other render in flight uses it; only the redraw
  // waits.
  window._buildsSearch = function (q) {
    _searchQuery = q;
    clearTimeout(_searchT);
    _searchT = setTimeout(_render, 120);
  };

  window._buildsSetClass = function (value, btn) {
    _classFilter = value;
    document.querySelectorAll('.blds-class-chip').forEach(c => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
    _render();
  };

  window._buildsToggleFilter = function () {
    _filterOpen = !_filterOpen;
    const panel = document.getElementById('blds-filter-panel');
    const btn   = document.querySelector('.blds-filter-btn');
    if (panel) panel.style.display = _filterOpen ? 'flex' : 'none';
    if (btn)   btn.classList.toggle('active', _filterOpen);
  };

  window._buildsSetSort = function (mode, btn) {
    _sortMode = mode;
    document.querySelectorAll('.blds-chip').forEach(c => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
    _render();
  };

  window._buildsSubmit = async function () {
    const sb        = window._sbClient;
    const linkEl    = document.getElementById('blds-link-input');
    const nameEl    = document.getElementById('blds-name-input');
    const descEl    = document.getElementById('blds-desc-input');
    const submitBtn = document.querySelector('.blds-submit-btn');
    if (!linkEl || !nameEl) return;

    const raw  = (linkEl.value  || '').trim();
    const desc = (descEl?.value || '').trim();
    if (!raw) { _toast('Paste a share link or build code.', 'err'); return; }
    if (!sb)  { _toast('Not connected — try again shortly.', 'err'); return; }

    const code = _parseBuildLink(raw);
    if (!code) { _toast('Could not parse that link.', 'err'); return; }

    submitBtn.disabled    = true;
    submitBtn.textContent = 'Resolving…';

    const meta = await _resolveMeta(code);
    let name = (nameEl.value || '').trim();
    if (!name && meta?.n) name = meta.n;
    const summary = desc || meta?.summ || null;

    if (!name || !meta?.d) {
      submitBtn.disabled    = false;
      submitBtn.textContent = 'Upload';
      _toast(name ? 'Could not decode build. Check the link.' : 'Enter a build name.', 'err');
      return;
    }

    submitBtn.textContent = 'Uploading…';
    const fp          = _getFingerprint();
    const submittedBy = (typeof window._sbGetUsername === 'function' && window._sbGetUsername()) || 'Anonymous';
    // The account that uploaded it, when there is one. The database lets only
    // this account (or an admin) write the delete marker for the build
    // (supabase/lockdown2.sql); the fingerprint alone proves nothing, since
    // it is public in the payload and anyone could send it back.
    const ownerId     = (typeof window._sbGetUserId === 'function' && window._sbGetUserId()) || null;

    const communityPayload = {
      d: meta.d, n: meta.n || name, summ: summary, summc: meta.summc || '#dddddd',
      _community: 'true', _displayName: name, _submittedBy: submittedBy, _fp: fp,
      ...(ownerId ? { _ownerId: ownerId } : {})
    };

    const newId = typeof window._saveSharedBuild === 'function'
      ? await window._saveSharedBuild(communityPayload) : null;

    submitBtn.disabled    = false;
    submitBtn.textContent = 'Upload';

    if (!newId) { _toast('Upload failed. Try again.', 'err'); return; }

    // Reload rather than splice in a local copy: the row now carries what the
    // database stamped (owner, credited name), and the list's derived search,
    // sort and summary fields are built in one place.
    // (A failed reload keeps the list that was showing.)
    linkEl.value = ''; nameEl.value = ''; if (descEl) descEl.value = '';
    _allBuilds = (await _fetchBuilds()) || _allBuilds;
    _toast('Build uploaded!', 'ok');
    _renderClassChips();
    _render();
  };

  window._buildsDelete = async function (buildId, btn) {
    const isAdmin = typeof window._sbIsAdmin === 'function' && window._sbIsAdmin();
    const msg = isAdmin && !_isOwner(_allBuilds.find(b => b.id === buildId) || {})
      ? 'Remove this build as admin? This cannot be undone.'
      : 'Delete this build? This cannot be undone.';
    if (!confirm(msg)) return;
    const sb = window._sbClient;
    const fp = _getFingerprint();

    // Insert the delete marker first. The database accepts it only from the
    // uploading account or an admin (supabase/lockdown2.sql); a refusal is
    // shown rather than hidden, since the button was drawn on a client-side
    // guess (fingerprint or name) that the server does not take as proof.
    if (sb) {
      const markerId = 'del-' + buildId.slice(0, 16) + '-' + Date.now().toString(36);
      const { error } = await sb.from('shared_builds').insert({
        id: markerId,
        payload: { _deleted: 'true', _buildId: buildId, _fp: fp }
      });
      if (error) {
        const msg = /row-level security/i.test(error.message)
          ? 'Only the account that uploaded this build (signed in) or an admin can remove it.'
          : 'Could not remove: ' + error.message;
        _toast(msg, 'err');
        // The toast sits by the upload form; say it on the card too.
        if (btn) { btn.title = msg; btn.textContent = '!'; btn.disabled = true; }
        return;
      }
    }

    _allBuilds = _allBuilds.filter(b => b.id !== buildId);
    _renderClassChips();
    _render();
  };

  function _toast(msg, type) {
    const el = document.getElementById('blds-submit-msg');
    if (!el) return;
    el.textContent = msg;
    el.className = 'blds-submit-msg ' + (type === 'err' ? 'blds-msg-err' : 'blds-msg-ok');
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  window._buildsOpen = function (code) {
    const base = location.origin + location.pathname;
    window.open(`${base}?id=${encodeURIComponent(code)}#builder`, '_blank');
  };

  window._buildsToggleLike = async function (buildId, btn) {
    const sb      = window._sbClient;
    const fp      = _getFingerprint();
    const countEl = btn.querySelector('.blds-like-count');
    const iconEl  = btn.querySelector('.blds-like-icon');
    const build   = _allBuilds.find(b => b.id === buildId);
    const already = _likedSet.has(buildId);

    if (already) {
      _likedSet.delete(buildId);
      btn.classList.remove('liked');
      if (iconEl) iconEl.textContent = '♡';
      if (build) { build.likes = Math.max(0, (build.likes || 1) - 1); if (countEl) countEl.textContent = build.likes; }
    } else {
      _likedSet.add(buildId);
      btn.classList.add('liked');
      if (iconEl) iconEl.textContent = '♥';
      if (build) { build.likes = (build.likes || 0) + 1; if (countEl) countEl.textContent = build.likes; }
      if (sb) {
        const likeId = 'like-' + buildId.slice(0, 12) + '-' + fp.slice(0, 8) + '-' + Date.now().toString(36);
        await sb.from('shared_builds').insert({ id: likeId, payload: { _like: 'true', _buildId: buildId, _fp: fp } });
      }
    }
    _saveLikedCache();
  };

})();
