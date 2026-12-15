import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import './App.css';

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const GAS_URL =
  'https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec';
const OHMORI_GROUP = ['Mrs. GREEN APPLE', 'Siip', '大森元貴'];

// ─── UTILS ───────────────────────────────────────────────────────────────────
const fetchJSONP = (url, timeoutMs = 15000) =>
  new Promise((resolve, reject) => {
    const cbName = `cb_${Date.now()}_${Math.floor(Math.random() * 99999)}`;
    const script = document.createElement('script');
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      delete window[cbName];
      script.remove();
      reject(new Error('timeout'));
    }, timeoutMs);
    window[cbName] = (data) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(data);
      delete window[cbName];
      script.remove();
    };
    script.src = `${url}&callback=${cbName}`;
    script.onerror = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
      reject(new Error('network'));
    };
    document.body.appendChild(script);
  });

const sanitize = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
};

const fyShuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const fmtTime = (ms) => {
  const s = Math.floor((ms % 60000) / 1000);
  const m = Math.floor((ms % 3600000) / 60000);
  const h = Math.floor(ms / 3600000);
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

// obs-websocket 認証用: SHA-256 → Base64
const sha256Base64 = async (text) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  let bin = '';
  new Uint8Array(buf).forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
};

const loadObsSettings = () => {
  try {
    const v = JSON.parse(localStorage.getItem('obsSettings') || '{}');
    return {
      enabled: !!v.enabled,
      host: v.host || '127.0.0.1',
      port: v.port || 4455,
      password: v.password || '',
    };
  } catch {
    return { enabled: false, host: '127.0.0.1', port: 4455, password: '' };
  }
};

// ─── ICONS (inline SVG) ──────────────────────────────────────────────────────
const Icon = {
  Music:   () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>,
  List:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
  Log:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  Play:    () => <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  Stop:    () => <svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>,
  Mic:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  Bell:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  X:       () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Search:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  Shuffle: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>,
  Trash:   () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  Copy:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  Img:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  Up:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15"/></svg>,
  Menu:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  Msg:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  Sync:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
  Link:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  Plus:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  Star:    () => <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  Twitter: () => <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>,
  Nana:    () => <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M7.5,6.75H9.75V7.5H7.5ZM13.5,6.75H15.75V7.5H13.5ZM6.75,7.5H11.25V8.25H6.75ZM12.0,7.5H16.5V8.25H12.0ZM6.0,8.25H17.25V9.0H6.0ZM5.25,9.0H6.0V9.75H5.25ZM8.25,9.0H12.0V9.75H8.25ZM13.5,9.0H17.25V9.75H13.5ZM4.5,9.75H6.0V10.5H4.5ZM8.25,9.75H11.25V10.5H8.25ZM14.25,9.75H17.25V10.5H14.25ZM4.5,10.5H6.75V11.25H4.5ZM8.25,10.5H11.25V11.25H8.25ZM13.5,10.5H16.5V11.25H13.5ZM18.0,10.5H18.75V11.25H18.0ZM4.5,11.25H6.75V12.0H4.5ZM8.25,11.25H11.25V12.0H8.25ZM13.5,11.25H16.5V12.0H13.5ZM17.25,11.25H19.5V12.0H17.25ZM5.25,12.0H6.0V12.75H5.25ZM7.5,12.0H11.25V12.75H7.5ZM13.5,12.0H16.5V12.75H13.5ZM17.25,12.0H19.5V12.75H17.25ZM7.5,12.75H10.5V13.5H7.5ZM13.5,12.75H16.5V13.5H13.5ZM18.0,12.75H19.5V13.5H18.0ZM7.5,13.5H10.5V14.25H7.5ZM12.75,13.5H15.75V14.25H12.75ZM18.75,13.5H19.5V14.25H18.75ZM7.5,14.25H10.5V15.0H7.5ZM12.75,14.25H15.75V15.0H12.75ZM18.0,14.25H19.5V15.0H18.0ZM6.75,15.0H10.5V15.75H6.75ZM12.75,15.0H16.5V15.75H12.75ZM17.25,15.0H18.75V15.75H17.25ZM6.75,15.75H9.75V16.5H6.75ZM13.5,15.75H18.75V16.5H13.5ZM6.75,16.5H9.75V17.25H6.75ZM13.5,16.5H17.25V17.25H13.5Z"/></svg>,
  TwitCas: () => <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M11.25,2.25H12.0V3.0H11.25ZM10.5,3.0H12.0V3.75H10.5ZM13.5,3.0H14.25V3.75H13.5ZM9.75,3.75H14.25V4.5H9.75ZM9.0,4.5H15.0V5.25H9.0ZM7.5,5.25H16.5V6.0H7.5ZM6.75,6.0H17.25V6.75H6.75ZM5.25,6.75H18.0V7.5H5.25ZM5.25,7.5H18.75V8.25H5.25ZM4.5,8.25H19.5V9.0H4.5ZM4.5,9.0H19.5V9.75H4.5ZM3.75,9.75H20.25V10.5H3.75ZM3.75,10.5H20.25V11.25H3.75ZM3.75,11.25H20.25V12.0H3.75ZM3.75,12.0H20.25V12.75H3.75ZM3.75,12.75H20.25V13.5H3.75ZM3.75,13.5H20.25V14.25H3.75ZM3.75,14.25H8.25V15.0H3.75ZM9.75,14.25H14.25V15.0H9.75ZM15.75,14.25H20.25V15.0H15.75ZM3.75,15.0H8.25V15.75H3.75ZM9.0,15.0H14.25V15.75H9.0ZM15.75,15.0H20.25V15.75H15.75ZM3.75,15.75H11.25V16.5H3.75ZM12.75,15.75H19.5V16.5H12.75ZM4.5,16.5H19.5V17.25H4.5ZM4.5,17.25H18.75V18.0H4.5ZM5.25,18.0H18.75V18.75H5.25ZM6.0,18.75H9.75V19.5H6.0ZM14.25,18.75H18.0V19.5H14.25ZM6.0,19.5H9.0V20.25H6.0ZM15.0,19.5H17.25V20.25H15.0ZM6.0,20.25H9.0V21.0H6.0ZM15.0,20.25H18.0V21.0H15.0ZM6.0,21.0H9.0V21.75H6.0ZM15.0,21.0H18.0V21.75H15.0ZM6.0,21.75H9.75V22.5H6.0ZM14.25,21.75H18.0V22.5H14.25ZM5.25,22.5H9.75V23.25H5.25ZM13.5,22.5H18.0V23.25H13.5ZM5.25,23.25H11.25V24.0H5.25ZM12.75,23.25H18.75V24.0H12.75Z"/></svg>,
};

// ─── TOAST ───────────────────────────────────────────────────────────────────
function Toast({ toast }) {
  return (
    <div className={`toast ${toast.show ? 'show' : ''} toast--${toast.type}`}>
      {toast.msg}
    </div>
  );
}

// ─── MODAL WRAPPER ───────────────────────────────────────────────────────────
function Modal({ show, onClose, title, children, size = 'md', keyboardSafe = false }) {
  useEffect(() => {
    if (show) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [show]);

  if (!show) return null;
  return (
    <div className={`modal-backdrop ${keyboardSafe ? 'modal-backdrop--top' : ''}`} onClick={onClose}>
      <div className={`modal-panel modal-panel--${size}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="icon-btn" onClick={onClose}><Icon.X /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ─── SONG CARD ───────────────────────────────────────────────────────────────
function SongCard({ song, onClick, badge, dim }) {
  const isRecent = song.lastSung && song.lastSung !== '1900-01-01' &&
    (new Date() - new Date(song.lastSung)) < 7 * 24 * 3600 * 1000;

  return (
    <button
      className={`song-card ${dim ? 'song-card--dim' : ''} ${isRecent ? 'song-card--recent' : ''}`}
      onClick={onClick}
    >
      <div className="song-card__inner">
        <div className="song-card__info">
          <span className="song-card__name">{song.name || '無名'}</span>
          <span className="song-card__artist">{song.artist || '不明'}</span>
        </div>
        <div className="song-card__meta">
          {song.lastSung && song.lastSung !== '1900-01-01' && (
            <span className="song-card__date">{song.lastSung}</span>
          )}
          {badge && <span className="song-card__badge">{badge}</span>}
          {isRecent && <span className="song-card__dot" title="最近歌った曲" />}
        </div>
      </div>
    </button>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  // ── state ──────────────────────────────────────────────────────────────────
  const [isAdmin, setIsAdmin]       = useState(() => localStorage.getItem('isAdminLoggedIn') === 'true');
  const [songs, setSongs]           = useState(() => { try { return JSON.parse(localStorage.getItem('cachedSongs') || '[]'); } catch { return []; } });
  const [isLoading, setIsLoading]   = useState(false);
  const [toast, setToast]           = useState({ msg: '', type: 'success', show: false });

  const [newSong, setNewSong]       = useState('');
  const [newArtist, setNewArtist]   = useState('');
  const [newStatus, setNewStatus]   = useState('フル');
  const [newType, setNewType]       = useState([]);

  const [setlist, setSetlist]       = useState(() => { try { return JSON.parse(localStorage.getItem('planned_setlist') || '[]'); } catch { return []; } });
  const [currentView, setCurrentView] = useState('music');
  const [currentTab, setCurrentTab] = useState('すべて');
  const [selectedType, setSelectedType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortType, setSortType]     = useState('artist');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null); // 'login' | 'confirmReq' | 'confirmSing' | 'request' | 'msgDetail' | 'msg' | 'addSong' | 'random'
  const [selectedSong, setSelectedSong] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [requests, setRequests]     = useState([]);
  const [requestedSongs, setRequestedSongs] = useState([]); // 全員向け「リクエスト中」一覧 (曲名+アーティストのみ)
  const [popularity, setPopularity] = useState([]);
  const [popularityLoaded, setPopularityLoaded] = useState(false);
  const [popularExpanded, setPopularExpanded] = useState(false); // 人気TOP10: 初期はトップ3のみ、「すべて見る」で展開
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [random20, setRandom20]     = useState([]);
  const [logText, setLogText]       = useState(() => localStorage.getItem('setlist_backup') || '');
  const [sessionStats, setSessionStats] = useState({ count: 0, start: null }); // sung this session

  // timer
  const [isRunning, setIsRunning]   = useState(false);
  const [startTime, setStartTime]   = useState(null);
  const [timerDisplay, setTimerDisplay] = useState('00:00');
  const startTimeRef                = useRef(null);
  const isRunningRef                = useRef(false);

  // OBS連携 / ツイキャス連携（設定はこの端末のlocalStorageのみ。外部に送らない）
  const [obsSettings, setObsSettings] = useState(loadObsSettings);
  const [obsStatus, setObsStatus]     = useState('disconnected'); // disconnected|connecting|connected|auth-error
  const [obsStreaming, setObsStreaming] = useState(null);
  const [twitcastUrl, setTwitcastUrl] = useState(() => localStorage.getItem('twitcastingArchiveUrl') || '');
  const [pendingTwitcastUrl, setPendingTwitcastUrl] = useState('');
  const obsSettingsRef   = useRef(obsSettings);
  const twitcastUrlRef   = useRef(twitcastUrl);
  const isAdminRef       = useRef(isAdmin);
  const logTextRef       = useRef(logText);
  const obsWsRef         = useRef(null);
  const obsPendingRef    = useRef(new Map());
  const obsReqSeqRef     = useRef(0);
  const obsReconnectRef  = useRef(null);
  const obsIntentionalCloseRef = useRef(false);
  const obsConnectPromiseRef = useRef(null);
  const streamStartOffsetRef = useRef(0); // OBS経過時間にタイマーを合わせるための差分
  obsSettingsRef.current = obsSettings;
  twitcastUrlRef.current = twitcastUrl;
  isAdminRef.current = isAdmin;
  logTextRef.current = logText;

  const adminPassRef                = useRef(null);
  const chatRef                     = useRef(null);
  const isMutatingRef = useRef(false);
  const songListRef                 = useRef(null);

  // iOS Safari: テキスト入力でズームした後、フォーカスが残ったまま閉じると
  // 画面が「少しズームされた状態」で固定されることがあるため、閉じる前にblurする
  const closeModal = useCallback((next = null) => {
    try {
      document.activeElement?.blur?.();
    } catch {
      // ignore
    }
    setActiveModal(next);
  }, []);

  // ── toast ──────────────────────────────────────────────────────────────────
  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type, show: true });
    setTimeout(() => setToast((p) => ({ ...p, show: false })), 2800);
  }, []);

  // ── GAS call ───────────────────────────────────────────────────────────────
  const callGAS = useCallback(async (params, loading = false, silent = false) => {
    params.password = localStorage.getItem('adminPassword') || '';
    if (loading) setIsLoading(true);
    const adminActions = ['verifyAuth','addSong','deleteRequest','startFromExternal','clearExternalStart','updateDate','getRequests','saveLog'];
    if (adminActions.includes(params.action)) {
      params.password = localStorage.getItem('adminPassword') || '';
    }
    try {
      return await fetchJSONP(`${GAS_URL}?${new URLSearchParams(params)}`);
    } catch (e) {
      console.error(e);
      if (loading && !silent) showToast('通信エラーが発生しました', 'error');
      return null;
    } finally {
      if (loading) setIsLoading(false);
    }
  }, [showToast]);


  // ── OBS連携 (obs-websocket v5) + 配信開始/終了の共通処理 ─────────────────
  const updateObsSettings = useCallback((patch) => {
    setObsSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('obsSettings', JSON.stringify(next));
      obsSettingsRef.current = next;
      return next;
    });
  }, []);

  const updateTwitcastUrl = useCallback((v) => {
    setTwitcastUrl(v);
    twitcastUrlRef.current = v;
    localStorage.setItem('twitcastingArchiveUrl', v);
  }, []);

  const saveLogToGas = useCallback(async (text) => {
    // GAS側 saveLog は STREAM_LOG にそのまま保存し、getLog 側で decodeURIComponent する
    const res = await callGAS({ action: 'saveLog', log: encodeURIComponent(text || '') }, false, true);
    return !!(res && res.status === 'success');
  }, [callGAS]);

  const buildTwitcastUrl = useCallback((finalLog) => {
    const base = (twitcastUrlRef.current || '').trim() || 'https://twitcasting.tv/';
    const noHash = base.split('#')[0];
    return `${noHash}#hanamiya_log=${encodeURIComponent(finalLog || '')}`;
  }, []);

  // サイト側の配信開始。OBSが既に配信中なら obsDurationMs でタイマーを合わせる。
  // ログのリセットは開始が成功してから（失敗時に前回ログを消さないため）。
  const startSiteStream = useCallback(async (obsDurationMs = 0) => {
    const res = await callGAS({ action: 'startFromExternal' }, true);
    if (!res?.startTime) { showToast('配信開始に失敗しました', 'error'); return false; }
    const serverStart = parseInt(res.startTime, 10);
    const effectiveStart = obsDurationMs > 0 ? Date.now() - obsDurationMs : serverStart;
    streamStartOffsetRef.current = effectiveStart - serverStart;
    startTimeRef.current = effectiveStart;
    setStartTime(effectiveStart);
    setIsRunning(true);
    isRunningRef.current = true;
    setSessionStats({ count: 0, start: effectiveStart });
    setPendingTwitcastUrl('');
    // OBS配信の途中から合流した場合は既存ログを消さない
    if (obsDurationMs < 60000) {
      setLogText('');
      logTextRef.current = '';
      localStorage.removeItem('setlist_backup');
      await saveLogToGas('');
    }
    showToast('配信を開始しました！', 'success');
    return true;
  }, [callGAS, saveLogToGas, showToast]);

  // サイト側の配信終了。
  // 順序が重要: ①最終ログを確保 → ②クリップボードコピー → ③GAS saveLog保存
  // → ④ツイキャスへログを渡す（タブを開く/フォールバック）→ ⑤clearExternalStart
  // → ⑥タイマー停止。ログ自体は画面に残し、次のSTARTでリセットする。
  const stopSiteStream = useCallback(async ({ preopenedTab = null } = {}) => {
    const finalLog = logTextRef.current || '';
    let copied = false;
    if (finalLog) {
      try { await navigator.clipboard.writeText(finalLog); copied = true; } catch { /* 失敗しても続行 */ }
    }
    const saved = await saveLogToGas(finalLog);
    if (finalLog) {
      const url = buildTwitcastUrl(finalLog);
      let opened = false;
      if (preopenedTab && !preopenedTab.closed) {
        try { preopenedTab.location.href = url; opened = true; } catch { /* fallthrough */ }
      }
      if (!opened) {
        const w = window.open(url, '_blank');
        if (w) opened = true;
      }
      if (!opened) setPendingTwitcastUrl(url);
      else setPendingTwitcastUrl('');
    } else if (preopenedTab && !preopenedTab.closed) {
      try { preopenedTab.close(); } catch { /* ignore */ }
    }
    await callGAS({ action: 'clearExternalStart' });
    setIsRunning(false);
    isRunningRef.current = false;
    startTimeRef.current = null;
    streamStartOffsetRef.current = 0;
    setStartTime(null);
    setTimerDisplay('00:00');
    // ログは消さない（コピー/画像保存/ツイキャス貼り付けのため画面に残す）
    if (finalLog) localStorage.setItem('setlist_backup', finalLog);
    showToast(
      saved
        ? (copied ? '配信を終了しました。ログをコピーしてツイキャスを開きました' : '配信を終了しました。ログを保存しました')
        : '配信を終了しました。ログは画面に残っています（保存に失敗）',
      saved ? 'info' : 'error'
    );
    return true;
  }, [buildTwitcastUrl, callGAS, saveLogToGas, showToast]);

  const obsRequest = useCallback((requestType, requestData) => new Promise((resolve, reject) => {
    const ws = obsWsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) { reject(new Error('OBS未接続')); return; }
    const requestId = `req-${++obsReqSeqRef.current}-${Date.now()}`;
    const timer = setTimeout(() => {
      obsPendingRef.current.delete(requestId);
      reject(new Error('OBS応答タイムアウト'));
    }, 8000);
    obsPendingRef.current.set(requestId, { resolve, reject, timer });
    ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, ...(requestData ? { requestData } : {}) } }));
  }), []);

  // OBS側で配信が始まった/終わったときにサイトを追随させる
  const handleObsStreamState = useCallback(async (outputActive, outputState) => {
    setObsStreaming(!!outputActive);
    if (outputActive) {
      if (isRunningRef.current || isMutatingRef.current) return;
      isMutatingRef.current = true;
      try { await startSiteStream(0); }
      finally { setTimeout(() => { isMutatingRef.current = false; }, 2000); }
    } else if (outputState === 'OBS_WEBSOCKET_OUTPUT_STOPPED') {
      if (!isRunningRef.current || isMutatingRef.current) return;
      isMutatingRef.current = true;
      try { await stopSiteStream({}); }
      finally { setTimeout(() => { isMutatingRef.current = false; }, 2000); }
    }
  }, [startSiteStream, stopSiteStream]);
  const handleObsStreamStateRef = useRef(handleObsStreamState);
  handleObsStreamStateRef.current = handleObsStreamState;

  const disconnectObs = useCallback(() => {
    obsIntentionalCloseRef.current = true;
    if (obsReconnectRef.current) { clearTimeout(obsReconnectRef.current); obsReconnectRef.current = null; }
    obsConnectPromiseRef.current = null;
    const ws = obsWsRef.current;
    obsWsRef.current = null;
    if (ws) { try { ws.close(); } catch { /* ignore */ } }
    setObsStatus('disconnected');
    setObsStreaming(null);
  }, []);

  const connectObs = useCallback(() => {
    if (obsConnectPromiseRef.current) return obsConnectPromiseRef.current;
    const settings = obsSettingsRef.current;
    const promise = new Promise((resolve, reject) => {
      obsIntentionalCloseRef.current = false;
      if (obsReconnectRef.current) { clearTimeout(obsReconnectRef.current); obsReconnectRef.current = null; }
      const old = obsWsRef.current;
      if (old) { try { old.close(); } catch { /* ignore */ } }
      setObsStatus('connecting');
      let settled = false;
      const fail = (err) => { if (!settled) { settled = true; reject(err); } };
      const timer = setTimeout(() => fail(new Error('OBS接続タイムアウト')), 10000);
      let ws;
      try {
        ws = new WebSocket(`ws://${settings.host || '127.0.0.1'}:${settings.port || 4455}`);
      } catch (e) {
        clearTimeout(timer);
        setObsStatus('disconnected');
        fail(e);
        return;
      }
      obsWsRef.current = ws;
      ws.onmessage = async (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.op === 0) {
          // Hello → Identify（認証ありの場合は challenge/salt でハッシュ）
          const d = { rpcVersion: 1, eventSubscriptions: 65 }; // General | Outputs
          const auth = msg.d?.authentication;
          if (auth?.challenge && auth?.salt) {
            try {
              const secret = await sha256Base64((settings.password || '') + auth.salt);
              d.authentication = await sha256Base64(secret + auth.challenge);
            } catch (e) { clearTimeout(timer); fail(e); try { ws.close(); } catch { /* ignore */ } return; }
          }
          ws.send(JSON.stringify({ op: 1, d }));
        } else if (msg.op === 2) {
          // Identified
          clearTimeout(timer);
          setObsStatus('connected');
          if (!settled) { settled = true; resolve(true); }
          obsRequest('GetStreamStatus')
            .then((st) => setObsStreaming(!!st?.outputActive))
            .catch(() => {});
        } else if (msg.op === 5) {
          if (msg.d?.eventType === 'StreamStateChanged') {
            handleObsStreamStateRef.current(!!msg.d.eventData?.outputActive, msg.d.eventData?.outputState);
          }
        } else if (msg.op === 7) {
          const pending = obsPendingRef.current.get(msg.d?.requestId);
          if (pending) {
            obsPendingRef.current.delete(msg.d.requestId);
            clearTimeout(pending.timer);
            if (msg.d.requestStatus?.result) pending.resolve(msg.d.responseData || {});
            else pending.reject(new Error(msg.d.requestStatus?.comment || 'OBSリクエスト失敗'));
          }
        }
      };
      ws.onerror = () => { /* onclose で処理 */ };
      ws.onclose = (ev) => {
        clearTimeout(timer);
        if (obsWsRef.current === ws) obsWsRef.current = null;
        obsPendingRef.current.forEach((pending) => { clearTimeout(pending.timer); pending.reject(new Error('OBS切断')); });
        obsPendingRef.current.clear();
        const authFailed = ev.code === 4009;
        setObsStatus(authFailed ? 'auth-error' : 'disconnected');
        setObsStreaming(null);
        fail(new Error(authFailed ? 'OBSパスワードが違います' : 'OBSに接続できません'));
        // 意図的な切断・認証失敗・無効・ログアウト時は自動再接続しない
        if (!obsIntentionalCloseRef.current && !authFailed && obsSettingsRef.current.enabled && isAdminRef.current) {
          obsReconnectRef.current = setTimeout(() => {
            obsConnectPromiseRef.current = null;
            connectObs().catch(() => {});
          }, 5000);
        }
      };
    });
    obsConnectPromiseRef.current = promise;
    promise.catch(() => {}).finally(() => {
      if (obsConnectPromiseRef.current === promise) obsConnectPromiseRef.current = null;
    });
    return promise;
  }, [obsRequest]);

  // ── fetch songs (失敗したら最大3回まで再試行) ─────────────────────────────
  const fetchData = useCallback(async (force = false) => {
    setIsLoading(true);
    try {
      const params = { action: 'getSongs' };
      if (force) params.refresh = 'true';
      let data = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        data = await callGAS({ ...params, _t: Date.now() }, false, true);
        if (Array.isArray(data)) break;
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
      if (Array.isArray(data)) {
        setSongs(data);
        localStorage.setItem('cachedSongs', JSON.stringify(data));
        if (force) showToast('最新データに同期しました', 'success');
      } else {
        // キャッシュがなく曲が1件も表示できないときだけエラーを出す
        let hasCache = false;
        try { hasCache = JSON.parse(localStorage.getItem('cachedSongs') || '[]').length > 0; } catch { hasCache = false; }
        if (force || !hasCache) showToast('データ取得に失敗しました。しばらくしてからもう一度お試しください', 'error');
      }
    } finally {
      setIsLoading(false);
    }
  }, [callGAS, showToast]);

  // ── sync / requests polling ────────────────────────────────────────────────
  const syncWithServer = useCallback(async () => {
    if (isMutatingRef.current) return;
    const res = await callGAS({ action: 'checkExternalStart' });
    const serverStart = res?.startTime ? parseInt(res.startTime, 10) : null;

    // サーバ側が停止状態なら端末側も停止（ログは消さない）
    if (!serverStart) {
      if (isRunningRef.current || startTimeRef.current) {
        isRunningRef.current = false;
        startTimeRef.current = null;
        streamStartOffsetRef.current = 0;
        setIsRunning(false);
        setStartTime(null);
        setTimerDisplay('00:00');
      }
      return;
    }
    
    // サーバ側が開始状態なら同期（OBS経過時間に合わせた差分を維持）
    const effectiveStart = serverStart + streamStartOffsetRef.current;
    if (startTimeRef.current !== effectiveStart) {
      startTimeRef.current = effectiveStart;
      setStartTime(effectiveStart);
    }
    if (!isRunningRef.current) {
      isRunningRef.current = true;
      setIsRunning(true);
    }

    // 配信中かつサーバーにログがある時だけ同期（空文字で上書きしない）
    const logRes = await callGAS({ action: 'getLog' });
    if (logRes && logRes.log) {
      try {
        const decoded = decodeURIComponent(logRes.log);
        if (decoded && decoded !== logTextRef.current) {
          setLogText(decoded);
          logTextRef.current = decoded;
          localStorage.setItem('setlist_backup', decoded);
        }
      } catch { /* ignore */ }
    }
  }, [callGAS]);

  const checkRequests = useCallback(async () => {
    const reqs = await callGAS({ action: 'getRequests' });
    if (reqs && !reqs.error) setRequests(reqs);
  }, [callGAS]);

  // 全員向け「リクエスト中」一覧 (公開アクション。メッセージやIDは含まない)
  const checkRequestedSongs = useCallback(async () => {
    const res = await callGAS({ action: 'getRequestedSongs' }, false, true);
    if (Array.isArray(res)) setRequestedSongs(res);
  }, [callGAS]);

  // 人気ランキング (公開アクション)
  const fetchPopularity = useCallback(async () => {
    const res = await callGAS({ action: 'getPopularity' }, false, true);
    if (Array.isArray(res)) {
      setPopularity(res);
      setPopularityLoaded(true);
    }
  }, [callGAS]);

  // ── effects ────────────────────────────────────────────────────────────────
  useEffect(() => { fetchData(); }, []);
  
  useEffect(() => {
    const savedPass = localStorage.getItem('adminPassword');
    const savedAdmin = localStorage.getItem('isAdminLoggedIn') === 'true';
  
    if (savedAdmin && savedPass) {
      // サーバーに問い合わせてパスワードが今も有効か確認
      callGAS({ action: 'verifyAuth' }).then((res) => {
        if (res?.success) {
          setIsAdmin(true);
          // 認証確認後すぐに同期
          syncWithServer();
          checkRequests();
        } else {
          // 無効なら自動でログアウト状態に
          setIsAdmin(false);
          localStorage.setItem('isAdminLoggedIn', 'false');
          localStorage.removeItem('adminPassword');
        }
      });
    }
  }, []); // マウント時のみ実行

  useEffect(() => {
    localStorage.setItem('planned_setlist', JSON.stringify(setlist));
  }, [setlist]);

  useEffect(() => {
    // 配信状態（開始/停止）は全端末で同期したいので常時ポーリング
    // マウント時に即実行 → ログイン後すぐタイマーが反映される
    syncWithServer();
    const syncI = setInterval(syncWithServer, 3000);
    return () => clearInterval(syncI);
  }, [syncWithServer]);

  useEffect(() => {
  // リクエスト一覧は管理者だけポーリング
  let reqI;
  if (isAdmin) {
    checkRequests(); // ← これを追加（即時実行）
    reqI = setInterval(checkRequests, 4000);
  }
  return () => clearInterval(reqI);
}, [isAdmin, checkRequests]);

  // OBS連携: 配信者ログイン中かつ有効なときだけ接続する
  useEffect(() => {
    if (isAdmin && obsSettings.enabled) {
      connectObs().catch(() => {});
      return () => disconnectObs();
    }
    disconnectObs();
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, obsSettings.enabled]);

  // 「リクエスト中」表示と人気ランキングはログイン不要・全員向けにポーリング
  useEffect(() => {
    checkRequestedSongs();
    const i = setInterval(checkRequestedSongs, 15000);
    return () => clearInterval(i);
  }, [checkRequestedSongs]);

  useEffect(() => {
    fetchPopularity();
    const i = setInterval(fetchPopularity, 60000);
    return () => clearInterval(i);
  }, [fetchPopularity]);

  // timer
  useEffect(() => {
    let t;
    if (isRunning && startTime) {
      t = setInterval(() => {
        setTimerDisplay(fmtTime(Math.max(0, Date.now() - startTime)));
      }, 500);
    }
    return () => clearInterval(t);
  }, [isRunning, startTime]);

  // bounce prevention
  useEffect(() => {
    let lastY = null;
    const onMove = (e) => {
      const el = e.target instanceof Element ? e.target : e.target?.parentElement;
      const scrollable = el?.closest('#songListScroll') || el?.closest('#tabContainer') || el?.closest('.modal-body') || el?.closest('.view--log') || el?.closest('.view--setlist') || el?.closest('.random-list') || el?.closest('.log-area');
      if (!scrollable) { e.preventDefault(); return; }
      if (el?.closest('#songListScroll') && e.touches?.[0]) {
        const sl = el.closest('#songListScroll');
        const dy = lastY == null ? 0 : e.touches[0].clientY - lastY;
        lastY = e.touches[0].clientY;
        if ((sl.scrollTop <= 0 && dy > 0) || (sl.scrollTop + sl.clientHeight >= sl.scrollHeight - 1 && dy < 0)) {
          e.preventDefault();
        }
      }
    };
    const onStart = (e) => { if (e.touches?.[0]) lastY = e.touches[0].clientY; };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchstart', onStart, { passive: true });
    return () => {
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchstart', onStart);
    };
  }, []);

  // ── memos ──────────────────────────────────────────────────────────────────
  const { tabs, filteredSongs } = useMemo(() => {
    let base = [...songs];
    if (selectedType !== 'all') base = base.filter((s) => String(s.type).includes(selectedType));

    const counts = {};
    let ohmoriTotal = 0;
    base.forEach((s) => {
      const a = s.artist || '不明';
      if (OHMORI_GROUP.includes(a)) ohmoriTotal++;
      else counts[a] = (counts[a] || 0) + 1;
    });

    const major = Object.keys(counts).filter((a) => counts[a] >= 10).sort();
    const tabs = [{ id: 'すべて', label: `すべて (${base.length})` }];
    if (ohmoriTotal > 0) tabs.push({ id: '大森元貴曲', label: `大森元貴曲 (${ohmoriTotal})` });
    major.forEach((n) => tabs.push({ id: n, label: `${n} (${counts[n]})` }));

    let f = base;
    if (currentTab === '大森元貴曲') f = f.filter((s) => OHMORI_GROUP.includes(s.artist || ''));
    else if (currentTab !== 'すべて') f = f.filter((s) => (s.artist || '') === currentTab);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      f = f.filter((s) => (s.name || '').toLowerCase().includes(q) || (s.artist || '').toLowerCase().includes(q));
    }

    f.sort((a, b) => {
      if (sortType === 'name') return (a.name || '').localeCompare(b.name || '', 'ja');
      if (sortType === 'date') return new Date(b.lastSung || '1900-01-01') - new Date(a.lastSung || '1900-01-01');
      return (a.artist || '').localeCompare(b.artist || '', 'ja');
    });

    return { tabs, filteredSongs: f };
  }, [songs, selectedType, currentTab, searchQuery, sortType]);

  const songCount   = songs.length;
  const reqCount    = requests.length;
  const msgCount    = requests.filter((r) => r.artist === ' MESSAGE').length;
  const songReqCount = requests.filter((r) => r.artist !== ' MESSAGE').length;

  // 全員向け「リクエスト中」判定: 公開一覧 + 管理者のリクエスト一覧を統合
  const requestedKeys = useMemo(() => {
    const set = new Set();
    requestedSongs.forEach((r) => set.add(`${r.name}\u0000${r.artist}`));
    requests.forEach((r) => { if (r.artist !== ' MESSAGE') set.add(`${r.name}\u0000${r.artist}`); });
    return set;
  }, [requestedSongs, requests]);
  const isRequested = useCallback((song) => requestedKeys.has(`${song.name}\u0000${song.artist}`), [requestedKeys]);

  // ── handlers ───────────────────────────────────────────────────────────────
  const handleSongTap = (song, isFromRequest = false, requestId = null) => {
    let target = { ...song };
    if (isFromRequest) {
      const master = songs.find((s) => s.name === song.name && s.artist === song.artist);
      target = master ? { ...master, isFromRequest, requestId } : { ...song, isFromRequest, requestId };
    }
    setSelectedSong(target);
    setActiveModal(isAdmin ? 'confirmSing' : 'confirmReq');
  };

  const executeLogin = async () => {
    const pass = adminPassRef.current?.value;
    if (!pass) return;
    localStorage.setItem('adminPassword', pass);
    const res = await callGAS({ action: 'verifyAuth' }, true);
    if (res?.success) {
      setIsAdmin(true);
      localStorage.setItem('isAdminLoggedIn', 'true');
      closeModal(null);
      showToast('ログインしました', 'success');
      syncWithServer();
    } else {
      localStorage.removeItem('adminPassword');
      showToast('パスワードが違います', 'error');
      if (adminPassRef.current) adminPassRef.current.value = '';
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    localStorage.setItem('isAdminLoggedIn', 'false');
    localStorage.removeItem('adminPassword');
    setIsMenuOpen(false);
    setCurrentView('music');
    // ログアウト後に曲リストを再取得して確実に表示
    fetchData();
    showToast('ログアウトしました', 'info');
  };

  const toggleStream = async () => {
    if (isMutatingRef.current) return; // 二重動作防止
    const settings = obsSettingsRef.current;

    if (!isRunning) {
      // ── START ──
      if (settings.enabled && obsStatus !== 'connected') {
        if (!window.confirm('OBSに接続できていません。サイトだけ開始しますか？')) return;
      }
      isMutatingRef.current = true;
      try {
        let obsDurationMs = 0;
        if (settings.enabled && obsStatus === 'connected') {
          const st = await obsRequest('GetStreamStatus').catch(() => null);
          if (st?.outputActive) {
            obsDurationMs = st.outputDuration || 0;
          } else {
            await obsRequest('StartStream');
            setObsStreaming(true);
          }
        }
        await startSiteStream(obsDurationMs);
      } catch (e) {
        console.error(e);
        showToast(`OBSの配信開始に失敗しました: ${e.message || e}`, 'error');
      } finally {
        setTimeout(() => { isMutatingRef.current = false; }, 2000);
        setIsMenuOpen(false);
      }
      return;
    }

    // ── STOP ──
    if (!window.confirm('配信を終了しますか？')) return;
    // ポップアップブロック対策: クリック処理の中で先にタブを開いておく
    let preopenedTab = null;
    if ((logTextRef.current || '').trim()) {
      preopenedTab = window.open('about:blank', '_blank');
      if (preopenedTab) {
        try { preopenedTab.document.write('<title>ログを保存中…</title><p style="font-family:sans-serif">ログを保存中…</p>'); } catch { /* ignore */ }
      }
    }
    isMutatingRef.current = true;
    try {
      if (settings.enabled && obsStatus === 'connected') {
        const st = await obsRequest('GetStreamStatus').catch(() => null);
        if (st?.outputActive) {
          await obsRequest('StopStream').catch((e) => {
            showToast(`OBSの配信終了に失敗しました: ${e.message || e}`, 'error');
          });
          setObsStreaming(false);
        }
      }
      // ログ確保→コピー→saveLog→ツイキャス→タイマー停止 の順序は stopSiteStream 内で保証
      await stopSiteStream({ preopenedTab });
    } catch (e) {
      console.error(e);
      if (preopenedTab && !preopenedTab.closed) { try { preopenedTab.close(); } catch { /* ignore */ } }
    } finally {
      setTimeout(() => { isMutatingRef.current = false; }, 2000);
      setIsMenuOpen(false);
    }
  };

  const executeSing = async () => {
    if (!isRunning) { showToast('先にSTARTを押してください', 'error'); return; }
    
    isMutatingRef.current = true; // ロック開始
    
    const line = `${timerDisplay}  ${selectedSong.name || '無名'}\n`;
    const next = (logTextRef.current || '') + line;
    setLogText(next);
    logTextRef.current = next;
    localStorage.setItem('setlist_backup', next);
    setSessionStats((p) => ({ ...p, count: p.count + 1 }));
    showToast(`♪ ${selectedSong.name} を記録しました`, 'success');
  
    try {
      await saveLogToGas(next);
      if (selectedSong.id) {
        await callGAS({ action: 'updateDate', id: selectedSong.id });
        setSongs((prev) => prev.map((s) => s.id === selectedSong.id ? { ...s, lastSung: new Date().toISOString().slice(0, 10) } : s));
      }
      if (selectedSong.isFromRequest && selectedSong.requestId) {
        await callGAS({ action: 'deleteRequest', id: selectedSong.requestId });
        checkRequests();
      }
    } finally {
      // 通信が完了するまで少し待ってからロックを外すとより安全です
      setTimeout(() => { isMutatingRef.current = false; }, 1000);
      closeModal(null);
    }
  };

  const addToSetlist = () => {
    if (!selectedSong) return;
    setSetlist((p) => [...p, { ...selectedSong, instanceId: Date.now() }]);
    showToast('セトリに追加しました', 'success');
    closeModal(null);
  };

  const removeFromSetlist = (id) => setSetlist((p) => p.filter((s) => s.instanceId !== id));

  const sendRequest = async () => {
    const res = await callGAS({ action: 'sendRequest', name: selectedSong.name, artist: selectedSong.artist }, false, true);
    if (res?.status === 'duplicate') {
      showToast('すでにリクエストされています', 'info');
    } else if (res?.status === 'success') {
      showToast('リクエストを送りました！', 'success');
      checkRequestedSongs();
      fetchPopularity();
    } else {
      showToast('リクエストの送信に失敗しました', 'error');
    }
    closeModal(null);
  };

  const handleAddSong = async () => {
    if (!newSong.trim()) { showToast('曲名を入力してください', 'error'); return; }
    const res = await callGAS({ action: 'addSong', name: newSong, artist: newArtist, status: newStatus, type: newType.join(',') }, true);
    if (res?.status === 'success') {
      showToast(`「${newSong}」を追加しました`, 'success');
      setNewSong(''); setNewArtist(''); setNewStatus('フル'); setNewType([]);
      closeModal(null);
      fetchData(true);
    } else {
      showToast('追加に失敗しました', 'error');
    }
  };

  const deleteRequest = async (id) => {
    await callGAS({ action: 'deleteRequest', id });
    checkRequests();
  };

  const sendMessage = async () => {
    const msg = chatRef.current?.value?.trim();
    if (!msg) return;
    await callGAS({ action: 'sendRequest', name: sanitize(msg), artist: ' MESSAGE' });
    showToast('メッセージを送信しました！', 'success');
    closeModal(null);
  };

  const downloadSetlistImage = () => {
    if (!logText.trim()) { showToast('ログが空です', 'error'); return; }
    const lines = logText.trim().split('\n').filter(Boolean);
    const maxNum = lines.length;
    const numDigits = String(maxNum).length;

    const entries = lines.map((l, i) => {
      const songName = l.replace(/^\d+:\d+(:\d+)?\s+/, '').trim();
      const matched = songs.find((s) => s.name === songName);
      return {
        numStr: String(i + 1).padStart(numDigits, ' ') + '.',
        name: songName,
        artist: matched?.artist || '',
      };
    });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const COL_SIZE  = 20;  // 1列あたりの最大曲数
    const PAD       = 60;
    const FS        = 28;
    const FSA       = 15;
    const LINE_PAD  = 12;  // エントリ上下の余白
    const TITLE_H   = 90;
    const COL_GAP   = 50;

    const numCols = Math.ceil(entries.length / COL_SIZE);

    // テキスト折り返しヘルパー（最大幅を超えたら次の行へ）
    const wrapText = (text, maxWidth, font) => {
      ctx.font = font;
      const words = text.split('');  // 日本語は1文字ずつ分割
      const lines = [];
      let current = '';
      for (const ch of words) {
        const test = current + ch;
        if (ctx.measureText(test).width > maxWidth && current !== '') {
          lines.push(current);
          current = ch;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      return lines;
    };

    // canvas幅を確定してから列幅を計算
    canvas.width = 1720;
    const colW   = (canvas.width - PAD * 2 - COL_GAP * (numCols - 1)) / numCols;

    // 番号列幅を実測
    ctx.font = `${FS}px monospace`;
    const numColW  = ctx.measureText(String(maxNum) + '.  ').width;
    const textMaxW = colW - numColW;

    // 各エントリの折り返し行数・高さを事前計算
    const nameFont   = `${FS}px monospace`;
    const artistFont = `${FSA}px monospace`;
    const computed = entries.map(({ numStr, name, artist }) => {
      const nameLines   = wrapText(name, textMaxW, nameFont);
      const artistLines = artist ? wrapText(artist, textMaxW, artistFont) : [];
      const totalH = LINE_PAD
        + nameLines.length * (FS + 6)
        + (artistLines.length > 0 ? artistLines.length * (FSA + 4) + 4 : 0)
        + LINE_PAD;
      return { numStr, name, artist, nameLines, artistLines, totalH };
    });

    // 列ごとの合計高さを求めてキャンバス高さを決定
    const colHeights = Array.from({ length: numCols }, (_, c) =>
      computed.slice(c * COL_SIZE, (c + 1) * COL_SIZE).reduce((s, e) => s + e.totalH, 0)
    );
    const maxColH = Math.max(...colHeights);

    canvas.height = TITLE_H + PAD / 2 + maxColH + PAD;

    // 背景
    ctx.fillStyle = '#0d0d0d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // タイトル
    ctx.font      = `bold 40px monospace`;
    ctx.fillStyle = '#c97d2a';
    ctx.fillText('SET LIST', PAD, 58);

    // タイトル下区切り線
    ctx.strokeStyle = '#2e2e3e';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, TITLE_H - 10);
    ctx.lineTo(canvas.width - PAD, TITLE_H - 10);
    ctx.stroke();

    // 列区切り線
    for (let c = 1; c < numCols; c++) {
      const lineX = PAD + colW * c + COL_GAP * (c - 1) + COL_GAP / 2;
      ctx.strokeStyle = '#2e2e3e';
      ctx.lineWidth   = 1;
      ctx.beginPath();
      ctx.moveTo(lineX, TITLE_H);
      ctx.lineTo(lineX, canvas.height - PAD / 2);
      ctx.stroke();
    }

    // 各列ごとにエントリを描画
    for (let c = 0; c < numCols; c++) {
      const colX      = PAD + c * (colW + COL_GAP);
      const colItems  = computed.slice(c * COL_SIZE, (c + 1) * COL_SIZE);
      let   curY      = TITLE_H + PAD / 2;

      colItems.forEach(({ numStr, nameLines, artistLines, totalH }) => {
        const textStartY = curY + LINE_PAD;

        // 番号（最初の行に揃える）
        ctx.font      = nameFont;
        ctx.fillStyle = '#4e4e70';
        ctx.fillText(numStr, colX, textStartY + FS);

        // 曲名（折り返し）
        ctx.font      = nameFont;
        ctx.fillStyle = '#e8e8e8';
        nameLines.forEach((line, li) => {
          ctx.fillText(line, colX + numColW, textStartY + FS + li * (FS + 6));
        });

        // アーティスト名（折り返し）
        if (artistLines.length > 0) {
          const artistStartY = textStartY + nameLines.length * (FS + 6) + 4;
          ctx.font      = artistFont;
          ctx.fillStyle = '#6868a0';
          artistLines.forEach((line, li) => {
            ctx.fillText(line, colX + numColW, artistStartY + FSA + li * (FSA + 4));
          });
        }

        curY += totalH;
      });
    }

    const a    = document.createElement('a');
    a.download = `Setlist_${new Date().toISOString().slice(0, 10)}.png`;
    a.href     = canvas.toDataURL('image/png');
    a.click();
  };

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app">
      {/* Loading overlay */}
      {isLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
          <span>LOADING</span>
        </div>
      )}

      <Toast toast={toast} />

      {/* ── Header ── */}
      <header className="header">
        <div className="header__inner">
          {/* Left: logo or timer */}
          <div className="header__left">
            {isAdmin ? (
              <div className={`timer ${isRunning ? 'timer--running' : ''}`}>
                <span className="timer__label">{isRunning ? '● LIVE' : '○ OFF'}</span>
                <span className="timer__value">{timerDisplay}</span>
                {isRunning && sessionStats.count > 0 && (
                  <span className="timer__sub">{sessionStats.count}曲</span>
                )}
              </div>
            ) : (
              <div className="logo-wrap">
                <div className="logo">
                  <span className="logo__main">HanamiYa</span>
                  <span className="logo__sub">曲をタップしてリクエスト</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: actions */}
          <div className="header__right">
            {isAdmin && (
              <button
                className={`icon-btn icon-btn--badge ${reqCount > 0 ? 'icon-btn--alert' : ''}`}
                onClick={() => setActiveModal('request')}
                data-badge={reqCount > 0 ? reqCount : undefined}
                aria-label="リクエスト"
              >
                <Icon.Bell />
              </button>
            )}
            <button className="icon-btn" onClick={() => { setPopularExpanded(false); setIsMenuOpen(true); }} aria-label="メニュー">
              <Icon.Menu />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="main">

        {/* 配信者: 配信開始/終了はスクロールなしで押せるよう画面上部に常設 */}
        {isAdmin && (
          <div className="admin-stream-bar">
            <button
              className={`admin-stream-btn ${isRunning ? 'admin-stream-btn--stop' : 'admin-stream-btn--start'}`}
              onClick={toggleStream}
            >
              {isRunning ? <><Icon.Stop /> 配信終了 (STOP)</> : <><Icon.Play /> 配信開始 (START)</>}
            </button>
            {obsSettings.enabled && (
              <div className="obs-status-line">
                OBS: {obsStatus === 'connected'
                  ? `接続済み${obsStreaming ? '・配信中' : '・停止中'}`
                  : obsStatus === 'connecting' ? '接続中…'
                  : obsStatus === 'auth-error' ? 'パスワードが違います'
                  : '未接続'}
              </div>
            )}
            {pendingTwitcastUrl && (
              <button
                className="admin-stream-btn admin-stream-btn--twitcast"
                onClick={() => { window.open(pendingTwitcastUrl, '_blank'); setPendingTwitcastUrl(''); }}
              >
                ツイキャスを開いて概要欄にログを入れる
              </button>
            )}
          </div>
        )}

        {/* ═══ MUSIC VIEW ═══ */}
        {currentView === 'music' && (
          <div className="view view--music">
            {/* Sticky controls */}
            <div className="sticky-bar">
            {/* Artist tabs */}
              <div className="artist-tabs" id="tabContainer">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    className={`artist-tab ${currentTab === tab.id ? 'active' : ''}`}
                    onClick={() => setCurrentTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {/* Search + Sort */}
              <div className="search-row">
                <div className="search-input-wrap">
                  <span className="search-icon"><Icon.Search /></span>
                  <input
                    className="search-input"
                    type="text"
                    placeholder="曲名・アーティスト..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="search-clear" onClick={() => setSearchQuery('')}>
                      <Icon.X />
                    </button>
                  )}
                </div>
                <select
                  className="sort-select"
                  value={sortType}
                  onChange={(e) => setSortType(e.target.value)}
                >
                  <option value="artist">アーティスト順</option>
                  <option value="name">曲名順</option>
                  <option value="date">直近歌った順</option>
                </select>
              </div>
              <div className="result-count">{filteredSongs.length} 曲</div>
            </div>

            {/* Song list */}
            <div
              id="songListScroll"
              ref={songListRef}
              className="song-list"
              onScroll={(e) => setShowScrollTop(e.target.scrollTop > 100)}
            >
              {filteredSongs.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">♪</span>
                  <p>見つかりませんでした</p>
                </div>
              ) : (
                filteredSongs.map((s, i) => (
                  <SongCard key={s.id || i} song={s} onClick={() => handleSongTap(s)} badge={isRequested(s) ? 'リクエスト中' : undefined} />
                ))
              )}
            </div>
          </div>
        )}

        {/* ═══ SETLIST VIEW ═══ */}
        {currentView === 'setlist' && isAdmin && (
          <div className="view view--setlist">
            <div className="panel">
              <div className="panel__header">
                <span className="panel__title">セットリスト</span>
                <span className="panel__count">{setlist.length}曲</span>
                {setlist.length > 0 && (
                  <button className="text-btn text-btn--danger" onClick={() => { if (window.confirm('セトリを全削除しますか？')) setSetlist([]); }}>
                    全削除
                  </button>
                )}
              </div>

              {setlist.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">♩</span>
                  <p>曲が追加されていません</p>
                  <button className="outline-btn" onClick={() => setCurrentView('music')}>曲を選ぶ</button>
                </div>
              ) : (
                <div className="setlist-items">
                  {setlist.map((s, i) => (
                    <div key={s.instanceId} className="setlist-item">
                      <span className="setlist-item__num">{i + 1}</span>
                      <div className="setlist-item__info" onClick={() => handleSongTap(s)}>
                        <span className="setlist-item__name">{s.name}</span>
                        <span className="setlist-item__artist">{s.artist}</span>
                      </div>
                      <button className="icon-btn icon-btn--danger" onClick={() => removeFromSetlist(s.instanceId)}>
                        <Icon.Trash />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══ LOG VIEW ═══ */}
        {currentView === 'log' && isAdmin && (
          <div className="view view--log">

            {/* Session stats */}
            {isRunning && (
              <div className="stats-bar">
                <div className="stat">
                  <span className="stat__val">{sessionStats.count}</span>
                  <span className="stat__lbl">歌った曲数</span>
                </div>
                <div className="stat">
                  <span className="stat__val">{timerDisplay}</span>
                  <span className="stat__lbl">経過時間</span>
                </div>
                <div className="stat">
                  <span className="stat__val">{songCount}</span>
                  <span className="stat__lbl">総曲数</span>
                </div>
              </div>
            )}

            {/* Random picks */}
            {random20.length > 0 && (
              <div className="panel panel--accent">
                <div className="panel__header">
                  <span className="panel__title">ランダム20選</span>
                  <button className="icon-btn" onClick={() => setRandom20([])}><Icon.X /></button>
                </div>
                <div className="random-list">
                  {random20.map((s, i) => (
                    <button key={i} className="random-item" onClick={() => handleSongTap(s)}>
                      <span className="random-item__num">{i + 1}</span>
                      <div className="random-item__info">
                        <span className="random-item__name">{s.name}</span>
                        <span className="random-item__artist">{s.artist}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Log panel */}
            <div className="panel">
              <div className="panel__header">
                <span className="panel__title">配信ログ</span>
                <div className="panel__actions">
                  <button className="icon-btn" title="コピー" onClick={() => { navigator.clipboard.writeText(logText); showToast('コピーしました', 'success'); }}><Icon.Copy /></button>
                  <button className="icon-btn" title="画像保存" onClick={downloadSetlistImage}><Icon.Img /></button>
                  <button className="icon-btn" title="ランダム20選" onClick={() => setRandom20(fyShuffle(songs).slice(0, 20))}><Icon.Shuffle /></button>
                </div>
              </div>
              <textarea
                className="log-area"
                value={logText}
                readOnly
                placeholder="START を押すとここにログが溜まります"
              />
            </div>

            {/* Sync */}
            <button className="action-btn action-btn--secondary" onClick={() => fetchData(true)}>
              <Icon.Sync /> 最新データに同期
            </button>

            {/* Add song shortcut */}
            <button className="action-btn action-btn--primary" onClick={() => setActiveModal('addSong')}>
              <Icon.Plus /> 新曲を追加
            </button>
          </div>
        )}
      </main>

      {/* ── Bottom nav ── */}
      <nav className="bottom-nav">
        {isAdmin ? (
          <>
            <button className={`nav-btn ${currentView === 'music' ? 'active' : ''}`} onClick={() => setCurrentView('music')}>
              <span className="nav-btn__icon"><Icon.Music /></span>
              <span className="nav-btn__label">曲選択</span>
            </button>
            <button className={`nav-btn ${currentView === 'setlist' ? 'active' : ''}`} onClick={() => setCurrentView('setlist')}>
              <span className="nav-btn__icon"><Icon.List /></span>
              <span className="nav-btn__label">セトリ{setlist.length > 0 && <span className="nav-badge">{setlist.length}</span>}</span>
            </button>
            <button className={`nav-btn ${currentView === 'log' ? 'active' : ''}`} onClick={() => setCurrentView('log')}>
              <span className="nav-btn__icon"><Icon.Log /></span>
              <span className="nav-btn__label">ログ/追加</span>
            </button>
          </>
        ) : (
          <>
            {['all','弾き語り','カラオケ'].map((t) => (
              <button key={t} className={`nav-btn ${selectedType === t ? 'active' : ''}`} onClick={() => setSelectedType(t)}>
                <span className="nav-btn__label">{t === 'all' ? 'すべて' : t}</span>
              </button>
            ))}
          </>
        )}
      </nav>

      {/* ── Floating buttons ── */}
      {showScrollTop && (
        <button className="fab fab--top" onClick={() => songListRef.current?.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="トップへ">
          <Icon.Up />
        </button>
      )}
      {!isAdmin && (
        <button className="fab fab--msg" onClick={() => setActiveModal('msg')} aria-label="メッセージ">
          <Icon.Msg />
        </button>
      )}

      {/* ── Side menu ── */}
      {isMenuOpen && <div className="overlay" onClick={() => setIsMenuOpen(false)} />}
      <aside className={`side-menu ${isMenuOpen ? 'open' : ''}`}>
        <div className="side-menu__header">
          <span className="side-menu__title">MENU</span>
          <button className="icon-btn" onClick={() => setIsMenuOpen(false)}><Icon.X /></button>
        </div>
        <div className="side-menu__body">
          {isAdmin && (
            <button
              className={`menu-link menu-link--stream ${isRunning ? 'menu-link--danger' : 'menu-link--go'}`}
              onClick={toggleStream}
            >
              {isRunning ? <><Icon.Stop /> 配信終了 (STOP)</> : <><Icon.Play /> 配信開始 (START)</>}
            </button>
          )}
          {isAdmin && (
            <div className="menu-section obs-settings">
              <span className="menu-section__title">OBS連携・ツイキャス</span>
              <label className="obs-settings__row obs-settings__row--check">
                <input
                  type="checkbox"
                  checked={obsSettings.enabled}
                  onChange={(e) => updateObsSettings({ enabled: e.target.checked })}
                />
                <span>OBS連携を有効にする（ワンボタンで配信とログを連動）</span>
              </label>
              <div className="obs-settings__status">
                状態: {!obsSettings.enabled ? '無効'
                  : obsStatus === 'connected' ? `接続済み${obsStreaming ? '・配信中' : '・停止中'}`
                  : obsStatus === 'connecting' ? '接続中…'
                  : obsStatus === 'auth-error' ? 'パスワードが違います'
                  : '未接続'}
              </div>
              <label className="obs-settings__label">ホスト
                <input className="text-input obs-settings__input" type="text" value={obsSettings.host}
                  onChange={(e) => updateObsSettings({ host: e.target.value })} placeholder="127.0.0.1" />
              </label>
              <label className="obs-settings__label">ポート
                <input className="text-input obs-settings__input" type="number" value={obsSettings.port}
                  onChange={(e) => updateObsSettings({ port: Number(e.target.value) || 4455 })} placeholder="4455" />
              </label>
              <label className="obs-settings__label">obs-websocket パスワード
                <input className="text-input obs-settings__input" type="password" value={obsSettings.password}
                  onChange={(e) => updateObsSettings({ password: e.target.value })} placeholder="OBSで設定したパスワード" autoComplete="off" />
              </label>
              <button
                className="popular-more-btn"
                onClick={async () => {
                  if (!obsSettings.enabled) updateObsSettings({ enabled: true });
                  disconnectObs();
                  // 設定反映後に接続し直す
                  setTimeout(() => {
                    connectObs()
                      .then(() => showToast('OBSに接続しました', 'success'))
                      .catch((e) => showToast(`OBSに接続できません: ${e.message || e}`, 'error'));
                  }, 50);
                }}
              >接続テスト</button>
              <p className="obs-settings__note">
                OBSの「ツール → obs-websocket設定」で「WebSocketサーバーを有効にする」にチェックし、パスワードをここに入れてください。設定とパスワードはこの端末のブラウザにだけ保存されます。
              </p>
              <p className="obs-settings__note">
                OBSの「表示 → ドック → カスタムブラウザドック」にこのサイトのURLを追加すると、OBSの中から操作できます。
              </p>
              <label className="obs-settings__label">ツイキャスのアーカイブ／録画管理ページのURL
                <input className="text-input obs-settings__input" type="url" value={twitcastUrl}
                  onChange={(e) => updateTwitcastUrl(e.target.value)} placeholder="https://twitcasting.tv/…" />
              </label>
              <p className="obs-settings__note">
                配信終了（STOP）時にログをコピーして、このURLを新しいタブで開きます。Chrome拡張を入れていると、録画の編集画面で概要欄にログが自動入力されます（保存ボタンは自分で押してください）。
              </p>
              <p className="obs-settings__note">
                Chrome拡張の入れ方: ZIPを解凍し、Chromeで chrome://extensions を開き、デベロッパーモードをONにして「パッケージ化されていない拡張機能を読み込む」で解凍したフォルダを選んでください。
              </p>
            </div>
          )}
          <a href="https://x.com/0nomiya" target="_blank" rel="noopener noreferrer" className="menu-link" onClick={() => setIsMenuOpen(false)}>
            <Icon.Twitter /> X (Twitter)
          </a>
          <a href="https://nana-music.com/users/10383824" target="_blank" rel="noopener noreferrer" className="menu-link" onClick={() => setIsMenuOpen(false)}>
            <Icon.Nana /> nana-music
          </a>
          <a href="https://twitcasting.tv/0nomiya" target="_blank" rel="noopener noreferrer" className="menu-link" onClick={() => setIsMenuOpen(false)}>
            <Icon.TwitCas /> ツイキャス
          </a>
          <div className="menu-section">
            <span className="menu-section__title">人気リクエスト TOP10</span>
            <p className="popular-note">今後のリクエストから集計しています</p>
            {!popularityLoaded ? (
              <p className="empty-inline popular-empty">読み込み中…</p>
            ) : popularity.length === 0 ? (
              <p className="empty-inline popular-empty">まだ集計中です。リクエストが届くとここに表示されます。</p>
            ) : (
              <>
                <div className="popular-list">
                  {(popularExpanded ? popularity : popularity.slice(0, 3)).map((p, i) => (
                    <button
                      key={`${p.name}\u0000${p.artist}`}
                      className="popular-item"
                      onClick={() => { setSearchQuery(p.name); setIsMenuOpen(false); songListRef.current?.scrollTo({ top: 0 }); }}
                    >
                      <span className="popular-item__rank">{i + 1}</span>
                      <div className="popular-item__info">
                        <span className="popular-item__name">{p.name}</span>
                        <span className="popular-item__artist">{p.artist}</span>
                      </div>
                      <span className="popular-item__count">{p.count}回</span>
                    </button>
                  ))}
                </div>
                {popularity.length > 3 && (
                  <button
                    className="popular-more-btn"
                    onClick={() => setPopularExpanded((v) => !v)}
                    aria-expanded={popularExpanded}
                  >
                    {popularExpanded ? '閉じる ▲' : `すべて見る（あと${popularity.length - 3}曲） ▼`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <div className="side-menu__footer">
          <button
            className={`menu-link ${isAdmin ? 'menu-link--danger' : ''}`}
            onClick={() => { isAdmin ? handleLogout() : (setActiveModal('login'), setIsMenuOpen(false)); }}
          >
            {isAdmin ? 'ログアウト' : 'ログイン'}
          </button>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════════════════════════ */}

      {/* Login */}
      <Modal show={activeModal === 'login'} onClose={() => closeModal(null)} title="ADMIN LOGIN" size="sm" keyboardSafe>
        <div className="form-group">
          <input
            ref={adminPassRef}
            type="password"
            className="text-input text-input--center"
            placeholder="PASSWORD"
            inputMode="numeric"
            onKeyDown={(e) => e.key === 'Enter' && executeLogin()}
            autoFocus
          />
        </div>
        <button className="action-btn action-btn--primary" onClick={executeLogin}>
          ログイン
        </button>
      </Modal>

      {/* Confirm Request (guest) */}
      <Modal show={activeModal === 'confirmReq' && !!selectedSong} onClose={() => closeModal(null)} title="リクエスト" size="sm">
        {selectedSong && (
          <>
            <div className="confirm-song">
              <p className="confirm-song__name">{selectedSong.name}</p>
              <p className="confirm-song__artist">{selectedSong.artist}</p>
            </div>
            {isRequested(selectedSong) ? (
              <>
                <p className="confirm-lead">この曲はリクエスト中です</p>
                <div className="btn-row">
                  <button className="action-btn action-btn--ghost" onClick={() => closeModal(null)}>閉じる</button>
                  <button className="action-btn action-btn--primary" disabled>リクエスト中</button>
                </div>
              </>
            ) : (
              <>
                <p className="confirm-lead">この曲をリクエストしますか？</p>
                <div className="btn-row">
                  <button className="action-btn action-btn--ghost" onClick={() => closeModal(null)}>やめる</button>
                  <button className="action-btn action-btn--primary" onClick={sendRequest}>リクエスト！</button>
                </div>
              </>
            )}
          </>
        )}
      </Modal>

      {/* Confirm Sing (admin) */}
      <Modal show={activeModal === 'confirmSing' && !!selectedSong} onClose={() => closeModal(null)} title="曲を歌う" size="md">
        {selectedSong && (
          <>
            <div className="confirm-song">
              <p className="confirm-song__name">{selectedSong.name}</p>
              <p className="confirm-song__artist">{selectedSong.artist}</p>
            </div>

            {/* Chord links */}
            {(selectedSong.ufret || selectedSong.chordwiki || selectedSong.linne) && (
              <div className="chord-links">
                <p className="chord-links__label"><Icon.Link /> コード譜</p>
                {selectedSong.ufret && (
                  <a href={selectedSong.ufret} target="_blank" rel="noopener noreferrer" className="chord-link chord-link--primary">
                    U-FRET を開く
                  </a>
                )}
                {selectedSong.chordwiki && (
                  <a href={selectedSong.chordwiki} target="_blank" rel="noopener noreferrer" className="chord-link chord-link--blue">
                    Chordwiki を開く
                  </a>
                )}
                {selectedSong.linne && (
                  <a href={selectedSong.linne} target="_blank" rel="noopener noreferrer" className="chord-link chord-link--orange">
                    リンネのコードブック
                  </a>
                )}
              </div>
            )}

            <div className="btn-row btn-row--3">
              <button className="action-btn action-btn--ghost" onClick={() => closeModal(null)}>やめる</button>
              <button className="action-btn action-btn--secondary" onClick={addToSetlist}>セトリ追加</button>
              <button className="action-btn action-btn--primary" onClick={executeSing}><Icon.Mic /> 歌う！</button>
            </div>
          </>
        )}
      </Modal>

      {/* Requests */}
      <Modal show={activeModal === 'request'} onClose={() => closeModal(null)} title="リクエスト / メッセージ" size="lg">
        <div className="request-sections">
          <section className="request-section">
            <h4 className="request-section__title"><Icon.Music /> 曲リクエスト <span className="badge">{songReqCount}</span></h4>
            {songReqCount === 0 ? (
              <p className="empty-inline">リクエストはありません</p>
            ) : (
              requests.filter((r) => r.artist !== ' MESSAGE').map((req, i) => (
                <div key={i} className="request-item" onClick={() => handleSongTap({ name: req.name, artist: req.artist }, true, req.id)}>
                  <div className="request-item__info">
                    <span className="request-item__name">{req.name}</span>
                    <span className="request-item__artist">{req.artist}</span>
                  </div>
                  <button className="icon-btn icon-btn--danger" onClick={(e) => { e.stopPropagation(); deleteRequest(req.id); }}>
                    <Icon.Trash />
                  </button>
                </div>
              ))
            )}
          </section>
          <section className="request-section">
            <h4 className="request-section__title"><Icon.Msg /> メッセージ <span className="badge badge--accent">{msgCount}</span></h4>
            {msgCount === 0 ? (
              <p className="empty-inline">メッセージはありません</p>
            ) : (
              requests.filter((r) => r.artist === ' MESSAGE').map((req, i) => (
                <div key={i} className="request-item request-item--msg" onClick={() => { setSelectedMessage(req); setActiveModal('msgDetail'); }}>
                  <div className="request-item__info">
                    <span className="request-item__preview">{req.name}</span>
                  </div>
                  <button className="icon-btn icon-btn--danger" onClick={(e) => { e.stopPropagation(); deleteRequest(req.id); }}>
                    <Icon.Trash />
                  </button>
                </div>
              ))
            )}
          </section>
        </div>
      </Modal>

      {/* Message detail */}
      <Modal show={activeModal === 'msgDetail' && !!selectedMessage} onClose={() => closeModal('request')} title="メッセージ" size="md">
        {selectedMessage && (
          <>
            <div className="msg-body">{selectedMessage.name}</div>
            <button className="action-btn action-btn--ghost" onClick={() => closeModal('request')}>← 戻る</button>
          </>
        )}
      </Modal>

      {/* Send message (guest) */}
      <Modal show={activeModal === 'msg'} onClose={() => closeModal(null)} title="メッセージを送る" size="md">
        <textarea ref={chatRef} className="textarea" placeholder="配信者へのメッセージを入力..." rows={5} />
        <button className="action-btn action-btn--primary" onClick={sendMessage}>
          <Icon.Msg /> 送信する
        </button>
      </Modal>

      {/* Add song (admin) */}
      <Modal show={activeModal === 'addSong'} onClose={() => closeModal(null)} title="新曲をNotionへ追加" size="md">
        <div className="form-group">
          <label className="form-label">曲名</label>
          <input className="text-input" type="text" placeholder="曲名を入力" value={newSong} onChange={(e) => setNewSong(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">アーティスト</label>
          <input className="text-input" type="text" placeholder="アーティスト名" value={newArtist} onChange={(e) => setNewArtist(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">完成度</label>
          <select className="text-input" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            <option value="フル">フル</option>
            <option value="ワンコーラス">ワンコーラス</option>
            <option value="２番まで">２番まで</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">カテゴリ（複数選択可）</label>
          <div className="type-toggle-group">
            {['カラオケ', '弾き語り'].map((t) => (
              <button
                key={t}
                type="button"
                className={`type-toggle ${newType.includes(t) ? 'type-toggle--active' : ''}`}
                onClick={() => setNewType((prev) =>
                  prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <button className="action-btn action-btn--primary" onClick={handleAddSong}>
          <Icon.Plus /> Notionに追加
        </button>
      </Modal>
    </div>
  );
}
