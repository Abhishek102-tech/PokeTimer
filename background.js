const USAGE_ALARM = 'poke-timer-usage';
const REMINDER_ALARM = 'poke-timer-reminder';
const USAGE_KEY = 'usageByDay';
const TRACKING_KEY = 'activeTracking';
const MAX_ACCRUAL_MS = 2 * 60 * 1000;
const RETENTION_DAYS = 30;

let workQueue = Promise.resolve();

function enqueue(work) {
  const result = workQueue.then(work);
  workQueue = result.catch((error) => {
    console.error('Poke timer background task failed.', error);
  });
  return result;
}

function localDateKey(milliseconds) {
  const date = new Date(milliseconds);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function accrueUsage(now) {
  const stored = await chrome.storage.local.get([USAGE_KEY, TRACKING_KEY]);
  const tracking = stored[TRACKING_KEY];
  if (!tracking || typeof tracking.host !== 'string' || !Number.isFinite(tracking.lastUpdatedAt)) {
    return;
  }

  let cursor = Math.max(tracking.lastUpdatedAt, now - MAX_ACCRUAL_MS);
  const usage = stored[USAGE_KEY] || {};
  const firstRetainedDay = localDateKey(now - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  Object.keys(usage).forEach((day) => {
    if (day < firstRetainedDay) {
      delete usage[day];
    }
  });
  while (cursor < now) {
    const date = new Date(cursor);
    const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const segmentEnd = Math.min(now, nextDay);
    const day = localDateKey(cursor);
    usage[day] = usage[day] || {};
    usage[day][tracking.host] = (usage[day][tracking.host] || 0) + segmentEnd - cursor;
    cursor = segmentEnd;
  }

  await chrome.storage.local.set({
    [USAGE_KEY]: usage,
    [TRACKING_KEY]: { host: tracking.host, lastUpdatedAt: now },
  });
}

async function getActiveHost() {
  const hasPermission = await chrome.permissions.contains({ permissions: ['tabs'] });
  if (!hasPermission) {
    return '';
  }

  const window = await chrome.windows.getLastFocused();
  if (!window || !window.focused) {
    return '';
  }

  const [tab] = await chrome.tabs.query({ active: true, windowId: window.id });
  if (!tab || !tab.url) {
    return '';
  }

  try {
    const url = new URL(tab.url);
    return /^https?:$/.test(url.protocol) ? url.hostname : '';
  } catch {
    return '';
  }
}

async function refreshTracking(now = Date.now()) {
  const host = await getActiveHost();
  await accrueUsage(now);

  const stored = await chrome.storage.local.get(TRACKING_KEY);
  const tracking = stored[TRACKING_KEY];
  if (host && tracking && tracking.host === host) {
    return;
  }

  await chrome.storage.local.set({
    [TRACKING_KEY]: host ? { host, lastUpdatedAt: now } : null,
  });
}

async function initialize() {
  await chrome.alarms.create(USAGE_ALARM, { periodInMinutes: 1 });
  await refreshTracking();
}

chrome.runtime.onStartup.addListener(() => {
  enqueue(initialize);
});

chrome.runtime.onInstalled.addListener(() => {
  enqueue(initialize);
});

chrome.tabs.onActivated.addListener(() => {
  enqueue(refreshTracking);
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (tab.active && (changeInfo.url || changeInfo.status === 'complete')) {
    enqueue(refreshTracking);
  }
});

chrome.windows.onFocusChanged.addListener(() => {
  enqueue(refreshTracking);
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === USAGE_ALARM) {
    enqueue(refreshTracking);
  } else if (alarm.name === REMINDER_ALARM) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('resources/gengar.jpg'),
      title: 'Poke timer reminder',
      message: 'Your website time reminder is up.',
      priority: 0,
    }).catch((error) => {
      console.error('Unable to show reminder notification.', error);
    });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'get-site-usage' && typeof message.host === 'string') {
    enqueue(async () => {
      await refreshTracking();
      const stored = await chrome.storage.local.get(USAGE_KEY);
      const usage = stored[USAGE_KEY] || {};
      sendResponse({
        usageMs: usage[localDateKey(Date.now())]?.[message.host] || 0,
      });
    }).catch((error) => {
      console.error('Unable to retrieve website usage.', error);
      sendResponse({ error: 'Unable to retrieve website usage.' });
    });
    return true;
  }

  if (message.type === 'set-reminder' && Number.isInteger(message.delayInMinutes)
    && message.delayInMinutes >= 1 && message.delayInMinutes <= 1440) {
    chrome.alarms.create(REMINDER_ALARM, { delayInMinutes: message.delayInMinutes })
      .then(() => sendResponse({ ok: true }))
      .catch((error) => {
        console.error('Unable to create reminder alarm.', error);
        sendResponse({ error: 'Unable to create reminder.' });
      });
    return true;
  }

  return false;
});

enqueue(initialize);
