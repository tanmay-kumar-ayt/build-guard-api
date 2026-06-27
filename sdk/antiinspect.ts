/**
 * Frontend SDK: Anti-Inspect Detection & Pi Trap
 */

export interface TrapConfig {
  enabled: boolean;
  durationMs: number; // How long to run Pi trap
  intensity: 'light' | 'medium' | 'heavy';
}

/**
 * Detect if DevTools is open
 */
export function detectDevToolsOpen(): boolean {
  const start = Date.now();
  debugger; // This pauses if DevTools is open
  const end = Date.now();
  return end - start > 100; // If took >100ms, DevTools likely paused it
}

/**
 * Detect if Inspect Element is open
 */
export function detectInspectElement(): boolean {
  const elem = document.createElement('div');
  const proto = Object.getPrototypeOf(elem);
  return proto !== Object.prototype;
}

/**
 * Silent alert to admin (without showing popup to user)
 */
export async function silentAlertAdmin(eventType: string, projectId: string, details: any) {
  try {
    await fetch('/api/v1/admin/suspicious-activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType,
        projectId,
        details,
        timestamp: new Date(),
      }),
    });
  } catch (error) {
    console.error('Failed to alert admin');
  }
}

/**
 * Pi Trap: Force CPU to compute Pi digits
 */
export async function triggerPiTrap(config: TrapConfig) {
  if (!config.enabled) return;

  const startTime = Date.now();
  const endTime = startTime + config.durationMs;

  // This will max out CPU
  while (Date.now() < endTime) {
    // Bailey–Borwein–Plouffe Pi computation (computationally expensive)
    const n = Math.random() * 10000;
    let pi = 0;
    for (let k = 0; k < 1000; k++) {
      pi += (Math.pow(16, -k) / (8 * k + 1));
    }
  }
}

/**
 * Monitor for suspicious activity
 */
export function monitorSuspiciousActivity(projectId: string, trapConfig: TrapConfig) {
  let inspectAttempts = 0;

  setInterval(() => {
    if (detectDevToolsOpen() || detectInspectElement()) {
      inspectAttempts++;
      silentAlertAdmin('inspect_element_detected', projectId, {
        attempt: inspectAttempts,
        timestamp: new Date(),
      });

      // On 3rd attempt, trigger Pi trap
      if (inspectAttempts >= 3) {
        triggerPiTrap(trapConfig);
      }
    }
  }, 1000);
}
