import {
  FIREBASE_PROJECT_ID, toFirestoreValue, fromFirestoreValue,
  getUserDocUrl, fetchUserDataFromDb, pushUserDataToDb
} from './db.js';

export const KEYS = {
  profile: 'wls_profile_v1',
  members: 'wls_members_v1',
  template: 'wls_template_v1',
  logs: 'wls_logs_v1',
  settings: 'wls_settings_v1',
  accBatches: 'wls_acc_batches_v1',
  sidebarCollapsed: 'wls_sidebar_collapsed_v1',
  activeUid: 'wls_last_uid_v1'
};

export const DEFAULT_MSG = `🌿 JAV / JAGRUTI – JAYESH GROUP 🌿
📲 Zoom Meeting Link:
https://zoom.us/j/4455400500?pwd=RYUApHn0bg8jcKn20GLpJqfSr31s2a.1
Meeting ID: 4455400500`;

const savedSet = JSON.parse(localStorage.getItem(KEYS.settings) || 'null');

export const state = {
  profile: JSON.parse(localStorage.getItem(KEYS.profile) || 'null'),
  members: JSON.parse(localStorage.getItem(KEYS.members) || '[]'),
  template: localStorage.getItem(KEYS.template) ?? DEFAULT_MSG,
  logs: JSON.parse(localStorage.getItem(KEYS.logs) || '[]'),
  accBatches: JSON.parse(localStorage.getItem(KEYS.accBatches) || '{}'),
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
  let d = String(p || '').replace(/\D+/g, '');
  if (!d) return '';
  if (d.length === 11 && d.startsWith('0')) {
    d = '91' + d.slice(1);
  } else if (d.length === 10) {
    d = '91' + d;
  }
  return d;
}

export function isValidPhone(p) {
  const c = cleanPhone(p);
  return c.length >= 10 && c.length <= 15;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidPin(pin) {
  return String(pin || '').trim().length >= 4;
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

export function isLoggedIn() {
  const hasUid = !!localStorage.getItem(KEYS.activeUid);
  const hasProfile = !!(state.profile && (state.profile.mobile || state.profile.firstName));
  return hasUid && hasProfile;
}

export function logoutUser() {
  state.profile = null;
  state.members = [];
  state.logs = [];
  state.accBatches = {};
  localStorage.removeItem(KEYS.profile);
  localStorage.removeItem(KEYS.members);
  localStorage.removeItem(KEYS.logs);
  localStorage.removeItem(KEYS.accBatches);
  localStorage.removeItem(KEYS.activeUid);
  window.location.replace('login.html');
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
  localStorage.setItem(KEYS.accBatches, JSON.stringify(state.accBatches || {}));
  localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
  localStorage.setItem(KEYS.sidebarCollapsed, String(!!state.sidebarCollapsed));
}

export async function syncToCloud() {
  await pushUserDataToDb();
}

export async function save() {
  saveLocalOnly();
  refreshBadges();
  await pushUserDataToDb();
}

export async function loadFromCloud(onDataUpdated) {
  await fetchUserDataFromDb(onDataUpdated);
}

export async function loginUser(mobileInput, passwordInput) {
  if (!isValidPhone(mobileInput)) {
    return { ok: false, error: 'Mobile number is mandatory. Please enter a valid mobile number.' };
  }
  if (!isValidPin(passwordInput)) {
    return { ok: false, error: 'Password / PIN must be at least 4 characters.' };
  }

  const cleanMob = cleanPhone(mobileInput);
  const last10 = cleanMob.slice(-10);
  const uid = 'user_' + cleanMob;
  const baseUsersUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users`;

  const candidateIds = Array.from(new Set([
    uid,
    'user_0' + last10,
    'user_' + last10,
    'default_workspace'
  ]));

  try {
    let p = null;
    let m = [];
    let t = null;
    let l = [];
    let s = null;
    let ab = {};
    let foundAny = false;
    let needsMigrationToCanonical = false;

    for (const cid of candidateIds) {
      const res = await fetch(`${baseUsersUrl}/${encodeURIComponent(cid)}`);
      if (!res.ok) continue;

      const data = await res.json();
      const fields = data?.fields || {};
      const cp = fromFirestoreValue(fields.profile);
      const cm = fromFirestoreValue(fields.members);
      const ct = fromFirestoreValue(fields.template);
      const cl = fromFirestoreValue(fields.logs);
      const cs = fromFirestoreValue(fields.settings);
      const cab = fromFirestoreValue(fields.accBatches);

      if (cp || (Array.isArray(cm) && cm.length > 0) || (Array.isArray(cl) && cl.length > 0) || (cab && typeof cab === 'object' && Object.keys(cab).length > 0)) {
        foundAny = true;
        if (cid !== uid) needsMigrationToCanonical = true;
      }

      if (!p && cp) p = cp;
      if (cp?.password && !p?.password) p.password = cp.password;
      if ((!Array.isArray(m) || m.length === 0) && Array.isArray(cm) && cm.length > 0) m = cm;
      if (!t && typeof ct === 'string') t = ct;
      if ((!Array.isArray(l) || l.length === 0) && Array.isArray(cl) && cl.length > 0) l = cl;
      if (!s && cs && typeof cs === 'object') s = cs;
      if (cab && typeof cab === 'object' && Object.keys(cab).length > 0) {
        ab = { ...cab, ...ab };
      }
    }

    if (!foundAny) {
      return { ok: false, error: 'Account not found. Please switch to "New User Sign Up".' };
    }

    if (!p) {
      p = { firstName: 'Hardik', lastName: 'Nandha', mobile: cleanMob };
    }

    const chosenPin = String(passwordInput || '').trim();
    if (!p.password) {
      p.password = chosenPin;
      needsMigrationToCanonical = true;
    } else if (String(p.password) !== chosenPin) {
      return { ok: false, error: 'Incorrect Password / PIN.' };
    }

    state.profile = { ...p, mobile: cleanMob };
    state.members = Array.isArray(m) ? m : [];
    state.template = typeof t === 'string' ? t : DEFAULT_MSG;
    state.logs = Array.isArray(l) ? l : [];
    state.accBatches = ab;
    state.settings = {
      familyMode: s && typeof s === 'object' && s.familyMode !== undefined ? !!s.familyMode : true
    };

    localStorage.setItem(KEYS.activeUid, uid);
    saveLocalOnly();

    if (needsMigrationToCanonical) {
      await pushUserDataToDb();
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'Network error: ' + (err?.message || err) };
  }
}

export async function registerNewUser(profileInput) {
  if (!isValidPhone(profileInput.mobile)) {
    return { ok: false, error: 'Mobile number is mandatory. Please enter a valid mobile number.' };
  }
  if (!isValidEmail(profileInput.email)) {
    return { ok: false, error: 'Please enter a valid Email ID.' };
  }
  if (!isValidPin(profileInput.password)) {
    return { ok: false, error: 'Password / PIN must be at least 4 characters.' };
  }

  const cleanMob = cleanPhone(profileInput.mobile);
  const uid = 'user_' + cleanMob;

  try {
    const checkRes = await fetch(getUserDocUrl(uid));
    if (checkRes.ok) {
      return { ok: false, error: 'This mobile number is already registered. Please use Login.' };
    }

    state.profile = {
      firstName: (profileInput.firstName || '').trim(),
      lastName: (profileInput.lastName || '').trim(),
      mobile: cleanMob,
      email: String(profileInput.email || '').trim(),
      password: String(profileInput.password || '').trim(),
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
    state.accBatches = {};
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
    window.location.replace('login.html');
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
            <a href="acc-review.html" class="nav-link ${activeKey === 'acc' ? 'active' : ''}">📊 <span class="hide-when-collapsed">A.C.C Review Sheet</span></a>
            <button type="button" id="sidebarLogoutBtn" class="nav-link" style="width:100%; text-align:left; background:transparent; border:none; cursor:pointer; color:#ffd7d7; font:inherit;">🚪 <span class="hide-when-collapsed">Log Out</span></button>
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

    <!-- Logout Confirmation Popup Modal -->
    <div id="logoutModal" class="hidden" style="position:fixed; inset:0; background:rgba(0,0,0,0.55); z-index:9999; display:none; align-items:center; justify-content:center; padding:16px;">
      <div class="card" style="max-width:380px; width:100%; text-align:center; box-shadow:0 12px 30px rgba(0,0,0,0.25);">
        <h3 style="margin-top:0;">Confirm Log Out</h3>
        <p style="margin:10px 0 18px;">Are you sure you want to logout?</p>
        <div class="btn-row" style="justify-content:center; margin-top:0;">
          <button type="button" class="btn danger" id="confirmLogoutYesBtn">Yes</button>
          <button type="button" class="btn secondary" id="confirmLogoutNoBtn">No</button>
        </div>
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

  const logoutModal = $('logoutModal');
  $('sidebarLogoutBtn').addEventListener('click', () => {
    $('sidebar').classList.remove('mobile-open');
    $('backdrop').classList.remove('open');
    logoutModal.classList.remove('hidden');
    logoutModal.style.display = 'flex';
  });

  $('confirmLogoutNoBtn').addEventListener('click', () => {
    logoutModal.classList.add('hidden');
    logoutModal.style.display = 'none';
  });

  $('confirmLogoutYesBtn').addEventListener('click', () => {
    logoutUser();
  });

  refreshBadges();
  return $('pageRoot');
}
