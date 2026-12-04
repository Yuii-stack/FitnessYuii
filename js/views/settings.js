import { db, requestPersist } from '../db.js';

// หน้าตั้งค่าเต็มรูปแบบ (ย้ายวัน/สำรอง/นำเข้า) จะมาในส่วนที่ 6
// ตอนนี้มีแผง "ตรวจระบบ" ไว้ทดสอบส่วนที่ 1: ติดตั้ง ออฟไลน์ ฐานข้อมูล
export async function render(el) {
  el.innerHTML = `
    <div class="card">
      <h2>ตรวจระบบ (ส่วนที่ 1)</h2>
      <ul class="clean" id="checks"></ul>
      <button class="btn" id="install" hidden>ติดตั้งแอปลงหน้าจอหลัก</button>
      <button class="btn secondary" id="dbtest">ทดสอบเขียน/อ่านข้อมูล</button>
      <p class="muted" id="dbout"></p>
    </div>
    <div class="card">
      <h2>วิธีทดสอบออฟไลน์</h2>
      <p class="muted">1) เปิดแอปตอนมีเน็ตให้ขึ้น "ติดตั้งแล้ว" 2) เปิดโหมดเครื่องบิน 3) ปิดแอปแล้วเปิดใหม่ — ต้องเปิดได้ครบทั้ง 4 แท็บ และข้อมูลที่ทดสอบยังอยู่</p>
    </div>
    <div class="card safety">
      <h2>ความปลอดภัย</h2>
      <p class="muted">ถ้าเจ็บหน้าอก เวียนหัว หรือหายใจผิดปกติ ให้หยุดทันทีและพบแพทย์</p>
    </div>`;

  const checks = el.querySelector('#checks');
  const row = (label, ok, text) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${label}</span><b class="${ok === true ? 'ok' : ok === false ? 'bad' : 'warn'}">${text}</b>`;
    checks.append(li);
  };

  // Service worker
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
  if (!('serviceWorker' in navigator)) row('ออฟไลน์', false, 'เบราว์เซอร์ไม่รองรับ');
  else if (!window.isSecureContext) row('ออฟไลน์', false, 'ต้องเปิดผ่าน HTTPS');
  else if (navigator.serviceWorker.controller) row('ออฟไลน์', true, 'พร้อมใช้');
  else row('ออฟไลน์', null, reg ? 'กำลังเตรียม รีเฟรชอีกครั้ง' : 'ยังไม่ลงทะเบียน');

  // โหมดแอป
  const standalone = matchMedia('(display-mode: standalone)').matches;
  row('ติดตั้งแล้ว', standalone ? true : null, standalone ? 'ใช่ (เปิดจากไอคอน)' : 'ยังเปิดในเบราว์เซอร์');

  // พื้นที่เก็บข้อมูล
  const persisted = await requestPersist();
  row('เก็บข้อมูลถาวร', persisted === null ? null : persisted, persisted === null ? 'ไม่ทราบ' : persisted ? 'ได้รับอนุญาต' : 'ยังไม่ได้ (สำรองข้อมูลสม่ำเสมอ)');

  // ปุ่มติดตั้ง
  const btn = el.querySelector('#install');
  const syncInstall = () => { btn.hidden = !window.installPrompt; };
  window.addEventListener('installready', syncInstall);
  syncInstall();
  btn.onclick = async () => {
    const p = window.installPrompt; if (!p) return;
    p.prompt(); await p.userChoice; window.installPrompt = null; syncInstall();
  };

  // ทดสอบ DB: นับจำนวนครั้งที่เปิดแอป เก็บใน settings
  const out = el.querySelector('#dbout');
  const showCount = async () => {
    const r = await db.get('settings', 'selftest');
    out.textContent = r ? `เขียนไว้แล้ว ${r.count} ครั้ง (ล่าสุด ${new Date(r.at).toLocaleString('th-TH')})` : 'ยังไม่เคยทดสอบ';
  };
  el.querySelector('#dbtest').onclick = async () => {
    const r = await db.get('settings', 'selftest');
    await db.put('settings', { key: 'selftest', count: (r?.count || 0) + 1, at: Date.now() });
    await showCount();
  };
  showCount();
}
