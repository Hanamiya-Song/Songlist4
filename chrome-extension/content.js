// HanamiYa Songlist → ツイキャス概要欄 自動入力
// - サイトのSTOP時に開かれたURLの #hanamiya_log=... を受け取り、chrome.storage.local に保持する
// - 概要欄らしい textarea があれば入力し、保存ボタンは自動で押さない
// - パスワードやCookieは読み取らない。外部にも送らない。
(() => {
  'use strict';
  if (window.__hanamiyaLogExtension) return;
  window.__hanamiyaLogExtension = true;

  const STORAGE_KEY = 'hanamiyaPendingLog';
  const BANNER_ID = 'hanamiya-log-banner';
  let pendingLog = '';
  let filledForLog = '';
  let bannerDismissedFor = '';

  const storageGet = () => new Promise((resolve) => {
    try {
      chrome.storage.local.get([STORAGE_KEY], (v) => resolve(v?.[STORAGE_KEY]?.text || ''));
    } catch { resolve(''); }
  });
  const storageSet = (text) => new Promise((resolve) => {
    try {
      chrome.storage.local.set({ [STORAGE_KEY]: { text, savedAt: Date.now() } }, () => resolve());
    } catch { resolve(); }
  });
  const storageClear = () => new Promise((resolve) => {
    try { chrome.storage.local.remove([STORAGE_KEY], () => resolve()); } catch { resolve(); }
  });

  async function captureFromHash() {
    const hash = window.location.hash || '';
    const m = hash.match(/[#&]hanamiya_log=([^&]*)/);
    if (!m) return false;
    let text = '';
    try { text = decodeURIComponent(m[1]); } catch { text = m[1]; }
    // フラグメントをURLから消す（履歴・共有に残さない）
    try {
      const clean = window.location.pathname + window.location.search;
      history.replaceState(null, '', clean);
    } catch { /* ignore */ }
    if (text) {
      pendingLog = text;
      filledForLog = '';
      bannerDismissedFor = '';
      await storageSet(text);
      return true;
    }
    return false;
  }

  function isVisible(el) {
    if (!el || el.disabled || el.readOnly) return false;
    const r = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return r.width > 80 && r.height > 24 && style.display !== 'none' && style.visibility !== 'hidden';
  }

  function contextText(el) {
    const parts = [
      el.getAttribute('aria-label') || '',
      el.getAttribute('placeholder') || '',
      el.getAttribute('name') || '',
      el.id || '',
    ];
    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) parts.push(label.textContent || '');
    }
    const wrapLabel = el.closest('label');
    if (wrapLabel) parts.push(wrapLabel.textContent || '');
    // 近くの見出し・ラベルらしい要素（最大3階層まで、短いテキストだけ）
    let node = el.parentElement;
    for (let i = 0; i < 3 && node; i += 1) {
      const heads = node.querySelectorAll(':scope > label, :scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > legend, :scope > span, :scope > div');
      heads.forEach((h) => {
        const t = (h.textContent || '').trim();
        if (t && t.length <= 40) parts.push(t);
      });
      node = node.parentElement;
    }
    return parts.join(' ').toLowerCase();
  }

  const KEYWORDS = ['概要', '説明', '紹介', 'description'];
  // プロフィール編集など、概要欄ではない可能性が高い欄は自動入力しない
  const AVOID = ['プロフィール', '自己紹介', 'profile', 'bio'];

  function findCandidates() {
    const areas = Array.from(document.querySelectorAll('textarea')).filter(isVisible);
    return areas.map((el) => {
      const ctx = contextText(el);
      const rect = el.getBoundingClientRect();
      const keyword = KEYWORDS.some((k) => ctx.includes(k));
      const avoid = AVOID.some((k) => ctx.includes(k));
      return { el, ctx, keyword, avoid, area: rect.width * rect.height };
    }).sort((a, b) => b.area - a.area);
  }

  function fillTextarea(el, text) {
    // 既存の概要文がある場合は消さず、末尾にログを追加する
    const existing = (el.value || '').trim();
    if (existing && !existing.includes(text.trim())) text = `${existing}\n\n${text}`;
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    if (setter) setter.call(el, text);
    else el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
  }

  function removeBanner() {
    document.getElementById(BANNER_ID)?.remove();
  }

  function showBanner(message, buttons) {
    removeBanner();
    const banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.style.cssText = [
      'position:fixed', 'top:12px', 'left:50%', 'transform:translateX(-50%)',
      'z-index:2147483647', 'max-width:min(92vw,560px)', 'padding:12px 14px',
      'background:#1d1430', 'color:#fff', 'border:1px solid #a855f7',
      'border-radius:12px', 'box-shadow:0 8px 30px rgba(0,0,0,.45)',
      'font-family:sans-serif', 'font-size:14px', 'line-height:1.6',
      'display:flex', 'gap:10px', 'align-items:center', 'flex-wrap:wrap',
      'justify-content:center', 'text-align:center',
    ].join(';');
    const span = document.createElement('span');
    span.textContent = message;
    banner.appendChild(span);
    (buttons || []).forEach(({ label, onClick }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.style.cssText = 'padding:7px 12px;border:none;border-radius:8px;background:#a855f7;color:#fff;font-weight:700;cursor:pointer;font-size:13px';
      btn.addEventListener('click', onClick);
      banner.appendChild(btn);
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '閉じる';
    close.style.cssText = 'padding:7px 10px;border:1px solid rgba(255,255,255,.4);border-radius:8px;background:transparent;color:#fff;cursor:pointer;font-size:13px';
    close.addEventListener('click', () => {
      bannerDismissedFor = pendingLog;
      removeBanner();
    });
    banner.appendChild(close);
    document.documentElement.appendChild(banner);
  }

  async function completeFill(el) {
    fillTextarea(el, pendingLog);
    filledForLog = pendingLog;
    const doneLog = pendingLog;
    pendingLog = '';
    await storageClear();
    showBanner('ログを入力しました。内容を確認して、保存ボタンを押してください。', []);
    bannerDismissedFor = '';
    // 完了バナーは少ししたら自動で消す（入力済みログで再表示しない）
    setTimeout(() => { if (!pendingLog) removeBanner(); }, 12000);
    return doneLog;
  }

  async function check() {
    await captureFromHash();
    if (!pendingLog) pendingLog = await storageGet();
    if (!pendingLog || pendingLog === filledForLog) return;
    if (pendingLog === bannerDismissedFor) return;

    const candidates = findCandidates();
    const confident = candidates.find((c) => c.keyword && !c.avoid);
    if (confident) {
      // すでに同じ内容が入っている場合は完了扱い
      await completeFill(confident.el);
      return;
    }
    if (candidates.length > 0) {
      const target = candidates.find((c) => !c.avoid) || candidates[0];
      showBanner('配信ログを保持しています。概要欄に入れますか？', [
        { label: '概要欄にログを入れる', onClick: () => completeFill(target.el) },
        {
          label: 'ログを破棄',
          onClick: async () => { pendingLog = ''; await storageClear(); removeBanner(); },
        },
      ]);
      return;
    }
    showBanner('最新の録画の編集画面を開いてください。ログは保持しています。', [
      {
        label: 'ログを破棄',
        onClick: async () => { pendingLog = ''; await storageClear(); removeBanner(); },
      },
    ]);
  }

  let debounce = null;
  const scheduleCheck = () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { check().catch(() => {}); }, 350);
  };

  const observer = new MutationObserver((mutations) => {
    // 自分のバナー追加では再チェックしない
    const relevant = mutations.some((m) => !Array.from(m.addedNodes).every((n) => n.id === BANNER_ID));
    if (relevant) scheduleCheck();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener('hashchange', scheduleCheck);
  // SPA遷移対策
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      bannerDismissedFor = '';
      scheduleCheck();
    }
  }, 1000);

  check().catch(() => {});
})();
