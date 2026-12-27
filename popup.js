function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

function readTimeStamps() {
  const stored = JSON.parse(localStorage.getItem('timeStamps') || '[]');
  if (!Array.isArray(stored)) {
    throw new Error('Saved timestamps are not in a valid format.');
  }

  const timeStamps = stored.map((item) => {
    if (typeof item === 'string') {
      const text = item.replace(/\s*<span\b[\s\S]*$/i, '').trim();
      const separator = text.indexOf(' - ');
      return {
        time: separator === -1 ? '' : text.slice(0, separator),
        title: separator === -1 ? text : text.slice(separator + 3),
      };
    }

    if (item && typeof item.time === 'string' && typeof item.title === 'string') {
      return item;
    }

    throw new Error('A saved timestamp is not in a valid format.');
  });

  if (stored.some((item) => typeof item === 'string')) {
    localStorage.setItem('timeStamps', JSON.stringify(timeStamps));
  }
  return timeStamps;
}

const timeStampsHolder = document.querySelector('.timestamps');
const actionStatus = document.querySelector('#action-status');
const removeAllButton = document.querySelector('#remove-all');

function announce(message) {
  if (actionStatus) {
    actionStatus.textContent = message;
  }
}

function renderTimeStamps() {
  if (!timeStampsHolder) {
    return;
  }

  const timeStamps = readTimeStamps();
  timeStampsHolder.replaceChildren();
  if (removeAllButton) {
    removeAllButton.disabled = timeStamps.length === 0;
  }

  if (timeStamps.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'No saved moments yet. Add a timestamp when you want to remember what you were working on.';
    timeStampsHolder.append(emptyState);
    return;
  }

  timeStamps.forEach((stamp, index) => {
    const row = document.createElement('div');
    row.className = 'timestamp';

    const time = document.createElement('time');
    time.className = 'stamp-time';
    time.textContent = stamp.time || 'Saved';

    const title = document.createElement('span');
    title.className = 'stamp-title';
    title.textContent = stamp.title;

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'remove';
    removeButton.dataset.index = String(index);
    removeButton.setAttribute('aria-label', `Remove timestamp: ${stamp.title}`);
    removeButton.textContent = '×';

    row.append(time, title, removeButton);
    timeStampsHolder.append(row);
  });
}

if (timeStampsHolder) {
  try {
    renderTimeStamps();
  } catch (error) {
    timeStampsHolder.textContent = 'Unable to load saved timestamps.';
    console.error(error);
  }

  timeStampsHolder.addEventListener('click', (event) => {
    const removeButton = event.target.closest('.remove');
    if (!removeButton) {
      return;
    }

    try {
      const timeStamps = readTimeStamps();
      const index = Number(removeButton.dataset.index);
      if (Number.isInteger(index) && index >= 0 && index < timeStamps.length) {
        timeStamps.splice(index, 1);
        localStorage.setItem('timeStamps', JSON.stringify(timeStamps));
        renderTimeStamps();
        announce('Timestamp removed.');
      }
    } catch (error) {
      console.error('Unable to remove timestamp.', error);
      announce('Unable to remove the timestamp.');
    }
  });
}

const timestampButton = document.querySelector('#timestamp-addr');
const timestampDialog = document.querySelector('#timestamp-dialog');
const timestampForm = document.querySelector('#timestamp-form');
const timestampTitleInput = document.querySelector('#timestamp-title');
if (timestampButton && timestampDialog && timestampForm && timestampTitleInput) {
  timestampButton.addEventListener('click', () => {
    timestampTitleInput.value = '';
    timestampTitleInput.setCustomValidity('');
    timestampDialog.showModal();
  });

  timestampTitleInput.addEventListener('input', () => {
    timestampTitleInput.setCustomValidity('');
  });

  timestampForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = timestampTitleInput.value.trim();
    if (!title) {
      timestampTitleInput.setCustomValidity('Enter a short description for this moment.');
      timestampTitleInput.reportValidity();
      return;
    }

    try {
      const timeStamps = readTimeStamps();
      timeStamps.push({
        time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
        title,
      });
      localStorage.setItem('timeStamps', JSON.stringify(timeStamps));
      renderTimeStamps();
      timestampDialog.close();
      announce('Timestamp saved.');
    } catch (error) {
      console.error('Unable to save timestamp.', error);
      announce('Unable to save the timestamp. Please try again.');
    }
  });
}

if (removeAllButton) {
  removeAllButton.addEventListener('click', () => {
    if (window.confirm('Are you sure you want to remove all timestamps?')) {
      try {
        localStorage.removeItem('timeStamps');
        renderTimeStamps();
        announce('All timestamps removed.');
      } catch (error) {
        console.error('Unable to remove all timestamps.', error);
        announce('Unable to remove timestamps.');
      }
    }
  });
}

document.querySelectorAll('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => {
    button.closest('dialog').close();
  });
});

const backButton = document.querySelector('.back-button');
if (backButton) {
  backButton.addEventListener('click', () => {
    window.location.href = 'popup.html';
  });
}

const viewTimestampsButton = document.querySelector('#view-timestamps');
if (viewTimestampsButton) {
  viewTimestampsButton.addEventListener('click', () => {
    window.location.href = 'timeStamps.html';
  });
}

const timeElement = document.querySelector('.time');
const siteElement = document.querySelector('.site');
const allowTrackingButton = document.querySelector('#allow-tracking');

async function updateTrackedTime() {
  if (!timeElement || !siteElement) {
    return;
  }

  try {
    const hasPermission = await chrome.permissions.contains({ permissions: ['tabs'] });
    if (!hasPermission) {
      timeElement.textContent = '00:00:00';
      siteElement.textContent = 'Allow access to track active websites.';
      if (allowTrackingButton) {
        allowTrackingButton.hidden = false;
      }
      clearInterval(window.usageRefreshInterval);
      return;
    }

    if (allowTrackingButton) {
      allowTrackingButton.hidden = true;
    }
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const host = activeTab && activeTab.url ? new URL(activeTab.url).hostname : '';
    if (!host || !/^https?:$/.test(new URL(activeTab.url).protocol)) {
      timeElement.textContent = '00:00:00';
      siteElement.textContent = 'Open a website to start tracking';
      clearInterval(window.usageRefreshInterval);
      return;
    }

    const result = await chrome.runtime.sendMessage({ type: 'get-site-usage', host });
    if (!result || result.error) {
      throw new Error(result && result.error ? result.error : 'No response from the tracker.');
    }

    siteElement.textContent = host;
    let usage = result.usageMs;
    timeElement.textContent = formatDuration(usage);
    clearInterval(window.usageRefreshInterval);
    window.usageRefreshInterval = setInterval(() => {
      usage += 1000;
      timeElement.textContent = formatDuration(usage);
    }, 1000);
  } catch (error) {
    timeElement.textContent = '00:00:00';
    siteElement.textContent = 'Unable to load website time';
    clearInterval(window.usageRefreshInterval);
    console.error('Unable to load website usage.', error);
  }
}

if (allowTrackingButton) {
  allowTrackingButton.addEventListener('click', async () => {
    allowTrackingButton.disabled = true;
    allowTrackingButton.textContent = 'Requesting access...';

    try {
      const granted = await chrome.permissions.request({ permissions: ['tabs'] });
      if (!granted) {
        siteElement.textContent = 'Tracking access was not granted.';
        return;
      }

      await updateTrackedTime();
    } catch (error) {
      console.error('Unable to request website tracking access.', error);
      siteElement.textContent = 'Unable to request tracking access.';
    } finally {
      allowTrackingButton.disabled = false;
      allowTrackingButton.textContent = 'Enable website tracking';
    }
  });
}

if (timeElement && siteElement) {
  updateTrackedTime();
  setInterval(updateTrackedTime, 60000);
}

const reminderButton = document.querySelector('#reminder-addr');
const reminderDialog = document.querySelector('#reminder-dialog');
const reminderForm = document.querySelector('#reminder-form');
const reminderMinutesInput = document.querySelector('#reminder-minutes');
const reminderError = document.querySelector('#reminder-error');
if (reminderButton && reminderDialog && reminderForm && reminderMinutesInput && reminderError) {
  reminderButton.addEventListener('click', () => {
    reminderError.textContent = '';
    reminderDialog.showModal();
  });

  reminderForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const minutes = Number(reminderMinutesInput.value);
    const submitButton = reminderForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
      const result = await chrome.runtime.sendMessage({
        type: 'set-reminder',
        delayInMinutes: minutes,
      });
      if (!result || !result.ok) {
        throw new Error(result && result.error ? result.error : 'No response from the reminder service.');
      }
      reminderDialog.close();
      announce(`Reminder set for ${minutes} minutes.`);
    } catch (error) {
      console.error('Unable to set reminder.', error);
      reminderError.textContent = 'Unable to set the reminder. Please try again.';
    } finally {
      submitButton.disabled = false;
    }
  });
}
