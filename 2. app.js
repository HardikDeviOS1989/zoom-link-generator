const STORAGE_KEYS = {
  profile: 'zle_mp_profile_v1',
  members: 'zle_mp_members_v1',
  template: 'zle_mp_template_v1',
  sentLogs: 'zle_mp_sent_logs_v1',
  lang: 'zle_mp_lang_v1'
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
    title: 'Zoom Link Editor & Queue',
    sub: 'Multi-page workspace for profile, member flags, uname rules & WhatsApp queue'
  },
  gu: {
    title: 'ઝૂમ લિંક એડિટર અને ક્યુ',
    sub: 'પ્રોફાઇલ, મેમ્બર ફ્લેગ્સ, uname નિયમો અને WhatsApp ક્યુ માટે મલ્ટી-પેજ વર્કસ્પેસ'
  },
  hi: {
    title: 'ज़ूम लिंक एडिटर और क्यू',
    sub: 'प्रोफ़ाइल, मेंबर फ़्लैग्स, uname नियम और WhatsApp क्यू के लिए मल्टी-पेज वर्कस्पेस'
  }
};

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
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'en'
  };
}

function saveAppState(st) {
  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(st.profile));
  localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(st.members));
  localStorage.setItem(STORAGE_KEYS.template, st.template);
  localStorage.setItem(STORAGE_KEYS.sentLogs, JSON.stringify(st.sentLogs));
  localStorage.setItem(STORAGE_KEYS.lang, st.lang);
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

function buildUname(member, profile) {
  const userFirst = (profile?.firstName || '').trim();
  const code = (profile?.uplineCode || '').trim();
  const person = member.name.trim();

  if (member.familyMember) {
    return [person, code, userFirst].filter(Boolean).join('/');
  }
  const dayNum = getPreviewDayCount(member);
  return [`NEW/D-${dayNum}`, person, userFirst].filter(Boolean).join('/');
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

function mountHeader(st, activePage) {
  const headerHtml = `
    <div class="card">
      <div class="top-bar">
        <div class="brand">
          <div class="logo">ZL</div>
          <div>
            <h1 id="t_title">${i18n[st.lang]?.title || i18n.en.title}</h1>
            <p class="sub" id="t_sub">${i18n[st.lang]?.sub || i18n.en.sub}</p>
          </div>
        </div>
        <div class="lang-switch">
          <button type="button" class="lang-btn ${st.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
          <button type="button" class="lang-btn ${st.lang === 'gu' ? 'active' : ''}" data-lang="gu">ગુજરાતી</button>
          <button type="button" class="lang-btn ${st.lang === 'hi' ? 'active' : ''}" data-lang="hi">हिन्दी</button>
        </div>
      </div>
      ${st.profile?.firstName ? `
        <div class="btn-row">
          <span class="badge-user">${escapeHtml(st.profile.firstName)} ${escapeHtml(st.profile.lastName)} (${escapeHtml(st.profile.mobile)})${st.profile.uplineCode ? ` | Code: ${escapeHtml(st.profile.uplineCode)}` : ''}</span>
        </div>
      ` : ''}
      <nav class="nav">
        <a href="index.html" class="${activePage === 'index' ? 'active' : ''}">1. Profile & Home</a>
        <a href="members.html" class="${activePage === 'members' ? 'active' : ''}">2. Members & Flags</a>
        <a href="queue.html" class="${activePage === 'queue' ? 'active' : ''}">3. Message, Queue & Logs</a>
      </nav>
    </div>
  `;
  const mountEl = document.getElementById('headerMount');
  if (mountEl) {
    mountEl.innerHTML = headerHtml;
    mountEl.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        st.lang = btn.dataset.lang;
        saveAppState(st);
        document.getElementById('t_title').textContent = i18n[st.lang].title;
        document.getElementById('t_sub').textContent = i18n[st.lang].sub;
        mountEl.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === st.lang));
      });
    });
  }
}
