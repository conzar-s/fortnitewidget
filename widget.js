const image = document.getElementById('event-image');
const countdown = document.getElementById('countdown');
const glitch = document.getElementById('glitch');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let deadline;
let previousTotal;
let shuffleTimeout;

function setClockText(text) {
  countdown.textContent = text;
  glitch.textContent = text;
}

function renderCountdown() {
  if (deadline === undefined) return;

  const total = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (total === previousTotal) return;
  previousTotal = total;

  const days = Math.floor(total / 86400);
  const hours = Math.floor(total / 3600) % 24;
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  const parts = [hours, minutes, seconds].map((part) => String(part).padStart(2, '0'));
  const prefix = days ? days + 'D ' : '';
  const display = prefix + parts.join(':');
  clearTimeout(shuffleTimeout);
  setClockText(display);
  countdown.setAttribute('aria-label', days + ' days, ' + hours + ' hours, ' + minutes + ' minutes, ' + seconds + ' seconds remaining');

  if (total === 0 || reducedMotion.matches || new Set(parts).size === 1 || Math.random() >= 0.16) return;

  const offset = Math.random() < 0.5 ? 1 : 2;
  const shifted = [...parts.slice(offset), ...parts.slice(0, offset)];
  setClockText(prefix + shifted.join(':'));
  shuffleTimeout = setTimeout(() => setClockText(display), 120);
}

function displayEvent(data) {
  if (!data) return;
  deadline = data.deadline;
  if (image.src !== data.imageUrl) image.src = data.imageUrl;
  image.hidden = false;
  renderCountdown();
}

window.eventWidget.onUpdate(displayEvent);
window.eventWidget.getEvent().then(displayEvent);
setInterval(renderCountdown, 250);
