import { useEffect, useState } from 'react';

const PREFIX = 'tfc_entrega1_';

export function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(PREFIX + key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStorage(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function removeStorage(key) {
  localStorage.removeItem(PREFIX + key);
}

export function clearTfcStorage() {
  for (const storage of [localStorage, sessionStorage]) {
    Object.keys(storage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => storage.removeItem(key));
  }
}

export function useSavedState(key, fallback) {
  const [value, setValue] = useState(() => readStorage(key, fallback));
  // Persistir fuera del actualizador evita efectos secundarios bajo StrictMode.
  useEffect(() => {
    saveStorage(key, value);
  }, [key, value]);
  return [value, setValue];
}
