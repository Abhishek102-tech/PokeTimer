function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const timeElement = document.querySelector('.time');
  if (timeElement) {
    timeElement.textContent = `${hours}:${minutes}:${seconds}`;
  }
}

const timeElement = document.querySelector('.time');
if (timeElement) {
  updateClock();
  setInterval(updateClock, 1000);
}

const timeStampsHolder = document.querySelector('.timestamps');
if (timeStampsHolder) {
  const timeStamps = JSON.parse(localStorage.getItem('timeStamps') || '[]');
  timeStampsHolder.innerHTML = timeStamps
    .map((stamp) => `<div class="timestamp">${stamp}</div>`)
    .join('');
}

const timestampButton = document.querySelector('.timestamp-addr');
if (timestampButton) {
  timestampButton.addEventListener('click', () => {
    const timeStampTitle = window.prompt('Enter a title for the timestamp:','timeStamp');
    if (timeStampTitle) {
      const now = new Date();
      const stamp = `${now.toLocaleTimeString('en-GB', { hour12: false })} - ${timeStampTitle}  <span class="material-symbols-outlined remove">remove</span>`;
      const timeStamps = JSON.parse(localStorage.getItem('timeStamps') || '[]');
      timeStamps.push(stamp);
      localStorage.setItem('timeStamps', JSON.stringify(timeStamps));
      if (timeStampsHolder) {
        timeStampsHolder.innerHTML = timeStamps
          .map((stamp) => `<div class="timestamp">${stamp}</div>`)
          .join('');
      }
  }
  });
}

const backButton = document.querySelector('.backbtn');
if (backButton) {
  backButton.addEventListener('click', () => {
    window.location.href = 'popup.html';
  });
}

const removeAllButton = document.querySelector('.removeAll');
if (removeAllButton) {
  removeAllButton.addEventListener('click', () => {
    if (confirm('Are you sure you want to remove all timestamps?')) {
      localStorage.removeItem('timeStamps');
      if (timeStampsHolder) {
        timeStampsHolder.innerHTML = '';
      }
    }
  });
}

const removeButtons = document.querySelectorAll('.remove');
removeButtons.forEach((button) => {
  button.addEventListener('click', (event) => {
    const timestampElement = event.target.closest('.timestamp');
    if (timestampElement) {
      const timeStamps = JSON.parse(localStorage.getItem('timeStamps') || '[]');
      const index = Array.from(timeStampsHolder.children).indexOf(timestampElement);
      if (index > -1) {
        timeStamps.splice(index, 1);  
      localStorage.setItem('timeStamps', JSON.stringify(timeStamps));
      timestampElement.remove();
      }
    }
  });
});
