/**
 * Минимальный обёртчик над IndexedDB.
 *
 * Хранилище импортированных файлов (mp3/mp4): blob-URL не переживают
 * перезагрузку страницы, поэтому блобы кладём в IndexedDB, а object-URL
 * формируем по требованию и освобождаем после использования.
 */

const DB_NAME = 'metatube';
const DB_VERSION = 1;
const FILES_STORE = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error('IndexedDB не поддерживается этим браузером'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILES_STORE)) {
        db.createObjectStore(FILES_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Запускает операцию в транзакции и возвращает её результат через request.result. */
function withStore(mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(FILES_STORE, mode);
        const store = transaction.objectStore(FILES_STORE);
        const request = fn(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

/** Сохранить blob в IndexedDB под ключом id. */
export function putFile(id, blob) {
  return withStore('readwrite', (store) => store.put(blob, id));
}

/** Получить blob по id (undefined, если нет). */
export function getFile(id) {
  return withStore('readonly', (store) => store.get(id));
}

/** Удалить blob по id. */
export function deleteFile(id) {
  return withStore('readwrite', (store) => store.delete(id));
}
