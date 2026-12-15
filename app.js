export const KEYS = {
  profile: 'wls_profile_v1',
  members: 'wls_members_v1',
  template: 'wls_template_v1',
  logs: 'wls_logs_v1',
  settings: 'wls_settings_v1',
  sidebarCollapsed: 'wls_sidebar_collapsed_v1',
  activeUid: 'wls_last_uid_v1'
};

export const DEFAULT_MSG = `🌿 JAV / JAGRUTI – JAYESH GROUP 🌿
📲 Zoom Meeting Link:
https://zoom.us/j/4455400500?pwd=RYUApHn0bg8jcKn20GLpJqfSr31s2a.1
Meeting ID: 4455400500`;

const FIREBASE_PROJECT_ID = 'wellness-link-studio';

const savedSet = JSON.parse(localStorage.getItem(KEYS.settings) || 'null');

export const state = {
  profile: JSON.parse(localStorage.getItem(KEYS.profile) || 'null'),
  members: JSON.parse(localStorage.getItem(KEYS.members) || '[]'),
  template: localStorage.getItem(KEYS.template) ?? DEFAULT_MSG,
  logs: JSON.parse(localStorage.getItem(KEYS.logs) || '[]'),
  settings: {
    familyMode: savedSet?.familyMode !== undefined ? !!savedSet.familyMode : true
  },
  sidebarCollapsed: localStorage.getItem(KEYS.sidebarCollapsed) === 'true'
};

export const $ = id => document.getElementById(id);

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function cleanPhone(p) {
  const d = String(p || '').replace(/\D+/g, '');
  if (!d) return '';
  if (d.length === 10) return '91' + d;
  if (d.length === 11 && d.startsWith('0')) return '91' + d.slice(1);
  return d;
}

export function extractZoomUrl(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s<>()"']+/gi) || [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;!?*]+$/, '');
    try {
      const u = new URL(cleaned);
      if (/^https?:$/.test(u.protocol) && /(^|\.)zoom\.us$/i.test(u.hostname)) {
        return u.toString();
      }
    } catch {}
  }
  return '';
}

export function makeUname(member) {
  const userFirst = (state.profile?.firstName || '').trim();
  const code = (state.profile?.uplineCode || '').trim();
  const fullOrName = (member.firstName || member.name || '').trim();
  const person = fullOrName.split(/\s+/)[0] || '';

  if (member.isCoach) {
    const hId = (member.herbalifeId || '').trim();
    return [code || 'COACH', person, hId, userFirst].filter(Boolean).join('/');
  }

  if (member.familyMember && state.settings.familyMode) {
    return [code, person, userFirst].filter(Boolean).join('/');
  }

  /* D-1 day counter temporarily commented out:
  const dayNum = Math.max(1, Number(member.dayCount || 1));
  return ['NEW/D-' + dayNum, person, userFirst].filter(Boolean).join('/');
  */

  return ['NEW', person, userFirst].filter(Boolean).join('/');
}

export function makePersonalizedUrl(member) {
  const base = extractZoomUrl(state.template);
  if (!base) return '';
  try {
    const u = new URL(base);
    u.searchParams.set('uname', makeUname(member));
    return u.toString();
  } catch {
    return '';
  }
}

export function makePersonalizedMsg(member) {
  const base = extractZoomUrl(state.template);
  const custom = makePersonalizedUrl(member);
  if (!base || !custom) return '';
  return state.template.split(base).join(custom);
}

function getUserDocId() {
  const p = state.profile;
  if (p?.mobile) {
    const cleaned = cleanPhone(p.mobile);
    if (cleaned) {
      const uid = 'user_' + cleaned;
      localStorage.setItem(KEYS.activeUid, uid);
      return uid;
    }
  }
  const savedUid = localStorage.getItem(KEYS.activeUid);
  if (savedUid) return savedUid;
  if (p?.firstName) {
    return 'user_' + p.firstName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  }
  return 'default_workspace';
}

export function isLoggedIn() {
  const hasUid = !!localStorage.getItem(KEYS.activeUid);
  const hasProfile = !!(state.profile && (state.profile.mobile || state.profile.firstName));
  return hasUid && hasProfile;
}

export function logoutUser() {
  state.profile = null;
  state.members = [];
  state.logs = [];
  localStorage.removeItem(KEYS.profile);
  localStorage.removeItem(KEYS.members);
  localStorage.removeItem(KEYS.logs);
  localStorage.removeItem(KEYS.activeUid);
  window.location.href = 'login.html';
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreValue) } };
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(fsVal) {
  if (!fsVal || typeof fsVal !== 'object') return null;
  if ('nullValue' in fsVal) return null;
  if ('booleanValue' in fsVal) return fsVal.booleanValue;
  if ('integerValue' in fsVal) return Number(fsVal.integerValue);
  if ('doubleValue' in fsVal) return Number(fsVal.doubleValue);
  if ('stringValue' in fsVal) return fsVal.stringValue;
  if ('arrayValue' in fsVal) {
    return (fsVal.arrayValue?.values || []).map(fromFirestoreValue);
  }
  if ('mapValue' in fsVal) {
    const out = {};
    for (const [k, v] of Object.entries(fsVal.mapValue?.fields || {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

export function setCloudBadge(text) {
  const el = $('cloudBadge');
  if (el) el.textContent = text;
}

export function refreshBadges() {
  const sum = $('sidebarSummary');
  if (sum) sum.textContent = `Members: ${state.members.length} | Sent: ${state.logs.length}`;
  const badge = $('userBadge');
  if (badge) {
    badge.textContent = state.profile?.firstName
      ? `${state.profile.firstName}${state.profile.uplineCode ? ' (' + state.profile.uplineCode + ')' : ''}`
      : 'No Profile';
  }
}

export function saveLocalOnly() {
  localStorage.setItem(KEYS.profile, JSON.stringify(state.profile));
  localStorage.setItem(KEYS.members, JSON.stringify(state.members));
  localStorage.setItem(KEYS.template, state.template);
  localStorage.setItem(KEYS.logs, JSON.stringify(state.logs));
  localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
  localStorage.setItem(KEYS.sidebarCollapsed, String(!!state.sidebarCollapsed));
}

export async function syncToCloud() {
  try {
    setCloudBadge('Cloud: Saving...');
    const docUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(getUserDocId())}`;
    const payload = {
      fields: {
        profile: toFirestoreValue(state.profile),
        members: toFirestoreValue(state.members),
        template: toFirestoreValue(state.template),
        logs: toFirestoreValue(state.logs.slice(0, 200)),
        settings: toFirestoreValue(state.settings),
        updatedAt: toFirestoreValue(new Date().toISOString())
      }
    };
    const res = await fetch(docUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    setCloudBadge('Cloud: Synced ✅');
  } catch (err) {
    console.warn('Firestore sync warning:', err);
    setCloudBadge('Cloud: Local Saved');
  }
}

export async function save() {
  saveLocalOnly();
  refreshBadges();
  await syncToCloud();
}

export async function loadFromCloud(onDataUpdated) {
  try {
    setCloudBadge('Cloud: Checking...');
    const docUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(getUserDocId())}`;
    const res = await fetch(docUrl);
    if (res.status === 404) {
      setCloudBadge('Cloud: Ready ✅');
      return;
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const fields = data?.fields;
    if (fields) {
      const p = fromFirestoreValue(fields.profile);
      const m = fromFirestoreValue(fields.members);
      const t = fromFirestoreValue(fields.template);
      const l = fromFirestoreValue(fields.logs);
      const s = fromFirestoreValue(fields.settings);

      if (p) state.profile = p;
      if (Array.isArray(m)) state.members = m;
      if (typeof t === 'string') state.template = t;
      if (Array.isArray(l)) state.logs = l;
      if (s && typeof s === 'object') {
        state.settings.familyMode = s.familyMode !== undefined ? !!s.familyMode : true;
      }
      saveLocalOnly();
      refreshBadges();
      if (typeof onDataUpdated === 'function') onDataUpdated();
    }
    setCloudBadge('Cloud: Ready ✅');
  } catch (err) {
    console.warn('Firestore load warning:', err);
    setCloudBadge('Cloud: Local Ready');
  }
}

export async function loginUser(mobileInput, passwordInput) {
  const cleanMob = cleanPhone(mobileInput);
  if (!cleanMob) return { ok: false, error: 'Enter a valid mobile number.' };

  const uid = 'user_' + cleanMob;
  const baseUsersUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users`;

  try {
    const res = await fetch(`${baseUsersUrl}/${encodeURIComponent(uid)}`);
    let fields = null;
    let foundFromLegacy = false;

    if (res.ok) {
      const data = await res.json();
      fields = data?.fields || null;
    }

    let p = fields ? fromFirestoreValue(fields.profile) : null;
    let m = fields ? fromFirestoreValue(fields.members) : [];
    let t = fields ? fromFirestoreValue(fields.template) : null;
    let l = fields ? fromFirestoreValue(fields.logs) : [];
    let s = fields ? fromFirestoreValue(fields.settings) : null;

    // If members list is empty, scan the entire 'users' collection for any existing member list
    if (!Array.isArray(m) || m.length === 0) {
      const listRes = await fetch(`${baseUsersUrl}?pageSize=50`);
      if (listRes.ok) {
        const listData = await listRes.json();
        const docs = listData?.documents || [];
        let bestDoc = null;

        for (const d of docs) {
          const lf = d?.fields || {};
          const lm = fromFirestoreValue(lf.members);
          const lp = fromFirestoreValue(lf.profile);
          if (Array.isArray(lm) && lm.length > 0) {
            const isHardikDoc =
              (lp?.firstName || '').toLowerCase().includes('hardik') ||
              (lp?.mobile || '').includes(cleanMob.slice(-10)) ||
              d.name.endsWith('/default_workspace') ||
              d.name.endsWith('/user_hardik');

            if (isHardikDoc) {
              bestDoc = lf;
              break;
            }
            if (!bestDoc) bestDoc = lf;
          }
        }

        if (bestDoc) {
          const lp = fromFirestoreValue(bestDoc.profile);
          const lm = fromFirestoreValue(bestDoc.members);
          if (!p && lp) p = lp;
          if (Array.isArray(lm) && lm.length > 0) m = lm;
          if (!t) t = fromFirestoreValue(bestDoc.template);
          if (!Array.isArray(l) || l.length === 0) l = fromFirestoreValue(bestDoc.logs) || [];
          if (!s) s = fromFirestoreValue(bestDoc.settings);
          foundFromLegacy = true;
        }
      }
    }

    if (!p && (!Array.isArray(m) || m.length === 0)) {
      return { ok: false, error: 'Account not found. Please switch to "New User Sign Up".' };
    }

    if (!p) {
      p = { firstName: 'Hardik', lastName: 'Nandha', mobile: cleanMob };
    }

    let needsCloudSave = foundFromLegacy;
    const chosenPin = String(passwordInput || '').trim();

    if (!p.password) {
      if (chosenPin.length < 4) {
        return {
          ok: false,
          error: 'Tamaro juno data mali gayo che! Upar Password box ma navo Password/PIN (min 4 digits) lakhi fari Login dabavo.'
        };
      }
      p.password = chosenPin;
      needsCloudSave = true;
    } else if (String(p.password) !== chosenPin) {
      return { ok: false, error: 'Incorrect Password / PIN.' };
    }

    state.profile = { ...p, mobile: cleanMob };
    state.members = Array.isArray(m) ? m : [];
    state.template = typeof t === 'string' ? t : DEFAULT_MSG;
    state.logs = Array.isArray(l) ? l : [];
    state.settings = {
      familyMode: s && typeof s === 'object' && s.familyMode !== undefined ? !!s.familyMode : true
    };

    localStorage.setItem(KEYS.activeUid, uid);
    saveLocalOnly();

    if (needsCloudSave) {
      await syncToCloud();
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Network error: ' + (err?.message || err) };
  }
}

export async function registerNewUser(profileInput) {
  const cleanMob = cleanPhone(profileInput.mobile);
  if (!cleanMob || cleanMob.length < 10) {
    return { ok: false, error: 'Please enter a valid mobile number.' };
  }

  const uid = 'user_' + cleanMob;
  const docUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;

  try {
    const checkRes = await fetch(docUrl);
    if (checkRes.ok) {
      return { ok: false, error: 'This mobile number is already registered. Please use Login.' };
    }

    state.profile = {
      firstName: (profileInput.firstName || '').trim(),
      lastName: (profileInput.lastName || '').trim(),
      mobile: cleanMob,
      password: (profileInput.password || '').trim(),
      email: (profileInput.email || '').trim(),
      dob: (profileInput.dob || '').trim(),
      herbalifeId: (profileInput.herbalifeId || '').trim(),
      uplineCode: (profileInput.uplineCode || '').trim(),
      city: (profileInput.city || '').trim(),
      state: (profileInput.state || '').trim(),
      pinCode: (profileInput.pinCode || '').trim(),
      address: (profileInput.address || '').trim()
    };
    state.members = [];
    state.logs = [];
    state.template = DEFAULT_MSG;
    state.settings = { familyMode: true };

    localStorage.setItem(KEYS.activeUid, uid);
    await save();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Could not create account: ' + (err?.message || err) };
  }
}

export function initShell(activeKey, pageTitleText) {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
    return document.createElement('div');
  }

  document.body.innerHTML = `
    <div class="backdrop" id="backdrop"></div>
    <div class="layout">
      <aside class="sidebar ${state.sidebarCollapsed ? 'collapsed' : ''}" id="sidebar">
        <div>
          <div class="brand">
            <div class="logo">🌿</div>
            <div class="hide-when-collapsed">Wellness Link</div>
          </div>
          <nav class="side-nav">
            <a href="queue.html" class="nav-link ${activeKey === 'queue' ? 'active' : ''}">📤 <span class="hide-when-collapsed">Send Link &amp; Queue</span></a>
            <a href="members.html" class="nav-link ${activeKey === 'members' ? 'active' : ''}">👥 <span class="hide-when-collapsed">Members &amp; Flags</span></a>
            <a href="profile.html" class="nav-link ${activeKey === 'profile' ? 'active' : ''}">👤 <span class="hide-when-collapsed">Profile &amp; Settings</span></a>
            <a href="logs.html" class="nav-link ${activeKey === 'logs' ? 'active' : ''}">🗂️ <span class="hide-when-collapsed">Sent Link Logs</span></a>
          </nav>
        </div>
        <div class="sub hide-when-collapsed" id="sidebarSummary">Members: 0 | Sent: 0</div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="toggle-btn" id="menuBtn">☰ Menu</button>
            <h1 id="pageTitle">${esc(pageTitleText)}</h1>
          </div>
          <div class="topbar-right">
            <span class="pill" id="cloudBadge">Cloud: Ready</span>
            <span class="pill" id="userBadge">No Profile</span>
          </div>
        </header>

        <main class="content">
          <div class="guide-box">
            <svg width="92" height="68" viewBox="0 0 92 68" fill="none" aria-hidden="true">
              <rect width="92" height="68" rx="10" fill="#d9eee0" />
              <circle cx="46" cy="34" r="20" fill="#bfe2cb" />
              <path d="M46 48C46 36 37 26 25 26C25 38 34 48 46 48Z" fill="#2b7a52" />
              <path d="M46 48C46 36 55 26 67 26C67 38 58 48 46 48Z" fill="#46a374" />
            </svg>
            <div>
              <strong>Easy Steps</strong>
              <div class="guide-steps">
                <div class="step-pill"><strong>1. Paste Link</strong>Keep Zoom link in message.</div>
                <div class="step-pill"><strong>2. Pick Member</strong>Add or tick member in list.</div>
                <div class="step-pill"><strong>3. Send &amp; Next</strong>Open WhatsApp &amp; mark sent.</div>
              </div>
            </div>
          </div>

          <div id="pageRoot" style="display:grid; gap:14px;"></div>
        </main>
      </div>
    </div>
  `;

  $('menuBtn').addEventListener('click', () => {
    if (window.innerWidth <= 860) {
      $('sidebar').classList.toggle('mobile-open');
      $('backdrop').classList.toggle('open', $('sidebar').classList.contains('mobile-open'));
    } else {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      $('sidebar').classList.toggle('collapsed', state.sidebarCollapsed);
      saveLocalOnly();
    }
  });

  $('backdrop').addEventListener('click', () => {
    $('sidebar').classList.remove('mobile-open');
    $('backdrop').classList.remove('open');
  });

  refreshBadges();
  return $('pageRoot');
}
