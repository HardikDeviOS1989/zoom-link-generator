// db.js - Dedicated Database Sync & Fetch Layer for Wellness Link Studio
import {
  KEYS, DEFAULT_MSG, state, cleanPhone,
  saveLocalOnly, refreshBadges, setCloudBadge
} from './app.js';

export const FIREBASE_PROJECT_ID = 'wellness-link-studio';

export function toFirestoreValue(val) {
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

export function fromFirestoreValue(fsVal) {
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

export function getCanonicalDocId(mobileOverride) {
  const rawMob = mobileOverride || state.profile?.mobile || '';
  const cleaned = cleanPhone(rawMob);
  if (cleaned) {
    const uid = 'user_' + cleaned;
    localStorage.setItem(KEYS.activeUid, uid);
    return uid;
  }
  return localStorage.getItem(KEYS.activeUid) || 'default_workspace';
}

export function getUserDocUrl(docId) {
  return `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(docId)}`;
}

// Fetch user's members & full data from database (with fallback check for legacy doc IDs)
export async function fetchUserDataFromDb(onLoaded) {
  try {
    setCloudBadge('Cloud: Loading...');
    const primaryId = getCanonicalDocId();
    const last10 = cleanPhone(state.profile?.mobile || '').slice(-10);
    const candidateIds = Array.from(new Set([
      primaryId,
      ...(last10 ? ['user_0' + last10, 'user_' + last10] : [])
    ]));

    let mergedProfile = state.profile ? { ...state.profile } : null;
    let mergedMembers = Array.isArray(state.members) ? [...state.members] : [];
    let mergedTemplate = state.template;
    let mergedLogs = Array.isArray(state.logs) ? [...state.logs] : [];
    let mergedSettings = { ...state.settings };
    let needsBackfill = false;

    // Fetch existing docs cleanly via :runQuery (avoids 404 console noise for missing candidate IDs)
    const queryUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents:runQuery`;
    const docPaths = candidateIds.map(
      cid => `projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${cid}`
    );

    const qRes = await fetch(queryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'users' }],
          where: {
            fieldFilter: {
              field: { fieldPath: '__name__' },
              op: 'IN',
              value: { arrayValue: { values: docPaths.map(p => ({ referenceValue: p })) } }
            }
          }
        }
      })
    });

    if (qRes.ok) {
      const rows = await qRes.json();
      for (const row of rows) {
        const doc = row?.document;
        if (!doc?.fields) continue;
        const cid = doc.name.split('/').pop();
        const fields = doc.fields;

        const p = fromFirestoreValue(fields.profile);
        const m = fromFirestoreValue(fields.members);
        const t = fromFirestoreValue(fields.template);
        const l = fromFirestoreValue(fields.logs);
        const s = fromFirestoreValue(fields.settings);

        if (p) {
          mergedProfile = {
            ...(mergedProfile || {}),
            ...p,
            mobile: cleanPhone(p.mobile || mergedProfile?.mobile)
          };
        }
        if (Array.isArray(m) && m.length > 0 && (cid === primaryId || mergedMembers.length === 0)) {
          mergedMembers = m;
          if (cid !== primaryId) needsBackfill = true;
        }
        if (typeof t === 'string' && t.trim()) {
          mergedTemplate = t;
        }
        if (Array.isArray(l) && l.length > 0 && (cid === primaryId || mergedLogs.length === 0)) {
          mergedLogs = l;
          if (cid !== primaryId) needsBackfill = true;
        }
        if (s && typeof s === 'object' && s.familyMode !== undefined) {
          mergedSettings.familyMode = !!s.familyMode;
        }
      }
    }

    if (mergedProfile) state.profile = mergedProfile;
    state.members = mergedMembers;
    state.template = mergedTemplate || DEFAULT_MSG;
    state.logs = mergedLogs;
    state.settings = mergedSettings;

    saveLocalOnly();
    refreshBadges();

    if (needsBackfill) {
      await pushUserDataToDb();
    }

    setCloudBadge('Cloud: Ready ✅');
    if (typeof onLoaded === 'function') onLoaded(state.members);
    return { ok: true, members: state.members };
  } catch (err) {
    console.warn('Database fetch warning:', err);
    setCloudBadge('Cloud: Local Ready');
    if (typeof onLoaded === 'function') onLoaded(state.members);
    return { ok: false, members: state.members };
  }
}
export async function pushUserDataToDb() {
  try {
    setCloudBadge('Cloud: Saving...');
    const docId = getCanonicalDocId();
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
    const res = await fetch(getUserDocUrl(docId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    setCloudBadge('Cloud: Synced ✅');
    return { ok: true };
  } catch (err) {
    console.warn('Database save warning:', err);
    setCloudBadge('Cloud: Local Saved');
    return { ok: false };
  }
}
