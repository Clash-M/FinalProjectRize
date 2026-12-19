type RateLimitWindow = {
  count: number;
  resetAt: number;
};

const windows = new Map<string, RateLimitWindow>();
let requestsSinceCleanup = 0;
const maxTrackedKeys = 10_000;

export function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();

  if (++requestsSinceCleanup >= 128) {
    requestsSinceCleanup = 0;
    for (const [trackedKey, window] of windows) {
      if (window.resetAt <= now) {
        windows.delete(trackedKey);
      }
    }
  }

  let window = windows.get(key);
  if (!window || window.resetAt <= now) {
    if (windows.size >= maxTrackedKeys) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    window = { count: 0, resetAt: now + windowMs };
    windows.set(key, window);
  }

  if (window.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((window.resetAt - now) / 1000)),
    };
  }

  window.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
