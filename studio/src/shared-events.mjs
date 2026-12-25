// Shared multi-tab EventSource bus via BroadcastChannel + localStorage leader lease.
// Prevents 3+ open editor tabs from exhausting Chromium's 6-connection HTTP/1.1 pool.

const CHANNEL_NAME = 'alter.sse.v1';
const LEASE_KEY = 'alter.sse.leader.v1';
const LEASE_TTL_MS = 5500;
const HEARTBEAT_MS = 2200;

export function subscribeSharedEvents(url, handlers = {}, { namedEvents = [] } = {}) {
  const canShare = typeof window !== 'undefined'
    && typeof BroadcastChannel === 'function'
    && typeof localStorage !== 'undefined';

  if (!canShare) {
    return openDirect(url, handlers, namedEvents);
  }

  const tabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const ch = new BroadcastChannel(CHANNEL_NAME);
  let es = null;
  let isLeader = false;
  let closed = false;
  let lastLeaderBeat = Date.now();
  let hbTimer = null;
  let watchTimer = null;

  const dispatch = (eventName, rawData) => {
    const fn = eventName === 'message' ? handlers.onmessage : handlers[eventName];
    if (typeof fn === 'function') {
      try { fn({ type: eventName, data: rawData }); } catch {}
    }
    if (typeof handlers.onAny === 'function') {
      try { handlers.onAny(eventName, rawData); } catch {}
    }
  };

  const readLease = () => {
    try {
      const raw = localStorage.getItem(LEASE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };

  const writeLease = (ts = Date.now()) => {
    try {
      localStorage.setItem(LEASE_KEY, JSON.stringify({ id: tabId, ts }));
    } catch {}
  };

  const closeEs = () => {
    if (es) {
      try { es.close(); } catch {}
      es = null;
    }
    isLeader = false;
    window.__alterSharedSseRole = 'follower';
  };

  const startEs = () => {
    if (closed || es) return;
    isLeader = true;
    window.__alterSharedSseRole = 'leader';
    writeLease();
    try { ch.postMessage({ type: 'beat', from: tabId, ts: Date.now() }); } catch {}
    es = new EventSource(url);
    es.onmessage = (ev) => {
      dispatch('message', ev.data);
      try { ch.postMessage({ type: 'sse', eventName: 'message', data: ev.data, from: tabId }); } catch {}
    };
    for (const name of namedEvents) {
      es.addEventListener(name, (ev) => {
        dispatch(name, ev.data);
        try { ch.postMessage({ type: 'sse', eventName: name, data: ev.data, from: tabId }); } catch {}
      });
    }
    es.onerror = () => {
      if (typeof handlers.onerror === 'function') {
        try { handlers.onerror(); } catch {}
      }
    };
    if (hbTimer) clearInterval(hbTimer);
    hbTimer = setInterval(() => {
      if (!isLeader || closed) return;
      writeLease();
      try { ch.postMessage({ type: 'beat', from: tabId, ts: Date.now() }); } catch {}
    }, HEARTBEAT_MS);
  };

  const tryElect = (force = false) => {
    if (closed || isLeader) return;
    const lease = readLease();
    const now = Date.now();
    const stale = !lease || !lease.ts || (now - lease.ts) > LEASE_TTL_MS || (now - lastLeaderBeat) > LEASE_TTL_MS + 1000;
    if (force || stale) {
      if (!lease) {
        writeLease(now);
        startEs();
        return;
      }
      writeLease(now);
      setTimeout(() => {
        if (closed || isLeader) return;
        const confirm = readLease();
        if (confirm?.id === tabId) startEs();
      }, 25 + Math.floor(Math.random() * 55));
    }
  };

  ch.onmessage = (ev) => {
    const msg = ev?.data;
    if (!msg || msg.from === tabId) return;
    if (msg.type === 'sse') {
      lastLeaderBeat = Date.now();
      dispatch(msg.eventName, msg.data);
    } else if (msg.type === 'beat') {
      lastLeaderBeat = Date.now();
      if (isLeader && msg.from < tabId) {
        // Deterministic tie-breaker: lower tabId wins leader role.
        closeEs();
      }
    } else if (msg.type === 'hello') {
      if (isLeader) {
        try { ch.postMessage({ type: 'beat', from: tabId, ts: Date.now() }); } catch {}
      }
    } else if (msg.type === 'resign') {
      lastLeaderBeat = 0;
      tryElect(true);
    }
  };

  window.__alterSharedSseRole = 'follower';
  try { ch.postMessage({ type: 'hello', from: tabId }); } catch {}
  tryElect(false);

  watchTimer = setInterval(() => {
    if (!isLeader && !closed) tryElect(false);
  }, HEARTBEAT_MS);

  const resign = () => {
    if (isLeader) {
      try {
        const lease = readLease();
        if (lease?.id === tabId) localStorage.removeItem(LEASE_KEY);
      } catch {}
      try { ch.postMessage({ type: 'resign', from: tabId }); } catch {}
    }
    closeEs();
  };

  const onPageHide = () => resign();
  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('beforeunload', onPageHide);

  return () => {
    closed = true;
    if (hbTimer) clearInterval(hbTimer);
    if (watchTimer) clearInterval(watchTimer);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('beforeunload', onPageHide);
    resign();
    try { ch.close(); } catch {}
  };
}

function openDirect(url, handlers, namedEvents) {
  const es = new EventSource(url);
  es.onmessage = (ev) => handlers.onmessage?.({ type: 'message', data: ev.data });
  for (const name of namedEvents) {
    es.addEventListener(name, (ev) => handlers[name]?.({ type: name, data: ev.data }));
  }
  es.onerror = () => handlers.onerror?.();
  return () => {
    try { es.close(); } catch {}
  };
}
