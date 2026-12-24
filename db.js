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

// Fetch & merge user's members, logs, accBatches, and profile from all matching docs in 'users' collection
export async function fetchUserDataFromDb(onLoaded) {
  try {
    setCloudBadge('Cloud: Loading...');
    const primaryId = getCanonicalDocId();
    const last10 = cleanPhone(state.profile?.mobile || '').slice(-10);
    const allowedIds = new Set([
      primaryId,
      ...(last10 ? ['user_0' + last10, 'user_' + last10] : []),
      'default_workspace'
    ]);

    const listUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users?pageSize=50`;
    const listRes = await fetch(listUrl);

    let mergedProfile = state.profile ? { ...state.profile } : null;
    let mergedMembers = Array.isArray(state.members) ? [...state.members] : [];
    let mergedTemplate = state.template;
    let mergedLogs = Array.isArray(state.logs) ? [...state.logs] : [];
    let mergedAccBatches = (state.accBatches && typeof state.accBatches === 'object') ? { ...state.accBatches } : {};
    let mergedSettings = { ...state.settings };
    let needsBackfill = false;

    if (listRes.ok) {
      const listData = await listRes.json();
      const docs = listData?.documents || [];

      // Sort so primaryId comes first, followed by user_0..., then default_workspace
      docs.sort((a, b) => {
        const idA = a.name.split('/').pop();
        const idB = b.name.split('/').pop();
        if (idA === primaryId) return -1;
        if (idB === primaryId) return 1;
        if (idA === 'default_workspace') return 1;
        if (idB === 'default_workspace') return -1;
        return 0;
      });

      const seenMemberPhones = new Set(
        mergedMembers.map(m => cleanPhone(m.mobile || '') || (m.name || '').toLowerCase()).filter(Boolean)
      );

      for (const doc of docs) {
        const cid = doc.name.split('/').pop();
        if (!allowedIds.has(cid)) continue;

        const fields = doc.fields || {};
        const p = fromFirestoreValue(fields.profile);
        const m = fromFirestoreValue(fields.members);
        const t = fromFirestoreValue(fields.template);
        const l = fromFirestoreValue(fields.logs);
        const s = fromFirestoreValue(fields.settings);
        const ab = fromFirestoreValue(fields.accBatches);

        if (p) {
          mergedProfile = {
            ...p,
            ...(mergedProfile || {}),
            mobile: cleanPhone(mergedProfile?.mobile || p.mobile)
          };
        }

        if (Array.isArray(m) && m.length > 0) {
          for (const item of m) {
            if (!item || typeof item !== 'object') continue;
            const key = cleanPhone(item.mobile || '') || (item.name || '').toLowerCase();
            if (key && seenMemberPhones.has(key)) continue;
            if (key) seenMemberPhones.add(key);
            mergedMembers.push(item);
            if (cid !== primaryId) needsBackfill = true;
          }
        }

        if (typeof t === 'string' && t.trim() && (!mergedTemplate || mergedTemplate === DEFAULT_MSG)) {
          mergedTemplate = t;
        }

        if (Array.isArray(l) && l.length > 0 && mergedLogs.length === 0) {
          mergedLogs = l;
          if (cid !== primaryId) needsBackfill = true;
        }

        if (ab && typeof ab === 'object' && Object.keys(ab).length > 0) {
          mergedAccBatches = { ...ab, ...mergedAccBatches };
          if (cid !== primaryId) needsBackfill = true;
        }

        if (s && typeof s === 'object' && s.familyMode !== undefined) {
          mergedSettings.familyMode = !!s.familyMode;
        }
      }
    }

    // Fallback: if members array is still empty but logs exist, reconstruct members from logs
    if (mergedMembers.length === 0 && mergedLogs.length > 0) {
      const seenPhones = new Set();
      for (const item of mergedLogs) {
        const mob = cleanPhone(item?.mobile || '');
        const rawName = String(item?.memberName || '').trim();
        if (!mob && !rawName) continue;
        const key = mob || rawName.toLowerCase();
        if (seenPhones.has(key)) continue;
        seenPhones.add(key);

        const parts = rawName.split(/\s+/).filter(Boolean);
        mergedMembers.push({
          id: String(Date.now() + mergedMembers.length),
          firstName: parts[0] || rawName || 'Member',
          lastName: parts.slice(1).join(' '),
          name: rawName || mob,
          mobile: mob,
          vp: '',
          familyMember: false,
          isCoach: false,
          herbalifeId: '',
          nastoStart: false,
          closingDate: '',
          sendCount: mergedLogs.filter(x => cleanPhone(x?.mobile || '') === mob && mob).length || 1,
          lastSentDate: item?.sentDate || '',
          selected: true
        });
      }
      if (mergedMembers.length > 0) needsBackfill = true;
    }

    if (mergedProfile) state.profile = mergedProfile;
    state.members = mergedMembers;
    state.template = mergedTemplate || DEFAULT_MSG;
    state.logs = mergedLogs;
    state.accBatches = mergedAccBatches;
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
        accBatches: toFirestoreValue(state.accBatches || {}),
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
