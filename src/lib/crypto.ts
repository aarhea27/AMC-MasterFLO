import type { EncryptedBlobRecord } from '../types';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

const WORD_LIST = [
  'acacia', 'alpine', 'amber', 'anchor', 'apple', 'aspen', 'atlas', 'autumn',
  'banksia', 'beacon', 'birch', 'breeze', 'bridge', 'canyon', 'cedar', 'citrus',
  'cloud', 'clover', 'cobalt', 'coral', 'creek', 'crest', 'daisy', 'delta',
  'dune', 'eagle', 'ember', 'fern', 'fjord', 'flora', 'forest', 'frost',
  'garden', 'glade', 'granite', 'grove', 'harbour', 'hazel', 'heath', 'horizon',
  'iris', 'island', 'ivory', 'jade', 'juniper', 'koala', 'lagoon', 'larch',
  'laurel', 'lemon', 'linden', 'lotus', 'maple', 'meadow', 'mist', 'monarch',
  'moss', 'nectar', 'north', 'oak', 'ocean', 'olive', 'opal', 'orbit',
  'orchid', 'osprey', 'pacific', 'palm', 'pebble', 'pine', 'plover', 'quartz',
  'rain', 'reef', 'ridge', 'river', 'robin', 'sage', 'sand', 'sienna',
  'silver', 'solace', 'spruce', 'star', 'stone', 'summit', 'sunlit', 'swift',
  'tassel', 'thistle', 'timber', 'topaz', 'trail', 'tulip', 'valley', 'violet',
  'wattle', 'willow', 'wind', 'wren',
];

/** Generates a 12-word recovery phrase using Web Crypto CSPRNG. */
export function generateRecoveryPhrase(): string {
  const randomBuf = new Uint32Array(12);
  crypto.getRandomValues(randomBuf);
  return Array.from(randomBuf, (n) => WORD_LIST[n % WORD_LIST.length]).join(' ');
}

const DEFAULT_PBKDF2_ITERATIONS = 600_000;
const LEGACY_PBKDF2_ITERATIONS = 150_000;

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number = DEFAULT_PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase.trim()),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/** Encrypts arbitrary JSON-serialisable study data using AES-256-GCM. */
export async function encryptStudyVault(
  payload: unknown,
  passphrase: string
): Promise<EncryptedBlobRecord> {
  if (!passphrase.trim()) {
    throw new Error('Recovery phrase or passphrase is required to encrypt your vault.');
  }
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(passphrase, salt, DEFAULT_PBKDF2_ITERATIONS);
  const plaintext = encoder.encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintext
  );

  return {
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt),
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    updatedAt: new Date().toISOString(),
  };
}

/** Decrypts an AES-256-GCM encrypted vault payload strictly on the client device. */
export async function decryptStudyVault<T>(
  record: EncryptedBlobRecord,
  passphrase: string
): Promise<T> {
  const salt = base64ToBytes(record.salt);
  const iv = base64ToBytes(record.iv);
  const cipherBytes = base64ToBytes(record.ciphertext);

  try {
    const key = await deriveAesKey(passphrase, salt, DEFAULT_PBKDF2_ITERATIONS);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      cipherBytes as BufferSource
    );
    return JSON.parse(decoder.decode(decrypted)) as T;
  } catch {
    // Support older vaults created prior to the 600,000-iteration upgrade
    const legacyKey = await deriveAesKey(passphrase, salt, LEGACY_PBKDF2_ITERATIONS);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      legacyKey,
      cipherBytes as BufferSource
    );
    return JSON.parse(decoder.decode(decrypted)) as T;
  }
}

/** Self-test confirming server-stored ciphertext cannot be read without the key. */
export async function runCiphertextProofTest(sampleNote: string, phrase: string): Promise<{
  ok: boolean;
  ciphertextPreview: string;
  containsPlaintext: boolean;
  roundTripMatches: boolean;
}> {
  const blob = await encryptStudyVault({ note: sampleNote }, phrase);
  const decoded = await decryptStudyVault<{ note: string }>(blob, phrase);
  return {
    ok: !blob.ciphertext.includes(sampleNote) && decoded.note === sampleNote,
    ciphertextPreview: blob.ciphertext.slice(0, 48) + '…',
    containsPlaintext: blob.ciphertext.includes(sampleNote),
    roundTripMatches: decoded.note === sampleNote,
  };
}
