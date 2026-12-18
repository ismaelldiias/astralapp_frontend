let refreshFn: null | (() => void) = null;

export function registerAstroRefresh(fn: () => void) {
  refreshFn = fn;
}

export function triggerAstroRefresh() {
  refreshFn?.();
}