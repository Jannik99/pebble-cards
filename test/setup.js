// Node ab 22 bringt ein eigenes localStorage mit (ohne --localstorage-file: undefined), das das von happy-dom verdeckt.
for (const name of ["localStorage", "sessionStorage"]) {
  if (!globalThis[name]) Object.defineProperty(globalThis, name, { value: new window.Storage(), configurable: true, writable: true });
}
