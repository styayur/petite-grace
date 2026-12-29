// Shared by the extension options document and service worker only.
function toolbarPreference(next) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("petite-grace-options", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("options");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("options", next ? "readwrite" : "readonly");
      const store = tx.objectStore("options");
      if (next) store.put(next, "toolbar");
      const read = store.get("toolbar");
      tx.oncomplete = () => {
        db.close();
        resolve(read.result === "workspace" ? "workspace" : "palette");
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
