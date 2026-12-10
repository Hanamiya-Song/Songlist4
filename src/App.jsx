import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import './App.css';

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const GAS_URL =
  'https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec';
const OHMORI_GROUP = ['Mrs. GREEN APPLE', 'Siip', '大森元貴'];

// ─── CHARACTER (ドット絵) ────────────────────────────────────────────────────
// ユーザーのキャラクター(赤髪・黄色い目・丸メガネ・白い服)をドット絵化したもの。
// バイナリPNGは snapshot-push が UTF-8 ファイルしか扱えないため、
// 96x96 に縮小・減色したPNGを base64 データURIとして埋め込んでいる。
const CHARACTER_IMG = 'data:image/png;base64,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';

// ─── SEASON (季節の装い) ────────────────────────────────────────────────────
// 月で季節を判定する。12月=クリスマス、1月=お正月、3-4月=桜、7-8月=夏、
// 10月=ハロウィン、それ以外=通常。装いはドット絵の上にSVGで重ねる。
const getSeason = (date = new Date()) => {
  const m = date.getMonth() + 1; // 1-12
  if (m === 12) return 'christmas';
  if (m === 1) return 'newyear';
  if (m === 3 || m === 4) return 'sakura';
  if (m === 7 || m === 8) return 'summer';
  if (m === 10) return 'halloween';
  return 'normal';
};
const SEASON_LABEL = {
  christmas: 'クリスマス', newyear: 'お正月', sakura: '桜',
  summer: '夏', halloween: 'ハロウィン', normal: '',
};

function SeasonAccessory({ season }) {
  if (season === 'christmas') return (
    <>
      <svg className="character__acc character__acc--santa" viewBox="0 0 48 40" aria-hidden="true">
        <path d="M4 28 Q10 8 28 6 Q38 6 42 14 L46 24 Q36 20 30 26 Z" fill="#e0314a" />
        <circle cx="44" cy="25" r="5" fill="#ffffff" />
        <rect x="0" y="26" width="34" height="9" rx="4.5" fill="#ffffff" />
      </svg>
      <svg className="character__snow" viewBox="0 0 24 24" aria-hidden="true">
        <g stroke="#bfe3ff" strokeWidth="2" strokeLinecap="round">
          <line x1="12" y1="3" x2="12" y2="21" /><line x1="4" y1="7.5" x2="20" y2="16.5" /><line x1="20" y1="7.5" x2="4" y2="16.5" />
        </g>
      </svg>
    </>
  );
  if (season === 'halloween') return (
    <svg className="character__acc character__acc--witch" viewBox="0 0 48 40" aria-hidden="true">
      <path d="M24 2 L35 26 L13 26 Z" fill="#7c3aed" />
      <rect x="14.5" y="20" width="19" height="5" fill="#f59e0b" />
      <ellipse cx="24" cy="28" rx="21" ry="5" fill="#5b21b6" />
    </svg>
  );
  if (season === 'summer') return (
    <svg className="character__acc character__acc--straw" viewBox="0 0 48 32" aria-hidden="true">
      <ellipse cx="24" cy="24" rx="22" ry="6" fill="#f2c94c" />
      <path d="M10 24 Q10 8 24 8 Q38 8 38 24 Z" fill="#f7d774" />
      <rect x="10" y="19" width="28" height="5" fill="#e0314a" />
    </svg>
  );
  if (season === 'sakura') return (
    <svg className="character__acc character__acc--sakura" viewBox="0 0 48 32" aria-hidden="true">
      <g fill="#ffb7c9">
        <ellipse cx="10" cy="8" rx="6" ry="4" transform="rotate(-30 10 8)" />
        <ellipse cx="38" cy="6" rx="6" ry="4" transform="rotate(25 38 6)" />
        <ellipse cx="40" cy="24" rx="5" ry="3.5" transform="rotate(-15 40 24)" />
      </g>
    </svg>
  );
  if (season === 'newyear') return (
    <svg className="character__acc character__acc--hachimaki" viewBox="0 0 48 12" aria-hidden="true">
      <rect x="0" y="1" width="48" height="10" rx="5" fill="#ffffff" />
      <circle cx="24" cy="6" r="3.5" fill="#e0314a" />
    </svg>
  );
  return null;
}

function CharacterSprite() {
  const season = getSeason();
  const label = SEASON_LABEL[season];
  return (
    <div className="character" title={label ? `HanamiYa・${label}` : 'HanamiYa'} aria-hidden="true">
      <img className="character__img" src={CHARACTER_IMG} alt="" />
      <span className="character__blink" />
      <SeasonAccessory season={season} />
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
                <CharacterSprite />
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
