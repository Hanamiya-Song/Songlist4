// 配信ログの端末間同期で使う純粋関数。
// GAS側を正本とし、セッションID（配信開始時刻）と revision で新旧を判定する。
// 自分が記録した直後でまだサーバーへ届いていない行（pending）は、
// サーバーのログに重ねて表示し、古いサーバーログで消えないようにする。

export const emptyLogMeta = () => ({
  sessionId: '',
  startTime: 0,
  updatedAt: 0,
  revision: 0,
  state: 'idle',
  endedAt: 0,
  endedBy: '',
});

export const normalizeLogMeta = (meta) => {
  if (!meta || typeof meta !== 'object') return emptyLogMeta();
  return {
    sessionId: String(meta.sessionId || ''),
    startTime: Number(meta.startTime) || 0,
    updatedAt: Number(meta.updatedAt) || 0,
    revision: Number(meta.revision) || 0,
    state: String(meta.state || 'idle'),
    endedAt: Number(meta.endedAt) || 0,
    endedBy: String(meta.endedBy || ''),
  };
};

const sessionTime = (meta) => {
  const start = Number(meta?.startTime) || 0;
  if (start > 0) return start;
  const idNum = Number(meta?.sessionId);
  return Number.isFinite(idNum) && idNum > 0 ? idNum : 0;
};

// server: { text, meta, eventIds } / local: { text, meta } / pending: [{eventId,line,sessionId}]
export const mergeServerLog = ({ localText = '', localMeta, pending = [], server }) => {
  const local = normalizeLogMeta(localMeta);
  if (!server || !server.meta) {
    return { text: localText, meta: local, pending, adopted: false };
  }
  const serverMeta = normalizeLogMeta(server.meta);
  const serverText = typeof server.text === 'string' ? server.text : '';
  const acked = new Set(Array.isArray(server.eventIds) ? server.eventIds : []);

  const localTime = sessionTime(local);
  const serverTime = sessionTime(serverMeta);
  const sameSession = !!serverMeta.sessionId && serverMeta.sessionId === local.sessionId;

  // 古いセッションの応答（遅れて届いたポーリング等）では上書きしない
  if (!sameSession && serverTime > 0 && localTime > 0 && serverTime < localTime) {
    return { text: localText, meta: local, pending, adopted: false };
  }
  // 同じセッションで revision が古い応答でも上書きしない
  if (sameSession && serverMeta.revision < local.revision) {
    return { text: localText, meta: local, pending, adopted: false };
  }
  // サーバーにまだ何もない（旧形式で空）のとき、ローカルの前回ログは消さない
  if (!serverMeta.sessionId && !serverText && localText) {
    return { text: localText, meta: local, pending, adopted: false };
  }

  // 新しいセッションなら pending は前セッションのものなので表示には混ぜない。
  // 同じセッションなら、未到達の自分の行をサーバーログの末尾に重ねる。
  const keptPending = sameSession
    ? pending.filter((p) => p && p.sessionId === serverMeta.sessionId && !acked.has(p.eventId))
    : [];
  let text = serverText;
  keptPending.forEach((p) => {
    if (p.line && !text.endsWith(p.line)) text += p.line;
  });

  return { text, meta: serverMeta, pending: keptPending, adopted: true };
};

export const countLogLines = (text) =>
  String(text || '').split('\n').filter((line) => line.trim()).length;
