import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import './App.css';

// ─── CONFIG ─────────────────────────────────────────────────────────────────
const GAS_URL =
  'https://script.google.com/macros/s/AKfycbz7kW9twNTTsjRywwreARdfdpDFndIwYd2KPUenF7Yp3XhsIQH613qslACjCFxti2JiJw/exec';
const OHMORI_GROUP = ['Mrs. GREEN APPLE', 'Siip', '大森元貴'];

// ─── CHARACTER (ドット絵) ────────────────────────────────────────────────────
// ユーザーのキャラクター(赤髪・黄色い目・丸メガネ・白い服)をドット絵化したもの。
// バイナリPNGは snapshot-push が UTF-8 ファイルしか扱えないため、
// 横向き全身ちびキャラの歩行3コマ(各64x96、48色に減色、v2)を base64 データURIとして埋め込んでいる。
// 参考: IMG_0747.png の横向き・大頭(約2.5頭身)の安定したシルエット。赤髪・黄色い目・金縁丸メガネ・白い服は維持。
const CHARACTER_WALK = [
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABgCAYAAACtxXToAAAMN0lEQVR4nOWce4xcVR3HP+fc2WV3Z9lnYbtWFwJLYUsf1DYoBdEA5RUSYlFqirZNE0U0KZCV+A4Ikhh1VVBSq0nT8pKiJGKEFIqiQAu2W1vowop2S1se7cLudrftbmcfc37+cefevTNzZ+bOs69vcjP3njmP3+93fud3fr9zzr1wikMdgzYFQCmFiKBUPAkhrQEYj0ZLQltRG7FQ4txrBUbg6XmfDlT2xm2v2eUsXVRhhApV0c6Nm+St97vc54H+Izxz731J+c6IjACW+2w8/4mApSCiNdfV1rrpD2x6Vc6d2VYUIRSs0svnXyRvdu6IS9sw45MoZau0iMF4WhMjKG0nGGzmwRaAAazYUIgaww1v/pv+ImlrQSptBFnZNI3rG5sQK8awMUn5xEjcs1EKS8Wne4XiphnFzb27mR0V5tdP4f69PYyLFIR2nW8FFkrWzbuEa6c0YZTNuB/zvo3Hut1hGpKFZMOwoLLKfXph5rw4+5IP8hJAmWXJ32fN44zIaF5EGGwhOFciYaIVd9Y1cVVNHeroUTtRF2ZE5FxLmWXJP8+fg1KZpShG0jYkxGuBF4lGUimNxvDLwV7Wf/ABkudQyEkDLK1l04y5WAGYJwPzJNCvxb78YLsMBjGKu3/6We4582OgyGsoZCWAVR0dUhsOy9NzP5VPm3GQhKFsDBhJz5PSEwz9uJt5H2/hnrNaWbF0Wc5CyNoPGBkZ4cyx8eAFElXbY+Tsu8lZw86pkrQiEQYLraExMsp14Roue+Th4PQkIJvxIzfU1vH11rb8jF5MAI4YkgiIMS9KkuxCurnl8re2U1VVxdDwcFY2IfAQsGKkNuZp8TNZb1EKUYpsRqcGakQYiUSyJieQtFoa6mVFTSOzdRnTKsKgDFGfUedY6IwwklIDJI5xe1gkzhIGm+l4n0HTV1XO53dsySp2CGwD6qITfKyyFlRqBkUMksKAeRnQSk26xUmOj8MesV+TJCTn3/ghIrwdiTAR0AlLrCst9g8dovXMZkQrELuIpaJZNeT2lhHbyhv70ipdZxlbUwI4PUrn5tNlXWoyoLHcQCerBhMYNiqWFsekIb3J88f5FRU0ZJhCk+gJkslEfYgRjRaw0GgRNvb3srG/N26IeF1bty7lLwSbGoXCxy74xgeJeQxNR0dZN+8SlAoeJwQSQNQ1WZ6eUcZlVjxMWlhYSvHcwIdA5mGS5PVpWxtUwpUIk/C7oa+XZ/t7OX1sPKUd8m0/SCbvspVTwKsTOi6vZtPhARY9+iQb+vpQWqf088H2+oL0MKJd++NtMy5oqqzkxcODmevyIJAAHJUVwZ3+3ILKsKGvly+s+S6LHn0SgEEr5BJ01MmmlcuoUbg9jVZxGpQRHiEYz3X1lCbmN54RvJ4YAk2DUWPUsm2vysqmaSxsbHLTldZoA7PCNYQib2AGNxP63nQWAxOxPP3DwzSGw1TEpifvSpAD75yeUlvSTL/OdAnwn/Gj7oJrEAQ24/1Adwi2HB6YLByjqe2+uQCYugWYugVs+7Oh/NA6bvr9Op4cPcTh8jI+qjgNlEk7HALBGQqSSLrm9LFxvjy1JWU06YesXeFETIgdGE1UzMaUz8WUz2XX1k5M5AhPfXUZ31/7JIPnnMWjB/ahjOVbhwMFPox5kOI/jUELlMc6JJrFYlFgT7A6bC9JDVohV42NhtrvXAjAt5f8gJcnxgkNDzMRDrMYWHz/xfxo+c0AHDkyDKfbihoST8jraoQmqoQth/u4pKYhM0HKJPXeZqK0b+uELIK8wBowNDysPmg+g1/v2cVoyCKitWvgLrvlcQ6ddzZz2s7jwvkXMaftPGYvXQ/AE++/r6quvMrOaEUBjVKaDQMfYvSkRoyGlDu8UqqwM/X62YO0NiI1snLlXurcofpBXbFzG1fs3MbnurYB0A+qdcYc9uzey+o7Z3Bg8EhcQFJfb6/xW5RRBvx8cD9bI8OMaduQWglkbDo8kJVr6w3Myqz0wywROW2MRGNBe/ejS9ym6+trqWhoZOLMbwJb3Lzdjy0R6IOLr3fT7mY6d33jWcD24F45NMCgFeKmNY/xuYWXAvBMdX16/8Fz72ymYLKLTyDPnaG2Wx5XNoM2ptZVc/fP72FqXTX/9eRZsXSZfPj008yvn8I9e3YpgBtq6wTg1UMDLPzttzDl9kzSD8rSWkRbqDTxQEhgIiYfAyza2clEOJz1NlrOy+JlCf72wYNDANy/1N8Zqa4Ou8w7zz/bt4sr1zzmMu/Fvw71pW1/xNJocC8gpwWRnDVgwnPf/dgSabtlnQL4x4GvyEud8Zqx5uF1av3a1fLE8luB5H1EB7MWXqoAogaGxsaJCpQBYmnE2FOdWJrNg320lFW6izOXvbWdcVBEsx8CeXglWpw4zhbA43F1+aUloqerO06LJjdAtfzqEy0sqJvCe8PD7Bs/mlR2aGyca6fYXumC7h1EjcmJl5w0QCklIpMNtt3yuHr7qa+JiRzBm5apHr8d356ubrl4ZhsAR8GX+UErRGdkkGskSl9lFdWVlQwND+fCSm42wM/PnqiYnRMBXvR0dcsFs2bww0+cDcD2QX870HnQTjdY3LjttaxXgr3IqaCtAYXZnXU2OY2CBhGXeT8MWiHu27ebH7acQ+fBPq6qqeOOd/dAHkM5HyYkz/KAPZvUZGC8/d29AExrqGPfwEEF8KVp0+SpAwfyPj2Sz+6ws2KdE3Zu3CQ7N25KW/6u9/Zyx7t7WPfFxUQR5TAPtotdiKMzeVdgocQo+My8ObzUuSNQfYmMVzU3cMGcmdREo64m3PfunqKdCvEi7wbWr10tA/1H2Pr6G27aYO8H7n1f/0eAHUc4097I/gES/YAlK25Di1AjQrihnhdf2uw7SxQaBWtg/drVsnj5rb7rBlGEnRs3xaXNutr2+Z0YvzZcydDwUVoa7MDJq+4nA8S+tEzep8xXUpRKyr4zRqItmGVHgiXt+dKcxlRK3nj+laR0x/d3sH7tannoN6sCG9NCoGAHJVNhxdJlUl9fS1VzAyP77RWfqmb/Ja/Fy29VZZYlPV3dRTsYWXJks00F9vmjxCCpmCi2BqR0mVd1dCQxeVt7uzIirqacDPDtST/mvWUyeYgnEpIYScf8iqXL5O3tL8r01lZZdM3CkgihKEPAcY8T1b+nq1uef+7ZlOXWPLxOAdK7fz9T66qLQVoS8j4r7IcomU5+HD8oigAg+RBENqg9rbyAlKRHwQUQm/YKEqqWAgUXgJTenc8LhdeANN51UO9uaHSsYPRkQuE1IM3BhKAe3oluAwpdZVFRtFngREHBBZBu+jseI7yih8MO2m9fKa0tZ3Fbe/txJYTCa0CWR1X9UNHQWABKgqGgArC0lsT3+Xq6urOO7y9bcCmtM+ZkvZaQC055I1jQ8WhpLTuee9l9dtb+t2x/k44HHgzcVvvtK+WPjzxSkqXxghrBqDFq1sJLpaerG4D5zZcDtgBOGSilxG/ct9++0n1+e/uL7n1i3vbbV8r01lZpaag/MRdEUvkBHQ88qFZ1dMjW198gVDbV1y1edM1C6XjgQTW9tVUqGhph4GChyUtCwQUQNUZdMGem+L5kEYPjEDlCSHSQIgP9JZsKi+IImWjsWwEJfbxr315e+OtfcNTby3hLQ710bu0sBjlpURQBVIerGIlEGPc5tTU0OsbvHvoFAOv/8CdXRH97ZTM/ufdebmtvZ2h0jLM9Zw2LiaIIwDmzk+oozeLltyqA6a2tArbKj0Qirptce1o5U3J4+eG4Q6Int6qjQxpT7BWUWdaJtZSUBZIYa2mol8TL+U8pJRk2TgqKkkWDXqTz8ESEXfv2loyW4scCWTqzJ9qKUiAE/eBJKaK/Y4IsGCu5AI6rcPikVH8HQbTA0tm88HbiIQhzJ+8QSPXe4amEU1wDcvzCw0mFMqVk/drVKXv5WPgBJe2W8Qx7BsfiVElJBZBpno9Kbq+/5oOSCiBTD1s5fJQlX5S0xWiW3/gpBUoqAAvFlu1vBj4oUQqUzOpYWosRoaaqiqbmZt555x0AmmtrAHtDtGf37pxfgMwVJVkQsbSWc885B4De/fsBqKqooKm5OS5fmpX0oqHo0q4NhyWR0VT4X09P3p/IzBZFtwGHRkYC5w0dA2+xJC1GBvqTniMD/a4dgMmhUWqUQN3sGN/Smf2AE+V06UmF/wMuUt/QmDsv2AAAAABJRU5ErkJggg==',
  'data:image/png;base64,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',
  'data:image/png;base64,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',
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
