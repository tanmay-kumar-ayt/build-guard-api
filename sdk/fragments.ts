/**
 * Frontend SDK: Message Fragmentation
 * Splits messages into 2-word fragments
 */

export interface Fragment {
  index: number;
  text: string;
  encoded: number[];
  isReal: boolean;
  fakeId?: string;
}

/**
 * Split message into 2-word fragments
 */
export function fragmentMessage(message: string): string[] {
  const words = message.split(' ');
  const fragments: string[] = [];

  for (let i = 0; i < words.length; i += 2) {
    const fragment = words.slice(i, i + 2).join(' ');
    fragments.push(fragment);
  }

  return fragments;
}

/**
 * Create multiple fake copies of a fragment
 * Attacker sees multiple copies but doesn't know which is real
 */
export function createFragmentCopies(fragment: string, copyCount: number): Fragment[] {
  const copies: Fragment[] = [];

  // Real copy
  copies.push({
    index: 0,
    text: fragment,
    encoded: [], // Will be filled during encoding
    isReal: true,
  });

  // Fake copies
  for (let i = 1; i < copyCount; i++) {
    copies.push({
      index: i,
      text: fragment, // Same text but will be encoded differently or with noise
      encoded: [], // Will be filled during encoding
      isReal: false,
      fakeId: `fake_${Math.random().toString(36).substring(7)}`,
    });
  }

  return copies;
}

/**
 * Get all fragments with copies
 */
export function getFragmentsWithCopies(message: string, copyCount: number): Fragment[][] {
  const fragments = fragmentMessage(message);
  return fragments.map((frag, idx) => {
    const copies = createFragmentCopies(frag, copyCount);
    // Add fragment index to each copy
    return copies.map((copy) => ({ ...copy, fragmentIndex: idx }));
  });
}

/**
 * Randomize fragment order for transfer
 */
export function randomizeFragmentOrder(fragments: Fragment[]): Fragment[] {
  const shuffled = [...fragments];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
