import { requestPersist } from './db.js';
import { render as today } from './views/today.js';
import { render as progress } from './views/progress.js';
import { render as daily } from './views/daily.js';
import { render as settings } from './views/settings.js';

const ROUTES = {
  today:    { title: 'วันนี้',        render: today },
  progress: { title: 'ความก้าวหน้า', render: progress },
  daily:    { title: 'ประจำวัน',     render: daily },
  settings: { title: 'ตั้งค่า',       render: settings },
};

const view = document.getElementById('view');
const titleEl = document.getElementById('title');

async function route() {
  const name = location.hash.slice(1) in ROUTES ? location.hash.slice(1) : 'today';
  const r = ROUTES[name];
  titleEl.textContent = r.title;
  document.querySelectorAll('.tabs a').forEach(a => {
    const on = a.dataset.tab === name;
    a.classList.toggle('active', on);
    a.toggleAttribute('aria-current', on);
  });
  view.replaceChildren();
  try { await r.render(view); }
  catch (err) { view.innerHTML = `<div class="card bad">เกิดข้อผิดพลาด: ${err.message}</div>`; console.error(err); }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// สถานะออนไลน์/ออฟไลน์
const net = document.getElementById('netBadge');
function updateNet() {
  net.textContent = navigator.onLine ? 'ออนไลน์' : 'ออฟไลน์';
  net.classList.toggle('off', !navigator.onLine);
}
addEventListener('online', updateNet);
addEventListener('offline', updateNet);
updateNet();

// ปุ่ม "ติดตั้งแอป" (Chrome ยิง event นี้เมื่อติดตั้งได้)
window.installPrompt = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  window.installPrompt = e;
  window.dispatchEvent(new Event('installready'));
});
addEventListener('appinstalled', () => { window.installPrompt = null; window.dispatchEvent(new Event('installready')); });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW ลงทะเบียนไม่ได้', err));
}
requestPersist();
route();
