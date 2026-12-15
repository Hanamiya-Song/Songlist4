// HanamiYa Songlist → ツイキャス最新録画へのログ自動書き込み
// - サイトでSTOP後「はい、書き込む」を押すと、ツイキャストップが
//   #hanamiya_log=...&hanamiya_auto=1 付きで開かれる
// - この拡張がページ内のリンク／ボタンを辿って、最新の録画の編集画面まで
//   自動で進み、概要欄にログを入力して保存まで行う
// - URL構造は決め打ちせず、要素のテキストやhrefで判断する
// - 進めなかった場合は手動モードに戻り、編集画面を開けば入力できる
// - パスワードやCookieは読み取らない。外部にも送らない。
(() => {
  'use strict';
  if (window.__hanamiyaLogExtension) return;
  window.__hanamiyaLogExtension = true;

  const STORAGE_KEY = 'hanamiyaPendingLog';
  const BANNER_ID = 'hanamiya-log-banner';
  const MAX_ACTIONS = 10;

  let state = null; // { text, auto, stage, attempts, visited:[], noAction:{url,count}, gaveUp }
  let checking = false;
  let bannerKey = '';
  let saveTimer = null;

  const storageGet = () => new Promise((resolve) => {
    try {
      chrome.storage.local.get([STORAGE_KEY], (v) => resolve(v?.[STORAGE_KEY] || null));
    } catch { resolve(null); }
  });
  const storageSet = () => new Promise((resolve) => {
    try { chrome.storage.local.set({ [STORAGE_KEY]: state }, () => resolve()); } catch { resolve(); }
  });
  const storageClear = () => new Promise((resolve) => {
    try { chrome.storage.local.remove([STORAGE_KEY], () => resolve()); } catch { resolve(); }
  });

  async function captureFromHash() {
    const hash = window.location.hash || '';
    const m = hash.match(/[#&]hanamiya_log=([^&]*)/);
    if (!m) return false;
    const auto = /[#&]hanamiya_auto=1(?:&|$)/.test(hash);
    let text = '';
    try { text = decodeURIComponent(m[1]); } catch { text = m[1]; }
    // フラグメントをURLから消す（履歴・共有に残さない）
    try {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch { /* ignore */ }
    if (!text) return false;
    state = {
      text,
      auto,
      stage: auto ? 'start' : 'manual',
      attempts: 0,
      visited: [],
      noAction: {},
      gaveUp: false,
      savedAt: Date.now(),
    };
    bannerKey = '';
    await storageSet();
    return true;
  }

  // ── 要素の判定 ──────────────────────────────────────────────────────────
  function isVisible(el) {
    if (!el || el.disabled) return false;
    const r = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return r.width > 0 && r.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
  }

  function elText(el) {
    return ((el.innerText || el.textContent || el.value || el.getAttribute('aria-label') || el.title || '') + '')
      .replace(/\s+/g, ' ').trim();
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

  const DESC_KEYWORDS = ['概要', '説明', '紹介', 'description'];
  const AVOID = ['プロフィール', '自己紹介', 'profile', 'bio'];

  function findTextareas() {
    return Array.from(document.querySelectorAll('textarea'))
      .filter((el) => !el.disabled && !el.readOnly && isVisible(el)
        && el.getBoundingClientRect().width > 80 && el.getBoundingClientRect().height > 24)
      .map((el) => {
        const ctx = contextText(el);
        const rect = el.getBoundingClientRect();
        return {
          el,
          keyword: DESC_KEYWORDS.some((k) => ctx.includes(k)),
          avoid: AVOID.some((k) => ctx.includes(k)),
          area: rect.width * rect.height,
        };
      })
      .sort((a, b) => b.area - a.area);
  }

  // テキストやhrefがキーワードに合うリンク／ボタンを、優先順位順に探す。
  // メニューの中に隠れているリンクも辿れるよう、非表示でも候補にする（表示中を優先）。
  function findClickable(keywords, { hrefHints = [], excludeTexts = [] } = {}) {
    const els = Array.from(document.querySelectorAll('a[href], button, [role="button"], input[type="button"], input[type="submit"]'));
    let best = null;
    for (const el of els) {
      if (el.closest(`#${BANNER_ID}`)) continue;
      const text = elText(el);
      if (!text || text.length > 60) continue;
      if (excludeTexts.some((t) => text.includes(t))) continue;
      const href = el.getAttribute('href') || '';
      if (href.startsWith('javascript:') || href === '#') continue;
      let score = -1;
      keywords.forEach((k, i) => {
        if (text === k) score = Math.max(score, 1000 - i * 10);
        else if (text.includes(k)) score = Math.max(score, 500 - i * 10 - text.length);
      });
      hrefHints.forEach((h, i) => {
        if (href.toLowerCase().includes(h)) score = Math.max(score, 300 - i * 10);
      });
      if (score < 0) continue;
      if (isVisible(el)) score += 50;
      if (!best || score > best.score) best = { el, text, href, score };
    }
    return best;
  }

  function findMovieLink() {
    // 録画へのリンクのうち最初（最新）のもの。表示中のものを優先する。
    const links = Array.from(document.querySelectorAll('a[href*="/movie/"]'))
      .filter((a) => !a.closest(`#${BANNER_ID}`));
    if (!links.length) return null;
    const visible = links.filter(isVisible);
    const el = (visible.length ? visible : links)[0];
    return { el, text: elText(el), href: el.getAttribute('href') || '' };
  }

  function pageLooksLikeArchive() {
    const url = location.pathname.toLowerCase();
    if (/archive|history|record|mypage|my[_-]?live|movies/.test(url)) return true;
    const heads = Array.from(document.querySelectorAll('h1, h2, h3'))
      .map((h) => (h.textContent || '').trim()).join(' ');
    return /アーカイブ|録画|ライブ履歴|配信履歴|過去のライブ|マイライブ/.test(heads);
  }

  function findSaveButton(textarea) {
    const form = textarea.closest('form');
    if (!form) return null; // フォーム外は自信が持てないので自動で押さない
    const candidates = Array.from(form.querySelectorAll('button, input[type="submit"], input[type="button"]'))
      .filter((el) => !el.disabled && isVisible(el));
    const scored = candidates.map((el) => {
      const text = elText(el);
      let score = -1;
      ['変更を保存', '保存する', '保存', '更新する', '更新'].forEach((k, i) => {
        if (text === k) score = Math.max(score, 100 - i);
        else if (text.includes(k)) score = Math.max(score, 50 - i);
      });
      if (/削除|キャンセル|戻る|閉じる/.test(text)) score = -1;
      return { el, text, score };
    }).filter((c) => c.score >= 0).sort((a, b) => b.score - a.score);
    return scored[0] || null;
  }

  function fillTextarea(el, text) {
    const existing = (el.value || '').trim();
    if (existing.includes(text.trim())) return false; // 二重に入れない
    const next = existing ? `${existing}\n\n${text}` : text;
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    if (setter) setter.call(el, next);
    else el.value = next;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    return true;
  }

  // ── バナー ──────────────────────────────────────────────────────────────
  function removeBanner() {
    document.getElementById(BANNER_ID)?.remove();
    bannerKey = '';
  }

  function showBanner(key, message, buttons) {
    if (bannerKey === key && document.getElementById(BANNER_ID)) return;
    bannerKey = key;
    document.getElementById(BANNER_ID)?.remove();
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
    document.documentElement.appendChild(banner);
  }

  async function cancelAll() {
    state = null;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    await storageClear();
    removeBanner();
  }

  async function complete(message) {
    state = null;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    await storageClear();
    showBanner(`done:${message}`, message, [
      { label: '閉じる', onClick: removeBanner },
    ]);
    setTimeout(() => { if (!state) removeBanner(); }, 15000);
  }

  // ── 自動モードの1ステップ ───────────────────────────────────────────────
  // 進めたら true、進めなければ false を返す
  async function autoStep() {
    const url = location.href.split('#')[0];

    // 保存ボタンを押した後のページに来たら完了
    if (state.stage === 'saving') {
      await complete('最新の録画にログを書き込みました。');
      return true;
    }

    const textareas = findTextareas();
    const confident = textareas.find((c) => c.keyword && !c.avoid);
    if (confident) {
      state.stage = 'edit';
      fillTextarea(confident.el, state.text);
      const save = findSaveButton(confident.el);
      if (save) {
        state.stage = 'saving';
        state.attempts += 1;
        state.visited.push(`${url}|save|${save.text}`);
        await storageSet();
        showBanner('progress', '最新の録画にログを書き込んでいます…', [
          { label: '中止', onClick: cancelAll },
        ]);
        save.el.click();
        // ページ遷移しなかった場合も、少し待って完了として扱う
        saveTimer = setTimeout(() => { complete('最新の録画にログを書き込みました。'); }, 3000);
      } else {
        // 入力は済んだ。保存ボタンは特定できないので案内して終わる
        await complete('ログを入力しました。保存ボタンを押してください。');
      }
      return true;
    }

    const inArchive = pageLooksLikeArchive() || state.stage === 'archive';
    const onMovie = location.pathname.includes('/movie/') || state.stage === 'movie';

    // 録画ページ／一覧では「編集」を探す（一覧の最初の編集＝最新の録画）
    let action = null;
    let nextStage = null;
    if (onMovie || inArchive) {
      const edit = findClickable(
        ['タイトル・概要を編集', '概要を編集', 'タイトルを編集', '編集'],
        { hrefHints: ['edit'], excludeTexts: ['プロフィール'] },
      );
      if (edit) { action = { ...edit, kind: 'edit' }; nextStage = 'edit'; }
    }
    // アーカイブ一覧では最新の録画を開く
    if (!action && inArchive) {
      const movie = findMovieLink();
      if (movie) { action = { ...movie, kind: 'movie' }; nextStage = 'movie'; }
    }
    // まだアーカイブにいなければ、アーカイブ／マイページへのリンクを探す
    if (!action && !inArchive && !onMovie) {
      const archive = findClickable(
        ['アーカイブ', 'ライブ履歴', '録画管理', '配信履歴', '過去のライブ', 'マイライブ', 'マイページ'],
        { hrefHints: ['archive', 'history'] },
      );
      if (archive) { action = { ...archive, kind: 'archive' }; nextStage = 'archive'; }
    }

    if (!action) return false;

    const key = `${url}|${action.kind}|${action.href || action.text}`;
    if (state.visited.includes(key)) return false; // 同じ操作を繰り返さない
    if (state.attempts >= MAX_ACTIONS) return false;

    state.visited.push(key);
    state.attempts += 1;
    state.stage = nextStage;
    state.noAction = {};
    await storageSet();
    showBanner('progress', '最新の録画にログを書き込んでいます…', [
      { label: '中止', onClick: cancelAll },
    ]);

    // リンクは遷移、ボタンはクリック（SPAやモーダルにも対応）
    const href = action.el.getAttribute?.('href') || '';
    if (action.el.tagName === 'A' && href && !href.startsWith('#')) {
      try {
        const dest = new URL(href, location.href);
        if (dest.origin === location.origin) {
          location.assign(dest.href);
          return true;
        }
      } catch { /* fallthrough */ }
    }
    action.el.click();
    return true;
  }

  async function giveUp(message) {
    state.auto = false;
    state.stage = 'manual';
    state.gaveUp = true;
    await storageSet();
    showBanner(`gaveup:${message}`, message, [
      { label: 'ログを破棄', onClick: cancelAll },
      { label: '閉じる', onClick: removeBanner },
    ]);
  }

  async function checkAuto() {
    showBanner('progress', '最新の録画にログを書き込んでいます…', [
      { label: '中止', onClick: cancelAll },
    ]);
    if (await autoStep()) return;
    if (!state || !state.auto) return;

    // ログインしていない場合は進めない
    const login = findClickable(['ログイン', '新規登録']);
    const archiveLink = findClickable(['アーカイブ', 'マイページ', 'マイライブ']);
    if (login && !archiveLink) {
      await giveUp('ツイキャスにログインしていないため自動で進めませんでした。ログインしてから最新の録画の編集画面を開いてください。ログは保持しています。');
      return;
    }

    // ページの読み込み待ちとして、同じURLでは数回リトライしてから諦める
    const url = location.href.split('#')[0];
    state.noAction = state.noAction || {};
    state.noAction[url] = (state.noAction[url] || 0) + 1;
    await storageSet();
    if (state.noAction[url] <= 4 && state.attempts < MAX_ACTIONS) {
      setTimeout(scheduleCheck, 1500);
      return;
    }
    await giveUp('自動で進めませんでした。最新の録画の編集画面を開いてください。ログは保持しています。');
  }

  // ── 手動モード（自動で進めなかった後／従来の渡し方）────────────────────
  async function checkManual() {
    const candidates = findTextareas();
    const confident = candidates.find((c) => c.keyword && !c.avoid);
    if (confident) {
      fillTextarea(confident.el, state.text);
      await complete('ログを入力しました。内容を確認して、保存ボタンを押してください。');
      return;
    }
    if (candidates.length > 0) {
      const target = candidates.find((c) => !c.avoid) || candidates[0];
      showBanner('manual-fill', '配信ログを保持しています。概要欄に入れますか？', [
        {
          label: '概要欄にログを入れる',
          onClick: async () => {
            fillTextarea(target.el, state.text);
            await complete('ログを入力しました。内容を確認して、保存ボタンを押してください。');
          },
        },
        { label: 'ログを破棄', onClick: cancelAll },
        { label: '閉じる', onClick: removeBanner },
      ]);
      return;
    }
    if (!state.gaveUp) {
      showBanner('manual-wait', '最新の録画の編集画面を開いてください。ログは保持しています。', [
        { label: 'ログを破棄', onClick: cancelAll },
        { label: '閉じる', onClick: removeBanner },
      ]);
    }
    // gaveUp のときは giveUp() のバナーをそのまま残す
  }

  async function check() {
    if (checking) return;
    checking = true;
    try {
      const captured = await captureFromHash();
      if (!captured && !state) {
        const stored = await storageGet();
        if (stored?.text) {
          state = {
            auto: false, stage: 'manual', attempts: 0, visited: [], noAction: {}, gaveUp: false,
            ...stored,
          };
        }
      }
      if (!state?.text) return;
      if (state.auto) await checkAuto();
      else await checkManual();
    } finally {
      checking = false;
    }
  }

  let debounce = null;
  function scheduleCheck() {
    clearTimeout(debounce);
    debounce = setTimeout(() => { check().catch(() => {}); }, 400);
  }

  const observer = new MutationObserver((mutations) => {
    const relevant = mutations.some((m) => !Array.from(m.addedNodes).every((n) => n.id === BANNER_ID)
      && m.target.id !== BANNER_ID);
    if (relevant) scheduleCheck();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window.addEventListener('hashchange', scheduleCheck);
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      scheduleCheck();
    }
  }, 1000);

  // ページが落ち着いてから最初のステップを踏む
  setTimeout(scheduleCheck, 600);
})();
