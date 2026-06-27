/**
 * Frontend SDK: 500D Lattice Noise (Chaffing Trap)
 * Generates a 500×500 matrix filled with chaff + real data
 */

export interface LatticeConfig {
  dimension: number; // 100, 250, or 500 based on tier
  chaffDensity: number; // 0.99 = 99% chaff, 1% real
}

/**
 * Generate random chaff symbols
 */
function generateChaffSymbol(): string {
  const chaff = ['✗', '⚡', '▰', 'Ø', '◆', '█', '▓', '▒', '┃', '─'];
  return chaff[Math.floor(Math.random() * chaff.length)];
}

/**
 * Generate a 500D lattice matrix
 */
export function generateLattice(dimension: number, realData: number[]): number[][] {
  const matrix: number[][] = [];
  const totalCells = dimension * dimension;
  const realIndex = Math.floor(Math.random() * totalCells);
  let cellIndex = 0;

  for (let i = 0; i < dimension; i++) {
    const row: number[] = [];
    for (let j = 0; j < dimension; j++) {
      if (cellIndex === realIndex) {
        // Place real data
        row.push(realData[i % realData.length] || 0);
      } else {
        // Chaff (random numbers)
        row.push(Math.floor(Math.random() * 65536));
      }
      cellIndex++;
    }
    matrix.push(row);
  }

  return matrix;
}

/**
 * Encode lattice to transfer format (base64)
 */
export function encodeLattice(matrix: number[][]): string {
  const flatData = matrix.flat();
  const buffer = new Uint16Array(flatData);
  const base64 = btoa(String.fromCharCode.apply(null, Array.from(buffer as any)));
  return base64;
}

/**
 * Decode lattice from transfer format
 */
export function decodeLattice(encoded: string, dimension: number): number[][] {
  const binaryString = atob(encoded);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const uint16Array = new Uint16Array(bytes.buffer);
  const matrix: number[][] = [];

  let index = 0;
  for (let i = 0; i < dimension; i++) {
    const row: number[] = [];
    for (let j = 0; j < dimension; j++) {
      row.push(uint16Array[index]);
      index++;
    }
    matrix.push(row);
  }

  return matrix;
}

/**
 * Generate multiple lattices (real + fake copies)
 */
export function generateMultipleLattices(
  dimension: number,
  realData: number[],
  fakeCount: number
): { real: number[][]; fake: number[][] } {
  const real = generateLattice(dimension, realData);
  const fake: number[][] = [];

  for (let i = 0; i < fakeCount; i++) {
    fake.push(generateLattice(dimension, []));
  }

  return { real, fake };
}
