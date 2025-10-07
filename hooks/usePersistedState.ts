import { useState, useEffect } from "react";

function getItem<T>(key: string, initialValue: T): T {
  if (typeof window === "undefined") return initialValue;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : initialValue;
  } catch (error) {
    console.error("Error reading from localStorage", error);
    return initialValue;
  }
}

function setItem<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error saving to localStorage", error);
  }
}

export function usePersistedState<T>(key: string, initialValue: T) {
  const [state, setState] = useState<T>(() => getItem(key, initialValue));

  useEffect(() => {
    setItem(key, state);
  }, [key, state]);

  return [state, setState] as const;
}
