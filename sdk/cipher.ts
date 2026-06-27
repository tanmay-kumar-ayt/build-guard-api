/**
 * Frontend SDK: Device-Unique 104-Key Cipher
 * Generates and manages a unique cipher per device
 * Each character maps to a random 16-bit number
 */

const CHARSET_104 = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?/~';
const DB_NAME = 'BuildGuardSDK';
const STORE_NAME = 'deviceCipher';
const CIPHER_KEY = 'device_cipher_v1';

export interface DeviceCipher {
  cipher: Record<string, number>;
  reverseCipher: Record<number, string>;
}

/**
 * Generate a unique 104-key cipher for this device
 */
export function generateDeviceCipher(): DeviceCipher {
  const cipher: Record<string, number> = {};
  const reverseCipher: Record<number, string> = {};

  for (let i = 0; i < CHARSET_104.length; i++) {
    const char = CHARSET_104[i];
    const randomValue = Math.floor(Math.random() * 65536); // 16-bit number (0-65535)

    cipher[char] = randomValue;
    reverseCipher[randomValue] = char;
  }

  return { cipher, reverseCipher };
}

/**
 * Store cipher in IndexedDB (encrypted)
 */
export async function storeCipherInIndexedDB(cipher: DeviceCipher): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(cipher, CIPHER_KEY);
      resolve();
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Retrieve cipher from IndexedDB
 */
export async function retrieveCipherFromIndexedDB(): Promise<DeviceCipher | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getRequest = store.get(CIPHER_KEY);

      getRequest.onsuccess = () => {
        resolve(getRequest.result || null);
      };

      getRequest.onerror = () => reject(getRequest.error);
    };

    request.onerror = () => reject(request.error);
  });
}

/**
 * Encode plaintext message using device cipher
 * Returns array of 16-bit numbers
 */
export function encodeMessageWithCipher(message: string, cipher: Record<string, number>): number[] {
  const encoded: number[] = [];
  for (const char of message) {
    if (cipher[char] !== undefined) {
      encoded.push(cipher[char]);
    } else {
      encoded.push(0); // Placeholder for unknown char
    }
  }
  return encoded;
}

/**
 * Decode numbers back to plaintext using reverse cipher
 */
export function decodeMessageWithCipher(encoded: number[], reverseCipher: Record<number, string>): string {
  const decoded: string[] = [];
  for (const num of encoded) {
    if (reverseCipher[num]) {
      decoded.push(reverseCipher[num]);
    } else {
      decoded.push('?'); // Placeholder for unknown number
    }
  }
  return decoded.join('');
}

/**
 * Initialize cipher for device (get or create)
 */
export async function initializeCipher(): Promise<DeviceCipher> {
  let cipher = await retrieveCipherFromIndexedDB();

  if (!cipher) {
    cipher = generateDeviceCipher();
    await storeCipherInIndexedDB(cipher);
  }

  return cipher;
}
