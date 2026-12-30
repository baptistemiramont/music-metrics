interface KeyValueStorage {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
}

export const LocalStorage: KeyValueStorage = {
  get(key: string) {
    return localStorage.getItem(key) ?? undefined;
  },
  set(key: string, value: string) {
    localStorage.setItem(key, value);
  },
  delete(key: string) {
    localStorage.removeItem(key);
  },
};

// Kept as long as the tab, a reload included
export const SessionStorage: KeyValueStorage = {
  get(key: string) {
    return sessionStorage.getItem(key) ?? undefined;
  },
  set(key: string, value: string) {
    sessionStorage.setItem(key, value);
  },
  delete(key: string) {
    sessionStorage.removeItem(key);
  },
};

// Also named in landing/landing.js.
export const REMEMBER_ME_KEY = "remember-me";
