const STORAGE_KEYS = {
  profile: 'zle_mp_profile_v2',
  members: 'zle_mp_members_v2',
  template: 'zle_mp_template_v2',
  sentLogs: 'zle_mp_sent_logs_v2',
  lang: 'zle_mp_lang_v2',
  sidebarCollapsed: 'zle_mp_sidebar_collapsed_v2'
};

const DEFAULT_TEMPLATE = `🌿 JAV / JAGRUTI – JAYESH GROUP 🌿
📚 સ્વાસ્થ્યની પાઠશાળા
સાંજે 8. થી 9. PM
સુધી** સ્વાસ્થ્યની પાઠશાળામાં આપ સૌનું હાર્દિક સ્વાગત છે.

*📲 Zoom Meeting Link:*
https://zoom.us/j/4455400500?pwd=RYUApHn0bg8jcKn20GLpJqfSr31s2a.1

*Meeting ID:* 4455400500
*Password:* 1234

📌 મહત્વપૂર્ણ સૂચનાઓ:
•⁠  ⁠✅ કેમેરો ચાલુ રાખવો.
•⁠  ⁠📱 ફોન આડો રાખવો.
•⁠  ⁠🎤 Mic Mute રાખવો, બોલવાનો વારો આવે ત્યારે જ Unmute કરવુ.
•⁠  ⁠⏰ 5 મિનિટ વહેલા જોડાવાનો પ્રયત્ન કરવો.
•⁠  ⁠🙏 આખી મિટિંગ દરમિયાન સક્રિય રીતે જોડાયેલા રહો.

- *ચાલો, સ્વસ્થ જીવન તરફ એક નવું પગલું ભરીએ.* 🌿`;

const i18n = {
  en: {
    brandSub: 'Wellness Link Studio',
    menuBtn: '☰ Menu',
    navQueue: 'Send Link & Queue',
    navMembers: 'Members & Flags',
    navProfile: 'Profile & Settings',
    navLogs: 'Sent Link Logs',
    pageQueue: 'Send Link & WhatsApp Queue',
    pageMembers: 'Members & Flags',
    pageProfile: 'Profile & Account Settings',
    pageLogs: 'Sent Links Database Log',
    guideTitle: 'Simple Flow — What To Do Next',
    s1Title: '1. Paste Message',
    s1Desc: 'Keep Zoom link in message box.',
    s2Title: '2. Select People',
    s2Desc: 'Tick members & flags in Members tab.',
    s3Title: '3. Send & Next',
    s3Desc: 'Open WhatsApp, send & tap Next.'
  },
  gu: {
    brandSub: 'વેલનેસ લિંક સ્ટુડિયો',
    menuBtn: '☰ મેન્યુ',
    navQueue: 'લિંક મોકલો અને ક્યુ',
    navMembers: 'મેમ્બર્સ અને ફ્લેગ્સ',
    navProfile: 'પ્રોફાઇલ અને સેટિંગ્સ',
    navLogs: 'મોકલેલી લિંક્સ લોગ',
    pageQueue: 'લિંક મોકલો અને WhatsApp ક્યુ',
    pageMembers: 'મેમ્બર્સ અને ફ્લેગ્સ',
    pageProfile: 'પ્રોફાઇલ અને એકાઉન્ટ સેટિંગ્સ',
    pageLogs: 'મોકલેલી લિંક્સ ડેટાબેઝ લોગ',
    guideTitle: 'સરળ માર્ગદર્શન — આગળ શું કરવું',
    s1Title: '૧. મેસેજ મૂકો',
    s1Desc: 'Zoom લિંક વાળો મેસેજ બોક્સમાં રાખો.',
    s2Title: '૨. નામ પસંદ કરો',
    s2Desc: 'Members માં નામ અને ફ્લેગ ટીક કરો.',
    s3Title: '૩. મોકલો અને Next',
    s3Desc: 'WhatsApp માં મોકલી Mark Sent & Next દબાવો.'
  },
  hi: {
    brandSub: 'वेलनेस लिंक स्टूडियो',
    menuBtn: '☰ मेनू',
    navQueue: 'लिंक भेजें और क्यू',
    navMembers: 'मेंबर्स और फ़्लैग्स',
    navProfile: 'प्रोफ़ाइल और सेटिंग्स',
    navLogs: 'भेजे गए लिंक लॉग',
    pageQueue: 'लिंक भेजें और WhatsApp क्यू',
    pageMembers: 'मेंबर्स और फ़्लैग्स',
    pageProfile: 'प्रोफ़ाइल और अकाउंट सेटिंग्स',
    pageLogs: 'भेजे गए लिंक डेटाबेस लॉग',
    guideTitle: 'आसान गाइड — आगे क्या करना है',
    s1Title: '१. मैसेज रखें',
    s1Desc: 'Zoom लिंक वाला मैसेज बॉक्स में रखें।',
    s2Title: '२. नाम चुनें',
    s2Desc: 'Members में नाम और फ़्लैग चुनें।',
    s3Title: '३. भेजें और Next',
    s3Desc: 'WhatsApp पर भेजकर Mark Sent & Next दबाएं।'
  }
};

function getPageIllustration(activeKey) {
  const icons = {
    queue: `<path d="M26 42H62L52 32M62 42L52 52" stroke="#1f7a4c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="80" cy="42" r="11" fill="#229954"/><path d="M77 42L79.3 44.3L83.5 39.8" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    members: `<circle cx="42" cy="33" r="9" fill="#2b7a52"/><path d="M26 55C26 47 33 42 42 42C51 42 58 47 58 55" fill="#43a070"/><circle cx="71" cy="35" r="7.5" fill="#68b98f"/><path d="M60 55C60 49 65 45 71 45C77 45 82 49 82 55" fill="#7dc6a1"/>`,
    profile: `<circle cx="56" cy="31" r="10" fill="#2b7a52"/><path d="M36 57C36 47 45 42 56 42C67 42 76 47 76 57" fill="#43a070"/>`,
    logs: `<rect x="34" y="22" width="44" height="36" rx="6" fill="#2b7a52"/><path d="M43 33H69M43 41H69M43 49H59" stroke="#eef7f1" stroke-width="3" stroke-linecap="round"/>`
  };
  const body = icons[activeKey] || icons.queue;
  return `
    <svg width="114" height="80" viewBox="0 0 112 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="112" height="80" rx="12" fill="#e2f1e7"/>
      <circle cx="56" cy="40" r="27" fill="#cce8d6" opacity="0.65"/>
      ${body}
    </svg>
  `;
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function loadAppState() {
  return {
    profile: JSON.parse(localStorage.getItem(STORAGE_KEYS.profile) || 'null'),
    members: JSON.parse(localStorage.getItem(STORAGE_KEYS.members) || '[]'),
    template: localStorage.getItem(STORAGE_KEYS.template) ?? DEFAULT_TEMPLATE,
    sentLogs: JSON.parse(localStorage.getItem(STORAGE_KEYS.sentLogs) || '[]'),
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'en',
    sidebarCollapsed: localStorage.getItem(STORAGE_KEYS.sidebarCollapsed) === 'true'
  };
}

function saveAppState(st) {
  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(st.profile));
  localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(st.members));
  localStorage.setItem(STORAGE_KEYS.template, st.template);
  localStorage.setItem(STORAGE_KEYS.sentLogs, JSON.stringify(st.sentLogs));
  localStorage.setItem(STORAGE_KEYS.lang, st.lang);
  localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, String(!!st.sidebarCollapsed));
}

function cleanPhone(phone) {
  const digits = (phone || '').replace(/\D+/g, '');
  if (!digits) return '';
  return digits.length === 10 ? '91' + digits : digits;
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}

function extractZoomUrl(text) {
  const matches = String(text || '').match(/https?:\/\/[^\s<>()"']+/gi) || [];
  for (const candidate of matches) {
    const cleaned = candidate.replace(/[.,;!?*]+$/, '');
    try {
      const u = new URL(cleaned);
      if (/^https?:$/.test(u.protocol) && /(^|\.)zoom\.us$/i.test(u.hostname)) {
        return u.toString();
      }
    } catch {}
  }
  return '';
}

function getPreviewDayCount(member) {
  const baseCount = Math.max(1, Number(member.dayCount || 1));
  if (!member.lastSentDate) return baseCount;
  return todayISO() > member.lastSentDate ? baseCount + 1 : baseCount;
}

function buildUname(member, profile, settings) {
  const userFirst = (profile?.firstName || '').trim();
  const code = (profile?.uplineCode || '').trim();
  const person = member.name.trim();
  const isFamilyModeOn = settings?.includeDayTag !== false;

  if (member.familyMember && isFamilyModeOn) {
    return [code, person, userFirst].filter(Boolean).join('/');
  }

  /* --- Temporarily commented out D-1 / Day Counter logic ---
  if (isFamilyModeOn) {
    const dayNum = getPreviewDayCount(member);
    return [`NEW/D-${dayNum}`, person, userFirst].filter(Boolean).join('/');
  }
  ----------------------------------------------------------- */

  // Setting OFF hoy ke Guest hoy tyare direct NEW/Name/LoginUser
  return ['NEW', person, userFirst].filter(Boolean).join('/');
}

function buildPersonalizedZoomUrl(member, profile, templateText) {
  const baseZoom = extractZoomUrl(templateText);
  if (!baseZoom) return '';
  try {
    const u = new URL(baseZoom);
    u.searchParams.set('uname', buildUname(member, profile));
    return u.toString();
  } catch {
    return '';
  }
}

function buildPersonalizedMessage(member, profile, templateText) {
  const baseZoom = extractZoomUrl(templateText);
  const customZoom = buildPersonalizedZoomUrl(member, profile, templateText);
  if (!baseZoom || !customZoom) return '';
  return templateText.split(baseZoom).join(customZoom);
}

function mountShell(st, activeKey) {
  const t = i18n[st.lang] || i18n.en;
  const pageTitleMap = {
    queue: t.pageQueue,
    members: t.pageMembers,
    profile: t.pageProfile,
    logs: t.pageLogs
  };

  const shellHtml = `
    <div class="drawer-backdrop" id="drawerBackdrop"></div>
    <div class="layout">
      <aside class="sidebar ${st.sidebarCollapsed ? 'collapsed' : ''}" id="adminSidebar">
        <div>
          <div class="sidebar-brand">
            <div class="logo">🌿</div>
            <div class="brand-text">
              <div class="brand-title">Wellness Link</div>
              <div class="brand-sub">${t.brandSub}</div>
            </div>
          </div>
          <nav class="side-nav">
            <a href="queue.html" class="${activeKey === 'queue' ? 'active' : ''}">
              <span>📤</span><span class="nav-label">${t.navQueue}</span>
            </a>
            <a href="members.html" class="${activeKey === 'members' ? 'active' : ''}">
              <span>👥</span><span class="nav-label">${t.navMembers}</span>
            </a>
            <a href="index.html?tab=profile" class="${activeKey === 'profile' ? 'active' : ''}">
              <span>👤</span><span class="nav-label">${t.navProfile}</span>
            </a>
            <a href="logs.html" class="${activeKey === 'logs' ? 'active' : ''}">
              <span>🗂️</span><span class="nav-label">${t.navLogs}</span>
            </a>
          </nav>
        </div>
        <div class="sidebar-footer">
          <div class="sidebar-footer-text">Members: ${st.members.length} | Sent: ${st.sentLogs.length}</div>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="menu-toggle-btn" id="toggleSidebarBtn">${t.menuBtn}</button>
            <h1 class="page-heading">${pageTitleMap[activeKey] || t.pageQueue}</h1>
          </div>
          <div class="topbar-right">
            ${st.profile?.firstName ? `<span class="user-chip">${escapeHtml(st.profile.firstName)} ${escapeHtml(st.profile.lastName || '')}</span>` : `<a href="index.html?tab=profile" class="btn secondary" style="padding:6px 10px; font-size:12px;">Setup Profile</a>`}
            <div class="lang-switch">
              <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
              <button type="button" class="lang-btn ${st.lang === 'gu' ? 'active' : ''}" data-lang="gu">ગુજરાતી</button>
              <button type="button" class="lang-btn ${st.lang === 'hi' ? 'active' : ''}" data-lang="hi">हिन्दी</button>
            </div>
          </div>
        </header>

        <main class="content">
          <div class="guide-banner">
            <div class="guide-art">${getPageIllustration(activeKey)}</div>
            <div>
              <h2 class="guide-title">${t.guideTitle}</h2>
              <div class="guide-steps">
                <div class="step-chip"><strong>${t.s1Title}</strong>${t.s1Desc}</div>
                <div class="step-chip"><strong>${t.s2Title}</strong>${t.s2Desc}</div>
                <div class="step-chip"><strong>${t.s3Title}</strong>${t.s3Desc}</div>
              </div>
            </div>
          </div>
          <div id="pageContent" style="display:grid; gap:16px;"></div>
        </main>
      </div>
    </div>
  `;

  document.body.innerHTML = shellHtml;

  const sidebar = document.getElementById('adminSidebar');
  const backdrop = document.getElementById('drawerBackdrop');

  document.getElementById('toggleSidebarBtn').addEventListener('click', () => {
    if (window.innerWidth <= 860) {
      sidebar.classList.toggle('mobile-open');
      backdrop.classList.toggle('open', sidebar.classList.contains('mobile-open'));
    } else {
      st.sidebarCollapsed = !st.sidebarCollapsed;
      sidebar.classList.toggle('collapsed', st.sidebarCollapsed);
      saveAppState(st);
    }
  });

  backdrop.addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    backdrop.classList.remove('open');
  });

  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      st.lang = btn.dataset.lang;
      saveAppState(st);
      location.reload();
    });
  });

  return document.getElementById('pageContent');
}
