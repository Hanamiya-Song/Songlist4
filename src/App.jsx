import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import './App.css';

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const GAS_URL =
  'https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec';
const OHMORI_GROUP = ['Mrs. GREEN APPLE', 'Siip', '大森元貴'];

// ─── CHARACTER (ドット絵・歩行GIF) ──────────────────────────────────────────
// ユーザーが送った歩行ドット絵(赤髪・黄色い目・丸メガネ・白い服、横向き3コマ、
// 元画像 384x192)。v2で色を修正: 元の絵は服・顔の塗りが背景と同じクリーム色
// (245,233,220)で、背景を色距離で透明化すると服・顔まで透けて輪郭だけが残り
// 暗背景で黒く見えていた。v2では輪郭をモルフォロジーで閉じて内側を穴埋めし、
// 内側のクリーム色を白(服)と肌色(顔)に塗り直してから透明化したため、元の色が
// そのまま残る。走りポーズ(右足を後ろに蹴り上げる3コマ目)は使わず、立ち→
// 左足前→立ち→左足前の順で1コマ500msのゆっくりした歩行(体はまっすぐ、
// ボブは2pxのみ)。元画像: workspace/user/media_library/image/ec5ba373-1b34-4ba9-aebf-aeede3d7f305.png
// GIF: workspace/character-work/walk-gif-v2.gif (90x190、4フレーム、500ms/コマ、ループ)
// コマ: workspace/character-work/walk-v2-frame-0/1.png
// プレビュー: workspace/character-work/walk-gif-v2-preview.png
// バイナリは snapshot-push が UTF-8 ファイルしか扱えないため、base64 データURIとして埋め込んでいる。
const WALK_GIF = 'data:image/gif;base64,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';

function CharacterSprite() {
  return (
    <div className="character" title="HanamiYa" aria-hidden="true">
      <img className="character__img" src={WALK_GIF} alt="" />
    </div>
  );
}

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
    const adminActions = ['verifyAuth','addSong','deleteRequest','startFromExternal','clearExternalStart','updateDate','getRequests'];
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

    // サーバ側が停止状態なら端末側も停止
    if (!serverStart) {
      if (isRunningRef.current || startTimeRef.current) {
        isRunningRef.current = false;
        startTimeRef.current = null;
        setIsRunning(false);
        setStartTime(null);
        setTimerDisplay('00:00');
      }
      return;
    }
    

    // サーバ側が開始状態なら同期
    if (startTimeRef.current !== serverStart) {
      startTimeRef.current = serverStart;
      setStartTime(serverStart);
    }
    if (!isRunningRef.current) {
      isRunningRef.current = true;
      setIsRunning(true);
    }

    // 配信中かつサーバーにログがある時だけ同期（空文字で上書きしない）
    const logRes = await callGAS({ action: 'getLog' });
    if (logRes && logRes.log) {
      setLogText(decodeURIComponent(logRes.log));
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
    isMutatingRef.current = true;      // ★同期ロック開始！
  
    try {
      if (!isRunning) {
        const res = await callGAS({ action: 'startFromExternal' }, true);
        if (res?.startTime) {
          const st = parseInt(res.startTime, 10);
          startTimeRef.current = st;
          setStartTime(st);
          setIsRunning(true);
          isRunningRef.current = true;
          setSessionStats({ count: 0, start: st });
          showToast('配信を開始しました！', 'success');
        }
      } else {
        if (!window.confirm('配信を終了しますか？')) {
          isMutatingRef.current = false; // キャンセル時は即ロック解除
          return;
        }
  
        // まず手元の表示を即座に消す
        setIsRunning(false);
        isRunningRef.current = false;
        startTimeRef.current = null;
        setStartTime(null);
        setTimerDisplay('00:00');
  
        // GAS側に停止を伝える
        await callGAS({ action: 'clearExternalStart' });
        
        localStorage.removeItem('setlist_backup');
        setLogText('');
        setSessionStats({ count: 0, start: null });
        showToast('配信を終了しました', 'info');
      }
    } catch (e) {
      console.error(e);
    } finally {
      // ★重要：GAS側の処理が反映されるまで少し待ってからロックを解除する
      setTimeout(() => {
        isMutatingRef.current = false;
      }, 2000); 
      setIsMenuOpen(false);
    }
  };

  const executeSing = async () => {
    if (!isRunning) { showToast('先にSTARTを押してください', 'error'); return; }
    
    isMutatingRef.current = true; // ロック開始
    
    const line = `${timerDisplay}  ${selectedSong.name || '無名'}\n`;
    const next = logText + line;
    setLogText(next);
    localStorage.setItem('setlist_backup', next);
    setSessionStats((p) => ({ ...p, count: p.count + 1 }));
    showToast(`♪ ${selectedSong.name} を記録しました`, 'success');
  
    try {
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
                <CharacterSprite />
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
            <button className="icon-btn" onClick={() => setIsMenuOpen(true)} aria-label="メニュー">
              <Icon.Menu />
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="main">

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
              <div className="popular-list">
                {popularity.map((p, i) => (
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
            )}
          </div>
          {isAdmin && (
            <button
              className={`menu-link menu-link--stream ${isRunning ? 'menu-link--danger' : 'menu-link--go'}`}
              onClick={toggleStream}
            >
              {isRunning ? <><Icon.Stop /> 配信終了 (STOP)</> : <><Icon.Play /> 配信開始 (START)</>}
            </button>
          )}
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
