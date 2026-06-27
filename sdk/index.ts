/**
 * Build Guard SDK - Main Entry Point
 * Coordinates cipher, fragments, lattice, and anti-inspect
 */

import * as Cipher from './cipher';
import * as Fragments from './fragments';
import * as Lattice from './lattice';
import * as KeyBinding from './keybinding';
import * as AntiInspect from './antiinspect';

export interface BuildGuardConfig {
  projectId: string;
  apiKey: string;
  apiBaseUrl: string;
  tier: 'gold' | 'platinum' | 'diamond';
  message: string;
}

const TIER_CONFIG = {
  gold: {
    latticeDimension: 100,
    fragmentCopies: 2,
    trapEnabled: false,
  },
  platinum: {
    latticeDimension: 250,
    fragmentCopies: 5,
    trapEnabled: false,
  },
  diamond: {
    latticeDimension: 500,
    fragmentCopies: 10,
    trapEnabled: true,
    trapDuration: 600000, // 10 minutes
  },
};

/**
 * Main SDK class
 */
export class BuildGuard {
  private config: BuildGuardConfig;
  private cipher: Cipher.DeviceCipher | null = null;

  constructor(config: BuildGuardConfig) {
    this.config = config;
  }

  /**
   * Initialize SDK and protect message
   */
  async initialize() {
    // Initialize device cipher
    this.cipher = await Cipher.initializeCipher();

    // Start monitoring for suspicious activity
    const tierConfig = TIER_CONFIG[this.config.tier];
    if (tierConfig.trapEnabled) {
      AntiInspect.monitorSuspiciousActivity(this.config.projectId, {
        enabled: true,
        durationMs: (tierConfig as any).trapDuration,
        intensity: 'heavy',
      });
    }
  }

  /**
   * Protect and send message
   */
  async protectMessage(): Promise<any> {
    if (!this.cipher) {
      throw new Error('SDK not initialized. Call initialize() first.');
    }

    const tierConfig = TIER_CONFIG[this.config.tier];

    // Step 1: Fragment message
    const fragmentsWithCopies = Fragments.getFragmentsWithCopies(
      this.config.message,
      tierConfig.fragmentCopies
    );

    // Step 2: Encode with device cipher
    const encodedFragments = fragmentsWithCopies.map((copies) =>
      copies.map((frag) => ({
        ...frag,
        encoded: Cipher.encodeMessageWithCipher(frag.text, this.cipher!.cipher),
      }))
    );

    // Step 3: Create key-binding chain
    const fragmentCount = encodedFragments.length;
    const keyChain = KeyBinding.createKeyBindingChain(fragmentCount);

    // Step 4: Generate lattices for each fragment copy
    const lattices = encodedFragments.map((copies) =>
      copies.map((frag) =>
        Lattice.generateLattice(tierConfig.latticeDimension, frag.encoded)
      )
    );

    // Step 5: Randomize order for transfer
    const allCopies = encodedFragments.flat();
    const randomized = Fragments.randomizeFragmentOrder(allCopies);

    // Step 6: Request token from API
    const tokenResponse = await fetch(
      `${this.config.apiBaseUrl}/api/v1/builds/${this.config.projectId}/request-token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: this.config.apiKey }),
      }
    );

    if (!tokenResponse.ok) {
      throw new Error('Failed to request token');
    }

    const { token, expiresAt } = await tokenResponse.json();

    // Step 7: Consume token and get signed payload
    const consumeResponse = await fetch(
      `${this.config.apiBaseUrl}/api/v1/builds/${this.config.projectId}/consume-token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          metadata: {
            fragments: randomized,
            lattices: lattices.flat().map((l) => Lattice.encodeLattice(l)),
            keyChain,
            tier: this.config.tier,
          },
        }),
      }
    );

    if (!consumeResponse.ok) {
      throw new Error('Failed to consume token');
    }

    const result = await consumeResponse.json();
    return result;
  }
}

export default BuildGuard;
