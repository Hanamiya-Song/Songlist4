import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import './App.css';

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const GAS_URL =
  'https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec';
const OHMORI_GROUP = ['Mrs. GREEN APPLE', 'Siip', '大森元貴'];

// ─── CHARACTER (ドット絵) ────────────────────────────────────────────────────
// ユーザーのキャラクター(赤髪・黄色い目・丸メガネ・白い服)をドット絵化したもの。
// バイナリPNGは snapshot-push が UTF-8 ファイルしか扱えないため、
// 全身ちびキャラの歩行3コマ(各64x96、減色)を base64 データURIとして埋め込んでいる。
const CHARACTER_WALK = [
  'data:image/png;base64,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',
  'data:image/png;base64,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',
  'data:image/png;base64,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'
];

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
  // その場でとことこ歩く: 立ち(0)→左足前(1)→立ち(0)→右足前(2)を0.45秒ごとに切替
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const seq = [0, 1, 0, 2];
    let i = 0;
    const t = setInterval(() => { i = (i + 1) % seq.length; setFrame(seq[i]); }, 450);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="character" title={label ? `HanamiYa・${label}` : 'HanamiYa'} aria-hidden="true">
      <img className="character__img" src={CHARACTER_WALK[frame]} alt="" />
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
