const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const DEFAULT_RENDER_HEALTH_URLS = [
  'https://smartfit-eureka-server.onrender.com/actuator/health',
  'https://smartfit-user-service.onrender.com/actuator/health',
  'https://smartfit-activity-service.onrender.com/actuator/health',
  'https://smartfit-ai-service.onrender.com/actuator/health',
  'https://smartfit-api-gateway.onrender.com/actuator/health',
];

let lastWakeAttemptAt = 0;

function getWakeupUrls() {
  const configured = import.meta.env.VITE_WAKEUP_URLS;
  if (configured) {
    return configured
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
  }
  if (API_BASE_URL.includes('onrender.com')) {
    return DEFAULT_RENDER_HEALTH_URLS;
  }
  return [];
}

/**
 * Fires silent background requests to wake sleeping cloud services on initial load.
 * No-op when running locally against localhost.
 */
export function wakeBackendServices(force = false) {
  const urls = getWakeupUrls();
  if (urls.length === 0) return;

  const now = Date.now();
  if (!force && now - lastWakeAttemptAt < 120_000) {
    return;
  }
  lastWakeAttemptAt = now;

  for (const url of urls) {
    fetch(url, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
  }
}

export function isServiceWakingError(error) {
  const status = error?.response?.status;
  if (status === 502 || status === 503 || status === 504) {
    return true;
  }
  // Network error / gateway timeout before response arrives
  return !error?.response && Boolean(error?.request);
}

/**
 * Retries a request automatically when cloud services are waking up from idle sleep.
 */
export async function runWithWakeupRetry(fn, { onWaking, maxAttempts = 7, delayMs = 8000 } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isServiceWakingError(err) || attempt === maxAttempts) {
        throw err;
      }
      wakeBackendServices(true);
      if (onWaking) {
        onWaking(attempt, maxAttempts);
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
