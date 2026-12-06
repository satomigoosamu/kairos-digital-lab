/** Single-key JSON settings only. Reads never migrate or rewrite stored data. */
export function createVersionedStorage({ key, normalize, defaults }) {
  return Object.freeze({
    read(storage) {
      try {
        const raw = storage.getItem(key);
        if (raw === null) return { data: defaults(), status: 'missing' };
        const data = normalize(JSON.parse(raw));
        if (data === null) return { data: defaults(), status: 'invalid' };
        return { data, status: 'ready' };
      } catch {
        return { data: defaults(), status: 'unavailable' };
      }
    },
    write(storage, value) {
      try {
        const data = normalize(value);
        if (data === null) return false;
        // Serialize before touching storage; a single setItem is atomic on failure.
        const raw = JSON.stringify(data);
        if (raw === undefined) return false;
        storage.setItem(key, raw);
        return true;
      } catch { return false; }
    },
  });
}
