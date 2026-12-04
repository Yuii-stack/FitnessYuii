// IndexedDB ห่อแบบเรียบง่าย — ข้อมูลทั้งหมดอยู่ในเครื่อง
const DB_NAME = 'fitnessyuii';
const DB_VERSION = 1;

// ชื่อ store -> ตัวเลือก key
const STORES = {
  profile:       { keyPath: 'id' },                         // 1 แถว id='me'
  measurements:  { keyPath: 'date' },                       // น้ำหนัก/รอบเอวต่อวัน
  sessions:      { keyPath: 'id', autoIncrement: true, indexes: ['date'] },
  setLogs:       { keyPath: 'id', autoIncrement: true, indexes: ['sessionId', 'exerciseId'] },
  exerciseState: { keyPath: 'exerciseId' },
  daily:         { keyPath: 'date' },
  settings:      { keyPath: 'key' },
};

let dbPromise;
function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const [name, o] of Object.entries(STORES)) {
          if (db.objectStoreNames.contains(name)) continue;
          const s = db.createObjectStore(name, { keyPath: o.keyPath, autoIncrement: !!o.autoIncrement });
          (o.indexes || []).forEach(i => s.createIndex(i, i));
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const out = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(out && 'result' in out ? out.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const db = {
  get:    (store, key)   => run(store, 'readonly',  s => s.get(key)),
  getAll: (store)        => run(store, 'readonly',  s => s.getAll()),
  put:    (store, value) => run(store, 'readwrite', s => s.put(value)),
  delete: (store, key)   => run(store, 'readwrite', s => s.delete(key)),
  byIndex: (store, index, value) =>
    run(store, 'readonly', s => s.index(index).getAll(value)),

  // ---- สำรอง / นำเข้า (ใช้เต็มในส่วนที่ 6) ----
  async exportAll() {
    const data = {};
    for (const name of Object.keys(STORES)) data[name] = await this.getAll(name);
    return { app: 'fitnessyuii', version: DB_VERSION, exportedAt: new Date().toISOString(), data };
  },

  async importAll(backup) {
    if (!backup || backup.app !== 'fitnessyuii' || !backup.data) throw new Error('ไฟล์สำรองไม่ถูกต้อง');
    const database = await open();
    const names = Object.keys(STORES);
    return new Promise((resolve, reject) => {
      const tx = database.transaction(names, 'readwrite');
      for (const name of names) {
        const s = tx.objectStore(name);
        s.clear();
        (backup.data[name] || []).forEach(row => s.put(row));
      }
      tx.oncomplete = resolve;
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  },
};

// ขอให้เบราว์เซอร์เก็บข้อมูลถาวร (ไม่ล้างเองเมื่อพื้นที่เต็ม)
export async function requestPersist() {
  if (!navigator.storage?.persist) return null;
  try { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); }
  catch { return null; }
}
