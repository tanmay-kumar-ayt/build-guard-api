/**
 * Frontend SDK: Key-Binding Chain
 * Each fragment depends on the previous one's key
 */

export interface KeyBindingMetadata {
  fragmentIndex: number;
  keyToUnlockPrevious: string; // Crypto key needed to unlock previous fragment
  keyForNextFragment: string; // Key that next fragment will use
  timestamp: number;
}

/**
 * Generate a random crypto key for a fragment
 */
export function generateFragmentKey(): string {
  const key = new Uint8Array(32);
  crypto.getRandomValues(key);
  return Array.from(key)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Create key-binding chain for fragments
 */
export function createKeyBindingChain(fragmentCount: number): KeyBindingMetadata[] {
  const chain: KeyBindingMetadata[] = [];
  const keys = Array.from({ length: fragmentCount + 1 }, () => generateFragmentKey());

  for (let i = 0; i < fragmentCount; i++) {
    chain.push({
      fragmentIndex: i,
      keyToUnlockPrevious: i === 0 ? keys[0] : keys[i],
      keyForNextFragment: keys[i + 1],
      timestamp: Date.now(),
    });
  }

  return chain;
}

/**
 * Verify a fragment is properly bound (has valid key from previous)
 */
export function verifyKeyBinding(fragment: KeyBindingMetadata, previousKey: string): boolean {
  return fragment.keyToUnlockPrevious === previousKey;
}
