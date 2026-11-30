/**
 * MMI Zero-Knowledge Web Crypto Engine (Wave 7: REQ-OMNI-01, REQ-OMNI-09).
 *
 * 100% client-side cryptography using W3C Web Crypto API (`crypto.subtle`):
 *  - PBKDF2-HMAC-SHA256 (100,000 iterations) -> 256-bit AES-GCM key
 *  - AES-256-GCM wire format: [12-byte CSPRNG IV][Ciphertext][16-byte Tag]
 *    (binary-compatible with Dart `AesService`)
 *  - SHA-256 HashChain: SHA-256(contentHash + previousHash + timestamp + location)
 *    (exact match to Dart `HashService.computeChainLink` and `tools/verify/index.html`)
 *  - Zero plaintext written to disk, localStorage, or network.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMIWebCrypto = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const subtle = globalThis.crypto.subtle;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const PBKDF2_ITERATIONS = 100000;
  const IV_BYTES = 12;
  const SALT_BYTES = 32;

  function randomBytes(length) {
    const buf = new Uint8Array(length);
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }

  function wipeUint8Array(buf) {
    if (buf && typeof buf.fill === 'function') {
      buf.fill(0);
    }
  }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(bytes).toString('base64');
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  async function sha256Hex(message) {
    const bytes = typeof message === 'string' ? encoder.encode(message) : message;
    const digest = await subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function deriveVaultKey(secretWord, saltBytes) {
    const normalized = secretWord.trim().toUpperCase();
    const rawKeyBytes = encoder.encode(normalized);
    try {
      const keyMaterial = await subtle.importKey(
        'raw',
        rawKeyBytes,
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
      );
      return await subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: saltBytes,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    } finally {
      wipeUint8Array(rawKeyBytes);
    }
  }

  async function encryptAesGcm(plaintextBytes, cryptoKey) {
    const iv = randomBytes(IV_BYTES);
    const cipherBuf = await subtle.encrypt(
      { name: 'AES-GCM', iv, tagLength: 128 },
      cryptoKey,
      plaintextBytes
    );
    const cipherBytes = new Uint8Array(cipherBuf);
    const combined = new Uint8Array(IV_BYTES + cipherBytes.length);
    combined.set(iv, 0);
    combined.set(cipherBytes, IV_BYTES);
    return combined;
  }

  async function decryptAesGcm(combinedBytes, cryptoKey) {
    if (combinedBytes.length <= IV_BYTES + 16) {
      throw new Error('Ciphertext too short');
    }
    const iv = combinedBytes.slice(0, IV_BYTES);
    const cipher = combinedBytes.slice(IV_BYTES);
    const plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv, tagLength: 128 },
      cryptoKey,
      cipher
    );
    return new Uint8Array(plainBuf);
  }

  async function computeChainLink(contentHash, previousHash, timestamp, location) {
    return sha256Hex(`${contentHash}${previousHash}${timestamp}${location || ''}`);
  }

  async function buildHashChain({ incidentId, createdAtIso, items, location = '' }) {
    const incidentCreationHash = await sha256Hex(`${incidentId}:${createdAtIso}`);
    let previousHash = incidentCreationHash;
    const entries = [];

    for (const item of items) {
      const ts = item.timestamp || createdAtIso;
      const loc = item.location != null ? item.location : location;
      const chainHash = await computeChainLink(
        item.contentHash,
        previousHash,
        ts,
        loc
      );
      entries.push({
        evidenceId: item.evidenceId,
        contentHash: item.contentHash,
        previousHash,
        timestamp: ts,
        location: loc,
        chainHash,
      });
      previousHash = chainHash;
    }

    return {
      incidentCreationHash,
      head: previousHash,
      entries,
    };
  }

  /**
   * Seal a completed Web Portal incident entirely inside browser RAM.
   * Returns only ciphertext + privacy-safe HashChain metadata.
   */
  async function sealWebIncident({
    incidentId,
    secretWord,
    answers,
    locale = 'en-AU',
    region = 'AU',
    location = '',
    nowIso = new Date().toISOString(),
  }) {
    const salt = randomBytes(SALT_BYTES);
    const key = await deriveVaultKey(secretWord, salt);

    const payloadObj = {
      schemaVersion: '1.0',
      incidentId,
      captureChannel: 'web_portal',
      channelMetadata: {
        locale,
        ingressRegion: region,
        client: 'mmi-web-intake-v1',
        capturedAt: nowIso,
      },
      answers,
    };

    const payloadJson = JSON.stringify(payloadObj);
    const payloadBytes = encoder.encode(payloadJson);

    try {
      const transcriptHash = await sha256Hex(payloadBytes);
      const hashChain = await buildHashChain({
        incidentId,
        createdAtIso: nowIso,
        location,
        items: [
          {
            evidenceId: `web-transcript-${incidentId}`,
            contentHash: transcriptHash,
            timestamp: nowIso,
            location,
          },
        ],
      });

      const encryptedBytes = await encryptAesGcm(payloadBytes, key);
      const verificationCode = `MMI-${hashChain.head.slice(0, 12).toUpperCase()}`;

      return {
        incidentId,
        captureChannel: 'web_portal',
        saltBase64: bytesToBase64(salt),
        encryptedPayloadBase64: bytesToBase64(encryptedBytes),
        hashChain,
        verificationCode,
        sealedAt: nowIso,
      };
    } finally {
      wipeUint8Array(payloadBytes);
    }
  }

  return {
    PBKDF2_ITERATIONS,
    IV_BYTES,
    SALT_BYTES,
    randomBytes,
    wipeUint8Array,
    bytesToBase64,
    base64ToBytes,
    sha256Hex,
    deriveVaultKey,
    encryptAesGcm,
    decryptAesGcm,
    computeChainLink,
    buildHashChain,
    sealWebIncident,
    decodeUtf8: (bytes) => decoder.decode(bytes),
    encodeUtf8: (str) => encoder.encode(str),
  };
});
