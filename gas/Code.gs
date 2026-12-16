// ============================================================
// HanamiYa Songlist - GAS (Notion連携版・分割キャッシュ修正版)
// 0曲になる原因の修正: CacheServiceは1つの値が約100KBまで。
// 曲一覧のJSONをそのまま1キーに保存すると
// 「Exception: Argument too large: value」になり、getSongsが失敗する。
// この版ではJSONを約20,000文字ずつに分割して複数キーに保存する。
//
// 2026-12-10 追加:
// ・曲一覧キャッシュを6時間→5分に短縮し、新曲追加の反映を速くした
// ・リクエストの重複防止 (同じ曲名+アーティストが一覧にあれば追加しない)
// ・人気カウント: リクエスト回数をScriptPropertiesに永続保存し、
//   getPopularity で上位10曲を返す (CacheServiceは6時間で消えるため使わない)
//   カウントはこの版を貼り替えた後のリクエストから始まる (過去分は0から)
//
// 2026-12-17 追加:
// ・ツイキャスWebhook受け口 (doPost)。livestartでEXTERNAL_START_TIMEを設定し、
//   liveendでクリアする。サイト側のcheckExternalStartポーリングで
//   タイマー・ログが自動で始まり、終了で止まって書き込み確認が出る。
//   スマホ配信でも効くため、配信開始と同時にGASを叩くショートカットは不要になる。
//   設定手順は gas/WEBHOOK-SETUP.md を参照。
// ・曲追加時にコード譜リンクを自動で探してNotionに保存する。
//   U-FRET／ChordWiki／リンネのコードブックの曲ページを探し、
//   見つからなければ検索ページ等へのリンクを保存するので、
//   追加した曲には必ず3つともリンクが付く。取得に失敗しても曲追加は成功する。
// ・曲追加の検索（iTunes Search API）を中継する searchSongs を追加。
//   スマホのブラウザではJSONP(scriptタグ)が弾かれて検索が失敗することがあるため、
//   フロントは fetch → JSONP → このGAS中継 の順にフォールバックする。
// ・配信ログの端末間同期。GAS側を正本とし、セッションID（配信開始時刻）・
//   revision・更新時刻を持つ。曲記録は appendLog で1行ずつ追記するので、
//   別端末同士でログ全体を上書きし合わない。getLog / getStreamLog は管理者専用。
//   ログ本文はScriptPropertiesの1値9KB制限を避けるため分割保存する
//   （旧形式の STREAM_LOG 1キーも読み取り互換あり）。
//
// 1. 今使っているGASエディタのコードをこの内容で全置き換えする
// 2. 下の設定行に、今のGASに書いてある値とツイキャスWebhook用の値を入れる
// (このファイルにはトークン等を書いていないので、そのままでは動きません)
// 3. デプロイ > 新しいデプロイ > ウェブアプリ として再デプロイする
// (既存のデプロイを更新する場合は「デプロイを管理」から新バージョンで更新)
// 4. サイトを開き直して曲が出るか確認する
// ============================================================

const NOTION_TOKEN = "ここに今のNOTION_TOKENを入れる";
const DATABASE_ID = "ここに今のDATABASE_IDを入れる";
const ADMIN_PASS = "ここに今の管理パスワードを入れる";

// ---------- ツイキャスWebhook（配信開始/終了の自動検知） ----------
// 手順は gas/WEBHOOK-SETUP.md を参照。全部プレースホルダなので、
// 自分の値を入れるまではWebhookは無効（トークン未設定なら全て無視する）。
const TWITCASTING_WEBHOOK_TOKEN = "ここに自分で決めた長いランダム文字列を入れる";
const TWITCASTING_CLIENT_ID = "ここにツイキャスアプリのClientIDを入れる";
const TWITCASTING_CLIENT_SECRET = "ここにツイキャスアプリのClientSecretを入れる";
const TWITCASTING_USER_ID = "ここに自分のツイキャスscreen_idまたはユーザIDを入れる";

// ---------- 分割キャッシュ ----------
// 1キーあたりの上限に引っかからないよう、JSON文字列を分割して保存する
const CACHE_CHUNK_SIZE = 20000; // 文字数。日本語でも上限に届きにくい小さめの値
const SONG_CACHE_TTL = 300; // 曲一覧キャッシュの有効期限(秒)。5分にして新曲追加の反映を速くする
const POP_CHUNK_SIZE = 8000; // ScriptPropertiesは1値9KBまでのため、人気カウントJSONを分割して保存する
const POP_COUNT_KEY = "pop_counts";

function putChunkedCache(cache, baseKey, jsonString) {
clearChunkedCache(cache, baseKey);
// 念のため旧形式の1キーキャッシュも消す
cache.remove(baseKey);
const count = Math.ceil(jsonString.length / CACHE_CHUNK_SIZE);
for (let i = 0; i < count; i++) {
const chunk = jsonString.slice(i * CACHE_CHUNK_SIZE, (i + 1) * CACHE_CHUNK_SIZE);
cache.put(baseKey + "_" + i, chunk, SONG_CACHE_TTL);
}
cache.put(baseKey + "_count", String(count), SONG_CACHE_TTL);
}

function getChunkedCache(cache, baseKey) {
const countText = cache.get(baseKey + "_count");
if (countText === null) {
// 旧形式の1キーキャッシュが残っていればそれを使う (移行用)
const legacy = cache.get(baseKey);
return legacy;
}
const count = parseInt(countText, 10);
if (!count || count <= 0) return null;
let out = "";
for (let i = 0; i < count; i++) {
const chunk = cache.get(baseKey + "_" + i);
if (chunk === null) return null; // 欠けていたらキャッシュ無効として扱う
out += chunk;
}
return out;
}

function clearChunkedCache(cache, baseKey) {
const countText = cache.get(baseKey + "_count");
if (countText!== null) {
const count = parseInt(countText, 10) || 0;
for (let i = 0; i < count; i++) cache.remove(baseKey + "_" + i);
cache.remove(baseKey + "_count");
}
cache.remove(baseKey);
}

function clearSongCache() {
clearChunkedCache(CacheService.getScriptCache(), "song_list_cache");
}

// ---------- JSONPレスポンス ----------
function createResponse(data, callback) {
const json = JSON.stringify(data);
const safeCallback = (callback || "callback").replace(/[^\w]/g, "");
return ContentService
.createTextOutput(safeCallback + "(" + json + ")")
.setMimeType(ContentService.MimeType.JAVASCRIPT);
}


// ---------- 配信ログ同期（GASを正本にする） ----------
// STREAM_LOG_META: {sessionId,startTime,updatedAt,revision,state,endedAt,endedBy,eventIds}
// ログ本文は encodeURIComponent 済み文字列を STREAM_LOG_0.. に分割保存する。
// 旧形式の STREAM_LOG（1キー）だけがある場合はそれを読む。
const LOG_CHUNK_SIZE = 7000;

function readLogMeta_(props) {
  try {
    var raw = props.getProperty("STREAM_LOG_META");
    if (raw) return JSON.parse(raw);
  } catch (e) { /* 壊れていたら作り直す */ }
  return null;
}

function writeLogMeta_(props, meta) {
  props.setProperty("STREAM_LOG_META", JSON.stringify(meta));
}

function readStoredLogEncoded_(props) {
  var count = parseInt(props.getProperty("STREAM_LOG_COUNT") || "0", 10) || 0;
  if (count > 0) {
    var out = "";
    for (var i = 0; i < count; i++) {
      var chunk = props.getProperty("STREAM_LOG_" + i);
      if (chunk === null) return props.getProperty("STREAM_LOG") || "";
      out += chunk;
    }
    return out;
  }
  return props.getProperty("STREAM_LOG") || "";
}

function writeStoredLogEncoded_(props, encoded) {
  var oldCount = parseInt(props.getProperty("STREAM_LOG_COUNT") || "0", 10) || 0;
  var count = Math.ceil(encoded.length / LOG_CHUNK_SIZE);
  for (var i = 0; i < count; i++) {
    props.setProperty("STREAM_LOG_" + i, encoded.slice(i * LOG_CHUNK_SIZE, (i + 1) * LOG_CHUNK_SIZE));
  }
  for (var j = count; j < oldCount; j++) props.deleteProperty("STREAM_LOG_" + j);
  if (count > 0) props.setProperty("STREAM_LOG_COUNT", String(count));
  else props.deleteProperty("STREAM_LOG_COUNT");
  // 旧フロント互換: 収まる長さなら STREAM_LOG にも同じ内容を置く
  if (encoded.length <= 8000) props.setProperty("STREAM_LOG", encoded);
  else props.deleteProperty("STREAM_LOG");
}

function decodeLogSafe_(encoded) {
  if (!encoded) return "";
  try { return decodeURIComponent(encoded); } catch (e) { return encoded; }
}

// メタが無い旧データからでも同期できるよう、現在値からメタを合成する
function ensureLogMeta_(props) {
  var meta = readLogMeta_(props);
  var external = props.getProperty("EXTERNAL_START_TIME");
  if (meta && meta.sessionId) return meta;
  var encoded = readStoredLogEncoded_(props);
  meta = {
    sessionId: external || (encoded ? "legacy" : ""),
    startTime: external ? Number(external) : 0,
    updatedAt: 0,
    revision: 0,
    state: external ? "running" : (encoded ? "stopped" : "idle"),
    endedAt: 0,
    endedBy: "",
    eventIds: []
  };
  if (meta.sessionId) writeLogMeta_(props, meta);
  return meta;
}

function publicLogState_(props, includeLog) {
  var meta = ensureLogMeta_(props);
  var external = props.getProperty("EXTERNAL_START_TIME");
  var state = {
    status: "success",
    startTime: external || null,
    sessionId: meta.sessionId || "",
    sessionStartTime: meta.startTime || 0,
    updatedAt: meta.updatedAt || 0,
    revision: meta.revision || 0,
    state: external ? "running" : (meta.state || "idle"),
    endedAt: meta.endedAt || 0,
    endedBy: meta.endedBy || "",
    eventIds: meta.eventIds || []
  };
  if (includeLog) state.log = readStoredLogEncoded_(props);
  return state;
}

function withLogLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// 配信開始。既に配信中なら同じセッションに合流し、開始時刻もログも変えない。
function startStreamSession_(startMs, source) {
  return withLogLock_(function () {
    var props = PropertiesService.getScriptProperties();
    var external = props.getProperty("EXTERNAL_START_TIME");
    if (external) {
      var meta = readLogMeta_(props);
      if (!meta || meta.sessionId !== external) {
        // ショートカット等で外部から開始された新しいセッション
        writeStoredLogEncoded_(props, "");
        meta = {
          sessionId: external, startTime: Number(external), updatedAt: Date.now(),
          revision: 1, state: "running", endedAt: 0, endedBy: "", eventIds: []
        };
        writeLogMeta_(props, meta);
      }
      var joined = publicLogState_(props, true);
      joined.joined = true;
      return joined;
    }
    var start = startMs && startMs > 0 ? startMs : Date.now();
    props.setProperty("EXTERNAL_START_TIME", String(start));
    writeStoredLogEncoded_(props, "");
    writeLogMeta_(props, {
      sessionId: String(start), startTime: start, updatedAt: Date.now(),
      revision: 1, state: "running", endedAt: 0, endedBy: "", eventIds: []
    });
    var created = publicLogState_(props, true);
    created.joined = false;
    return created;
  });
}

// 配信終了。ログは消さず、状態だけ stopped にする。
function stopStreamSession_(source) {
  return withLogLock_(function () {
    var props = PropertiesService.getScriptProperties();
    var external = props.getProperty("EXTERNAL_START_TIME");
    var meta = ensureLogMeta_(props);
    if (external) props.deleteProperty("EXTERNAL_START_TIME");
    if (external || meta.state === "running") {
      meta.state = "stopped";
      meta.endedAt = Date.now();
      meta.endedBy = source || "";
      meta.updatedAt = Date.now();
      meta.revision = (meta.revision || 0) + 1;
      if (meta.sessionId) writeLogMeta_(props, meta);
    }
    var state = publicLogState_(props, true);
    state.status = "cleared";
    return state;
  });
}

// 曲記録の追記。別端末同士でも全体上書きにならないよう1行だけ足す。
function appendLogLine_(params) {
  return withLogLock_(function () {
    var props = PropertiesService.getScriptProperties();
    var meta = ensureLogMeta_(props);
    var sessionId = String(params.sessionId || "");
    if (!meta.sessionId || (sessionId && sessionId !== meta.sessionId)) {
      var conflict = publicLogState_(props, true);
      conflict.status = "conflict";
      return conflict;
    }
    var eventId = String(params.eventId || "");
    if (eventId && (meta.eventIds || []).indexOf(eventId) !== -1) {
      return publicLogState_(props, true); // 再送は二重に足さない
    }
    var line = decodeLogSafe_(params.line || "");
    if (line) {
      var text = decodeLogSafe_(readStoredLogEncoded_(props));
      if (text && text.slice(-1) !== "\n") text += "\n";
      text += line;
      writeStoredLogEncoded_(props, encodeURIComponent(text));
    }
    meta.updatedAt = Date.now();
    meta.revision = (meta.revision || 0) + 1;
    if (eventId) {
      meta.eventIds = (meta.eventIds || []).concat([eventId]).slice(-100);
    }
    writeLogMeta_(props, meta);
    return publicLogState_(props, true);
  });
}

// ログ全体の保存（互換用）。新しい revision を古い内容で上書きしない。
function saveLogWhole_(params) {
  return withLogLock_(function () {
    var props = PropertiesService.getScriptProperties();
    var meta = ensureLogMeta_(props);
    var sessionId = String(params.sessionId || "");
    if (sessionId && meta.sessionId && sessionId !== meta.sessionId) {
      var conflict = publicLogState_(props, true);
      conflict.status = "conflict";
      return conflict;
    }
    var encoded = params.log || "";
    var current = readStoredLogEncoded_(props);
    if (params.expectedRevision !== undefined && params.expectedRevision !== "" &&
        Number(params.expectedRevision) !== (meta.revision || 0) && encoded !== current) {
      var stale = publicLogState_(props, true);
      stale.status = "conflict";
      return stale;
    }
    writeStoredLogEncoded_(props, encoded);
    if (!meta.sessionId) {
      var external = props.getProperty("EXTERNAL_START_TIME");
      meta.sessionId = sessionId || external || "legacy";
      meta.startTime = external ? Number(external) : (Number(meta.sessionId) || 0);
    }
    meta.state = props.getProperty("EXTERNAL_START_TIME") ? "running" : "stopped";
    meta.updatedAt = Date.now();
    meta.revision = (meta.revision || 0) + 1;
    writeLogMeta_(props, meta);
    return publicLogState_(props, true);
  });
}

function doGet(e) {
const action = e.parameter.action;
const callback = e.parameter.callback;
const props = PropertiesService.getScriptProperties();
const inputPass = e.parameter.password || e.parameter.pass;
const refresh = e.parameter.refresh === "true";

const adminActions = [
"verifyAuth", "addSong", "deleteRequest", "startFromExternal",
"updateDate", "getRequests", "saveLog", "searchSongs",
"getLog", "getStreamLog", "appendLog"
];

if (adminActions.indexOf(action)!== -1) {
if (inputPass!== ADMIN_PASS) {
return createResponse({ success: false, error: "認証エラー"}, callback);
}
}

if (action === "startFromExternal") {
return createResponse(startStreamSession_(0, e.parameter.source || "site"), callback);
}

if (action === "checkExternalStart") {
// リスナーも使うため、ログ本文は返さず開始時刻と同期メタだけ返す
return createResponse(publicLogState_(props, false), callback);
}

if (action === "clearExternalStart") {
return createResponse(stopStreamSession_(e.parameter.source || ""), callback);
}

let result;

try {
if (action === "verifyAuth") result = { success: true};
else if (action === "getSongs") result = getSongsFromNotion(refresh);
else if (action === "getRequests") result = getRequestsInternal();
else if (action === "getRequestedSongs") result = getRequestedSongsInternal();
else if (action === "getPopularity") result = getPopularityTop(10);
else if (action === "sendRequest") {
result = sendRequestInternal(e.parameter.name, e.parameter.artist);
}
else if (action === "deleteRequest") {
deleteRequestInternal(e.parameter.id);
result = { status: "success"};
}
else if (action === "updateDate") {
updateLastSungDate(e.parameter.id);
result = { status: "success"};
}
else if (action === "addSong") {
result = addSongToNotion(e.parameter.name, e.parameter.artist, e.parameter.status, e.parameter.type);
}
else if (action === "searchSongs") {
result = searchSongsViaItunes(e.parameter.term || e.parameter.q || "");
}
else if (action === "saveLog") {
result = saveLogWhole_(e.parameter);
}
else if (action === "appendLog") {
result = appendLogLine_(e.parameter);
}
else if (action === "getLog" || action === "getStreamLog") {
result = publicLogState_(props, true);
}
else result = { status: "error", message: "Invalid action"};
} catch (err) {
result = { status: "error", message: err.toString()};
}

return createResponse(result, e.parameter.callback);
}

// ---------- 曲検索の中継 (iTunes Search API) ----------
// スマホのブラウザでJSONPが弾かれる場合のフォールバック。
// 管理者専用アクション (adminActions) なので、パスワードが合わないと呼ばれない。
function searchSongsViaItunes(term) {
var q = String(term || "").trim();
if (q.length < 2) return { resultCount: 0, results: [] };
var url = "https://itunes.apple.com/search"
+ "?term=" + encodeURIComponent(q)
+ "&country=JP&lang=ja_jp&media=music&entity=song&limit=15";
var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
var code = res.getResponseCode();
if (code !== 200) {
throw new Error("iTunes検索に失敗しました (HTTP " + code + ")");
}
var data = JSON.parse(res.getContentText());
var rows = (data && data.results) || [];
// フロントで使う項目だけに絞って返す (応答を小さくする)
var results = rows.map(function (r) {
return {
trackId: r.trackId,
trackName: r.trackName,
artistName: r.artistName,
collectionName: r.collectionName,
releaseDate: r.releaseDate,
artworkUrl100: r.artworkUrl100,
trackViewUrl: r.trackViewUrl
};
});
return { resultCount: results.length, results: results };
}

// ---------- リクエスト ----------
function sendRequestInternal(s, a) {
var lock = LockService.getScriptLock();
var locked = false;
try {
locked = lock.tryLock(10000);
var c = CacheService.getScriptCache();
var r = JSON.parse(c.get("song_requests") || "[]");
// メッセージ(artist が " MESSAGE")は重複チェックしない
if (a !== " MESSAGE") {
for (var i = 0; i < r.length; i++) {
if (r[i].name === s && r[i].artist === a) return { status: "duplicate" };
}
}
r.push({ id: "req_" + Date.now(), name: s, artist: a});
c.put("song_requests", JSON.stringify(r), 21600);
// 曲リクエストのみ人気カウントを+1する。重複で弾いた分は数えない
if (a !== " MESSAGE") incrementPopularity(s, a);
return { status: "success" };
} finally {
if (locked) lock.releaseLock();
}
}

function getRequestsInternal() {
return JSON.parse(CacheService.getScriptCache().get("song_requests") || "[]");
}

// リスナー全員に「今リクエスト中」の曲を見せるための公開用一覧。
// メッセージやリクエストIDは含めない (曲名+アーティストのみ)
function getRequestedSongsInternal() {
var r = getRequestsInternal();
var out = [];
for (var i = 0; i < r.length; i++) {
if (r[i].artist !== " MESSAGE") out.push({ name: r[i].name, artist: r[i].artist });
}
return out;
}

function deleteRequestInternal(id) {
const c = CacheService.getScriptCache();
let r = JSON.parse(c.get("song_requests") || "[]").filter(function (x) { return x.id!== id;});
c.put("song_requests", JSON.stringify(r), 21600);
}

// ---------- 人気カウント (ScriptProperties・分割保存) ----------
// CacheServiceは6時間で消えるため、リクエスト回数はScriptPropertiesに永続保存する。
// 1つのプロパティ値は9KBまでのため、JSONを約8000文字ずつに分割して保存する。
// 形式: [{name, artist, count}, ...]
function getPopularityCounts() {
var props = PropertiesService.getScriptProperties();
var countText = props.getProperty(POP_COUNT_KEY + "_count");
if (countText === null) return [];
var count = parseInt(countText, 10);
if (!count || count <= 0) return [];
var out = "";
for (var i = 0; i < count; i++) {
var chunk = props.getProperty(POP_COUNT_KEY + "_" + i);
if (chunk === null) return [];
out += chunk;
}
try {
var arr = JSON.parse(out);
return Array.isArray(arr) ? arr : [];
} catch (e) {
return [];
}
}

function putPopularityCounts(arr) {
var props = PropertiesService.getScriptProperties();
var json = JSON.stringify(arr);
var oldCount = parseInt(props.getProperty(POP_COUNT_KEY + "_count") || "0", 10) || 0;
var count = Math.ceil(json.length / POP_CHUNK_SIZE);
for (var i = 0; i < count; i++) {
props.setProperty(POP_COUNT_KEY + "_" + i, json.slice(i * POP_CHUNK_SIZE, (i + 1) * POP_CHUNK_SIZE));
}
// 余った古いチャンクを消す
for (var j = count; j < oldCount; j++) props.deleteProperty(POP_COUNT_KEY + "_" + j);
props.setProperty(POP_COUNT_KEY + "_count", String(count));
}

function incrementPopularity(name, artist) {
var arr = getPopularityCounts();
var found = null;
for (var i = 0; i < arr.length; i++) {
if (arr[i].name === name && arr[i].artist === artist) { found = arr[i]; break; }
}
if (found) found.count += 1;
else arr.push({ name: name, artist: artist, count: 1 });
putPopularityCounts(arr);
}

function getPopularityTop(limit) {
var arr = getPopularityCounts();
arr.sort(function (a, b) {
return b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
});
return arr.slice(0, limit || 10).map(function (x) {
return { name: x.name, artist: x.artist, count: x.count };
});
}

// ---------- 曲取得 (分割キャッシュ版) ----------
function getSongsFromNotion(refresh) {
refresh =!!refresh;
const cache = CacheService.getScriptCache();
const cacheKey = "song_list_cache";

if (refresh) clearChunkedCache(cache, cacheKey);

const cachedData = getChunkedCache(cache, cacheKey);
if (cachedData!== null) {
return JSON.parse(cachedData);
}

let allData = [];
let hasMore = true;
let nextCursor = undefined;

while (hasMore) {
const response = UrlFetchApp.fetch(
"https://api.notion.com/v1/databases/" + DATABASE_ID + "/query",
{
method: "post",
headers: {
"Authorization": "Bearer " + NOTION_TOKEN,
"Notion-Version": "2022-06-28",
"Content-Type": "application/json"
},
payload: JSON.stringify({ page_size: 100, start_cursor: nextCursor})
}
);

const res = JSON.parse(response.getContentText());

if (res.results) {
allData = allData.concat(res.results.map(function (p) {
return {
id: p.id,
name: (p.properties["曲名"] && p.properties["曲名"].title && p.properties["曲名"].title[0] && p.properties["曲名"].title[0].plain_text) || "No Title",
artist: (p.properties["アーティスト"] && p.properties["アーティスト"].rich_text && p.properties["アーティスト"].rich_text[0] && p.properties["アーティスト"].rich_text[0].plain_text) || "不明",
lastSung: (p.properties["最後に歌った日"] && p.properties["最後に歌った日"].date && p.properties["最後に歌った日"].date.start) || "1900-01-01",
ufret: (p.properties["U-FRET"] && p.properties["U-FRET"].url) || "",
chordwiki: (p.properties["Chordwiki"] && p.properties["Chordwiki"].url) || "",
linne: (p.properties["リンネのコードブック"] && p.properties["リンネのコードブック"].url) || "",
type: (p.properties["タイプ"] && p.properties["タイプ"].multi_select? p.properties["タイプ"].multi_select.map(function (s) { return s.name;}).join(","): "")
};
}));
}

hasMore = res.has_more;
nextCursor = res.next_cursor;
}

// 分割して保存する (ここが今回の修正の中心)
putChunkedCache(cache, cacheKey, JSON.stringify(allData));
return allData;
}

// ---------- コード譜リンク自動付与 ----------
// 曲追加時に U-FRET / ChordWiki / リンネのコードブック の曲ページを探し、
// Notionの「U-FRET」「Chordwiki」「リンネのコードブック」に保存する。
// 曲ページが見つからなければ検索ページ（リンネはアーティスト曲一覧）への
// リンクを保存するので、追加した曲には必ず3つともリンクが付く。
// 取得に失敗しても曲追加自体は止めない（検索リンクだけ保存する）。
//
// 実在ページで確認した形式:
// ・U-FRET検索: https://www.ufret.jp/search.php?key=曲名+アーティスト
//   結果のリンクは /song.php?data=数値、リンク文字は「曲名 / アーティスト」
// ・ChordWiki曲ページ: https://ja.chordwiki.org/wiki/曲名
//   存在しない曲名だとタイトル検索結果ページになり
//   「…をタイトルに含む曲は見つかりませんでした」と表示される
// ・ChordWiki検索: https://ja.chordwiki.org/wiki.cgi?c=find&t=曲名
// ・リンネ アーティスト曲一覧:
//   https://www.chord-rinne.jp/artist_song_list.php?art_id=アーティスト名
//   結果のリンクは scode.php?id=数値、リンク文字は「曲名 アーティスト」

// アーティスト欄がジャンル名などで、特定のアーティストを指さない場合
var CHORD_GENERIC_ARTISTS = ["", "不明", "ボカロ", "洋楽", "ジブリ", "童謡", "アニメ", "その他"];

function isGenericArtist_(artist) {
return CHORD_GENERIC_ARTISTS.indexOf(String(artist || "").trim()) !== -1;
}

// 曲名・アーティストの照合用正規化:
// NFKC・小文字化・feat.以降の除去・空白と記号の除去。
// 「初心者ver」のような版の違いは残す（通常版を優先するため）。
function normalizeChordKey_(str) {
if (!str) return "";
var t = String(str).normalize("NFKC").toLowerCase();
t = t.replace(/\s*(feat\.?|ft\.?|featuring)\b.*$/i, "");
t = t.replace(/[\s　・･.,、。!！?？:：;；'"’‘“”\-‐‑‒–—―_~〜/／\\|｜&＆+＋*＊#＃@＠()（）【】\[\]]/g, "");
return t;
}

function decodeHtmlEntities_(str) {
return String(str || "")
.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ");
}

// HTMLからリンクを {href, lines:[リンク文字の行...]} の形で取り出す
function extractAnchors_(html) {
var out = [];
var re = /<a\s[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
var m;
while ((m = re.exec(html)) !== null) {
var text = decodeHtmlEntities_(m[2].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "));
var lines = text.split("\n").map(function (s) { return s.replace(/\s+/g, " ").trim(); })
.filter(function (s) { return !!s; });
out.push({ href: decodeHtmlEntities_(m[1]), lines: lines, text: lines.join(" ") });
}
return out;
}

// 候補リンクから曲名・アーティストが一致するものを選ぶ。
// リンク文字の1行目=曲名、残り=アーティストを想定（U-FRET／リンネ共通）。
// 曲名が完全一致し、アーティストが特定できる場合はアーティストも一致した
// ものだけを返す。怪しい場合は null（検索リンクに留める）。
function pickChordLink_(anchors, hrefPattern, name, artist) {
var nameKey = normalizeChordKey_(name);
var artistKey = isGenericArtist_(artist) ? "" : normalizeChordKey_(artist);
var titleOnly = null;
for (var i = 0; i < anchors.length; i++) {
var a = anchors[i];
if (!hrefPattern.test(a.href)) continue;
if (!a.lines.length) continue;
if (normalizeChordKey_(a.lines[0]) !== nameKey) continue;
var candArtist = a.lines.slice(1).join(" ");
if (!artistKey) {
// アーティストがジャンル名等の場合: 曲名完全一致の最初の候補
if (!titleOnly) titleOnly = a;
continue;
}
if (normalizeChordKey_(candArtist) === artistKey) return a;
}
return titleOnly;
}

function ufretSearchUrl_(name, artist) {
// 「ボカロ」等のジャンル名でも検索語に入れると、関係ないカバーより
// 原曲が上位に来やすい（例: 千本桜+ボカロ → 黒うさPが先頭）。
var a = String(artist || "").trim();
var q = a && a !== "不明" ? name + " " + a : name;
return "https://www.ufret.jp/search.php?key=" + encodeURIComponent(q).replace(/%20/g, "+");
}

function chordwikiSearchUrl_(name) {
return "https://ja.chordwiki.org/wiki.cgi?c=find&t=" + encodeURIComponent(name);
}

function rinneFallbackUrl_(artist) {
var a = String(artist || "").trim();
if (a === "ボカロ") return "https://www.chord-rinne.jp/category_list.php?category=" + encodeURIComponent("ボカロ");
if (isGenericArtist_(a)) return "https://www.chord-rinne.jp/";
return "https://www.chord-rinne.jp/artist_song_list.php?art_id=" + encodeURIComponent(a);
}

// ChordWikiの wiki/曲名 が実在する曲ページかどうか。
// 存在しない場合は検索結果ページ（見つかりませんでした）になる。
// 同名の別アーティストの曲を付けないよう、アーティスト名の出現も確認する。
function isChordWikiSongPage_(html, name, artist) {
if (!html) return false;
if (html.indexOf("見つかりませんでした") !== -1) return false;
if (html.indexOf("Just a moment") !== -1) return false; // bot判定ページ
var text = decodeHtmlEntities_(html.replace(/<[^>]+>/g, " "));
if (normalizeChordKey_(text).indexOf(normalizeChordKey_(name)) === -1) return false;
if (!isGenericArtist_(artist) &&
normalizeChordKey_(text).indexOf(normalizeChordKey_(artist)) === -1) return false;
return true;
}

// 3サービス分のリンクを解決する。戻り値:
// { ufret:{url,found}, chordwiki:{url,found}, linne:{url,found} }
// found=true は曲ページ、false は検索ページ等へのリンク。
// 取得は fetchAll で並行に行い、失敗しても検索リンクで必ず3つ返す。
function resolveChordLinks_(name, artist) {
var result = {
ufret: { url: ufretSearchUrl_(name, artist), found: false },
chordwiki: { url: chordwikiSearchUrl_(name), found: false },
linne: { url: rinneFallbackUrl_(artist), found: false }
};
var requests = [];
var kinds = [];
requests.push({ url: result.ufret.url, muteHttpExceptions: true, followRedirects: true });
kinds.push("ufret");
requests.push({ url: "https://ja.chordwiki.org/wiki/" + encodeURIComponent(name), muteHttpExceptions: true, followRedirects: true });
kinds.push("chordwiki");
if (!isGenericArtist_(artist)) {
requests.push({ url: result.linne.url, muteHttpExceptions: true, followRedirects: true });
kinds.push("linne");
}

var responses;
try {
responses = UrlFetchApp.fetchAll(requests);
} catch (e) {
return result; // 取得自体に失敗したら検索リンクだけ保存する
}

for (var i = 0; i < responses.length; i++) {
try {
var res = responses[i];
if (!res || res.getResponseCode() !== 200) continue;
var html = res.getContentText();
if (kinds[i] === "ufret") {
var hit = pickChordLink_(extractAnchors_(html), /song\.php\?data=\d+/, name, artist);
if (hit) {
result.ufret = { url: "https://www.ufret.jp" + (hit.href.charAt(0) === "/" ? hit.href : "/" + hit.href), found: true };
}
} else if (kinds[i] === "chordwiki") {
if (isChordWikiSongPage_(html, name, artist)) {
result.chordwiki = { url: "https://ja.chordwiki.org/wiki/" + encodeURIComponent(name), found: true };
}
} else if (kinds[i] === "linne") {
var rhit = pickChordLink_(extractAnchors_(html), /scode\.php\?id=\d+/, name, artist);
if (rhit) {
var path = rhit.href.replace(/^\.?\//, "");
result.linne = { url: "https://www.chord-rinne.jp/" + path, found: true };
}
}
} catch (e2) {
// 1サービスの失敗で他を止めない
}
}
return result;
}

// ---------- 曲追加 ----------
function addSongToNotion(n, a, s, typeParam) {
const properties = {
"曲名": { title: [{ text: { content: n}}]},
"アーティスト": { rich_text: [{ text: { content: a || "不明"}}]},
"完成度": { status: { name: s}}
};

if (typeParam && typeParam.trim()!== "") {
const types = typeParam.split(",").map(function (t) { return t.trim();}).filter(function (t) { return!!t;});
if (types.length > 0) {
properties["タイプ"] = {
multi_select: types.map(function (t) { return { name: t};})
};
}
}

// コード譜リンクを自動で付ける。失敗しても曲追加は成功させる。
let chordLinks = null;
try {
chordLinks = resolveChordLinks_(n, a || "不明");
properties["U-FRET"] = { url: chordLinks.ufret.url };
properties["Chordwiki"] = { url: chordLinks.chordwiki.url };
properties["リンネのコードブック"] = { url: chordLinks.linne.url };
} catch (e) {
chordLinks = null;
}

UrlFetchApp.fetch("https://api.notion.com/v1/pages", {
method: "post",
headers: {
"Authorization": "Bearer " + NOTION_TOKEN,
"Notion-Version": "2022-06-28",
"Content-Type": "application/json"
},
payload: JSON.stringify({
parent: { database_id: DATABASE_ID},
properties: properties
})
});

clearSongCache();
return { status: "success", chordLinks: chordLinks };
}

// ---------- 最終歌唱日更新 ----------
function updateLastSungDate(id) {
UrlFetchApp.fetch("https://api.notion.com/v1/pages/" + id, {
method: "patch",
headers: {
"Authorization": "Bearer " + NOTION_TOKEN,
"Notion-Version": "2022-06-28",
"Content-Type": "application/json"
},
payload: JSON.stringify({
properties: {
"最後に歌った日": {
date: { start: new Date().toLocaleDateString("sv-SE")}
}
}
})
});

clearSongCache();
}

// ---------- ツイキャスWebhook ----------
// 公式ドキュメント (https://apiv2-doc.twitcasting.tv/) の Incoming WebHook:
// application/json で POST され、body は {event, signature, movie, broadcaster}。
// event は livestart / liveend 等。signature は「正規のリクエストであることを
// 証明するキー」とだけ書かれていて検証方法がドキュメントにないため、
// 代わりに WebHook URL のクエリ (?token=...) の秘密トークンで照合する。
// トークンが未設定（プレースホルダのまま）なら全リクエストを無視する。
function doPost(e) {
  var out = function (obj) {
    return ContentService.createTextOutput(JSON.stringify(obj))
      .setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var token = TWITCASTING_WEBHOOK_TOKEN;
    if (!token || token.indexOf("ここに") === 0) return out({ status: "ignored", reason: "token not set" });
    if (!e || !e.parameter || e.parameter.token !== token) return out({ status: "ignored", reason: "bad token" });

    var body = JSON.parse((e.postData && e.postData.contents) || "{}");
    var event = body.event;

    // 自分のアカウントのイベントだけ受ける（screen_id / id どちらでも可）
    var expected = TWITCASTING_USER_ID;
    if (expected && expected.indexOf("ここに") !== 0 && body.broadcaster) {
      var bid = String(body.broadcaster.id || "");
      var bscreen = String(body.broadcaster.screen_id || "");
      if (expected !== bid && expected !== bscreen) return out({ status: "ignored", reason: "other user" });
    }

    if (event === "livestart") {
      // 既に開始済み（サイトのSTART等）なら同じセッションに合流し、
      // 開始時刻とログを上書きしない。新規開始なら前回ログを持ち越さない。
      var created = body.movie && body.movie.created ? Number(body.movie.created) * 1000 : 0;
      startStreamSession_(created > 0 ? created : 0, "webhook");
      return out({ status: "success", event: event });
    }
    if (event === "liveend") {
      // ログは消さない（サイト側で保存・書き込みに使う）
      stopStreamSession_("webhook");
      return out({ status: "success", event: event });
    }
    return out({ status: "ignored", reason: "unknown event" });
  } catch (err) {
    return out({ status: "error", message: err.toString() });
  }
}

// ツイキャスへWebhookを登録する（GASエディタで1回だけ手動実行する）。
// 前提: ツイキャスのアプリケーション登録で WebHook URL に
//   <このGASのexec URL>?token=<TWITCASTING_WEBHOOK_TOKEN>
// を登録済みであること。登録APIは POST /webhooks（Basic認証、user_idとevents）。
function registerTwitcastingWebhook() {
  var auth = "Basic " + Utilities.base64Encode(TWITCASTING_CLIENT_ID + ":" + TWITCASTING_CLIENT_SECRET);
  var headers = { "X-Api-Version": "2.0", "Authorization": auth };

  // screen_id の場合は数値のユーザIDに解決する (GET /users/:user_id)
  var userId = TWITCASTING_USER_ID;
  if (!/^\d+$/.test(userId)) {
    var userRes = UrlFetchApp.fetch(
      "https://apiv2.twitcasting.tv/users/" + encodeURIComponent(userId),
      { method: "get", headers: headers, muteHttpExceptions: true }
    );
    Logger.log("Get User Info: " + userRes.getResponseCode() + " " + userRes.getContentText());
    var userJson = JSON.parse(userRes.getContentText());
    if (!userJson.user || !userJson.user.id) throw new Error("ユーザIDを取得できませんでした。TWITCASTING_USER_IDを確認してください");
    userId = String(userJson.user.id);
  }

  var res = UrlFetchApp.fetch("https://apiv2.twitcasting.tv/webhooks", {
    method: "post",
    headers: headers,
    contentType: "application/json",
    payload: JSON.stringify({ user_id: userId, events: ["livestart", "liveend"] }),
    muteHttpExceptions: true
  });
  Logger.log("Register WebHook: " + res.getResponseCode() + " " + res.getContentText());
  return res.getContentText();
}
