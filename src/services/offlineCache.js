/**
 * Offline cache using IndexedDB — stores GET responses and write queue.
 * Stores: 'cache' for GET responses, 'writeQueue' for offline POST/PUT.
 */

const DB_NAME = 'ptmb-offline'
const DB_VERSION = 1

let dbPromise = null

function openDB() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('cache')) {
        db.createObjectStore('cache', { keyPath: 'key' })
      }
      if (!db.objectStoreNames.contains('writeQueue')) {
        db.createObjectStore('writeQueue', { keyPath: 'id', autoIncrement: true })
      }
    }

    request.onsuccess = (e) => resolve(e.target.result)
    request.onerror = (e) => reject(e.target.error)
  })
  return dbPromise
}

export const offlineCache = {
  async getCached(key) {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('cache', 'readonly')
        const store = tx.objectStore('cache')
        const req = store.get(key)
        req.onsuccess = () => resolve(req.result?.value ?? null)
        req.onerror = () => reject(req.error)
      })
    } catch {
      return null
    }
  },

  async setCached(key, value) {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('cache', 'readwrite')
        const store = tx.objectStore('cache')
        const req = store.put({ key, value, timestamp: Date.now() })
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    } catch {}
  },

  async queueWrite(operation) {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('writeQueue', 'readwrite')
        const store = tx.objectStore('writeQueue')
        const req = store.add({ ...operation, timestamp: Date.now() })
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      })
    } catch {}
  },

  async getWriteQueue() {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('writeQueue', 'readonly')
        const store = tx.objectStore('writeQueue')
        const req = store.getAll()
        req.onsuccess = () => resolve(req.result || [])
        req.onerror = () => reject(req.error)
      })
    } catch {
      return []
    }
  },

  async removeWrite(id) {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('writeQueue', 'readwrite')
        const store = tx.objectStore('writeQueue')
        const req = store.delete(id)
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    } catch {}
  },

  async clearWriteQueue() {
    try {
      const db = await openDB()
      return new Promise((resolve, reject) => {
        const tx = db.transaction('writeQueue', 'readwrite')
        const store = tx.objectStore('writeQueue')
        const req = store.clear()
        req.onsuccess = () => resolve()
        req.onerror = () => reject(req.error)
      })
    } catch {}
  },
}
