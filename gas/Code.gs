// ============================================================
// HanamiYa Songlist - GAS (Notion連携版・分割キャッシュ修正版)
// 0曲になる原因の修正: CacheServiceは1つの値が約100KBまで。
// 曲一覧のJSONをそのまま1キーに保存すると
// 「Exception: Argument too large: value」になり、getSongsが失敗する。
// この版ではJSONを約20,000文字ずつに分割して複数キーに保存する。
//
//
// 1. 今使っているGASエディタのコードをこの内容で全置き換えする
// 2. 下の3行だけ、今のGASに書いてある値をコピーして入れる
// (このファイルにはトークン等を書いていないので、そのままでは動きません)
// 3. デプロイ > 新しいデプロイ > ウェブアプリ として再デプロイする
// (既存のデプロイを更新する場合は「デプロイを管理」から新バージョンで更新)
// 4. サイトを開き直して曲が出るか確認する
// ============================================================

const NOTION_TOKEN = "ここに今のNOTION_TOKENを入れる";
const DATABASE_ID = "ここに今のDATABASE_IDを入れる";
const ADMIN_PASS = "ここに今の管理パスワードを入れる";

// ---------- 分割キャッシュ ----------
// 1キーあたりの上限に引っかからないよう、JSON文字列を分割して保存する
const CACHE_CHUNK_SIZE = 20000; // 文字数。日本語でも上限に届きにくい小さめの値

function putChunkedCache(cache, baseKey, jsonString) {
clearChunkedCache(cache, baseKey);
// 念のため旧形式の1キーキャッシュも消す
cache.remove(baseKey);
const count = Math.ceil(jsonString.length / CACHE_CHUNK_SIZE);
for (let i = 0; i < count; i++) {
const chunk = jsonString.slice(i * CACHE_CHUNK_SIZE, (i + 1) * CACHE_CHUNK_SIZE);
cache.put(baseKey + "_" + i, chunk, 21600);
}
cache.put(baseKey + "_count", String(count), 21600);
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

function doGet(e) {
const action = e.parameter.action;
const callback = e.parameter.callback;
const props = PropertiesService.getScriptProperties();
const inputPass = e.parameter.password || e.parameter.pass;
const refresh = e.parameter.refresh === "true";

const adminActions = [
"verifyAuth", "addSong", "deleteRequest", "startFromExternal",
"updateDate", "getRequests", "saveLog"
];

if (adminActions.indexOf(action)!== -1) {
if (inputPass!== ADMIN_PASS) {
return createResponse({ success: false, error: "認証エラー"}, callback);
}
}

if (action === "startFromExternal") {
const now = new Date().getTime().toString();
props.setProperty("EXTERNAL_START_TIME", now);
return createResponse({ status: "success", startTime: now}, callback);
}

if (action === "checkExternalStart") {
return createResponse({ startTime: props.getProperty("EXTERNAL_START_TIME")}, callback);
}

if (action === "clearExternalStart") {
props.deleteProperty("EXTERNAL_START_TIME");
return createResponse({ status: "cleared"}, callback);
}

let result;

try {
if (action === "verifyAuth") result = { success: true};
else if (action === "getSongs") result = getSongsFromNotion(refresh);
else if (action === "getRequests") result = getRequestsInternal();
else if (action === "sendRequest") {
sendRequestInternal(e.parameter.name, e.parameter.artist);
result = { status: "success"};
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
addSongToNotion(e.parameter.name, e.parameter.artist, e.parameter.status, e.parameter.type);
result = { status: "success"};
}
else if (action === "saveLog") {
props.setProperty("STREAM_LOG", e.parameter.log || "");
result = { status: "success"};
}
else if (action === "getLog") {
result = { log: props.getProperty("STREAM_LOG") || ""};
}
else result = { status: "error", message: "Invalid action"};
} catch (err) {
result = { status: "error", message: err.toString()};
}

return createResponse(result, e.parameter.callback);
}

// ---------- リクエスト ----------
function sendRequestInternal(s, a) {
const c = CacheService.getScriptCache();
let r = JSON.parse(c.get("song_requests") || "[]");
r.push({ id: "req_" + Date.now(), name: s, artist: a});
c.put("song_requests", JSON.stringify(r), 21600);
}

function getRequestsInternal() {
return JSON.parse(CacheService.getScriptCache().get("song_requests") || "[]");
}

function deleteRequestInternal(id) {
const c = CacheService.getScriptCache();
let r = JSON.parse(c.get("song_requests") || "[]").filter(function (x) { return x.id!== id;});
c.put("song_requests", JSON.stringify(r), 21600);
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
