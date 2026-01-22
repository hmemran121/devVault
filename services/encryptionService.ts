/**
 * Client-side encryption using AES-GCM and PBKDF2 for key derivation.
 * Provides field-level protection for sensitive project credentials.
 */

export class EncryptionService {
  private static ALGO = "AES-GCM";
  
  /** 
   * WARNING: Changing this SALT will break decryption for all existing users.
   * This is the 'V1' production salt. 
   */
  private static SALT = "devvault-standard-salt-v1"; 

  static async generateKey(password: string): Promise<CryptoKey> {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: enc.encode(this.SALT),
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: this.ALGO, length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  static async encrypt(text: string, key: CryptoKey): Promise<string> {
    try {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const enc = new TextEncoder();
      const ciphertext = await crypto.subtle.encrypt(
        { name: this.ALGO, iv },
        key,
        enc.encode(text)
      );

      const combined = new Uint8Array(iv.length + ciphertext.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(ciphertext), iv.length);

      return this.uint8ArrayToBase64(combined);
    } catch (e) {
      console.error("Encryption failed:", e);
      throw new Error("Encryption process halted.");
    }
  }

  static async decrypt(encryptedBase64: string, key: CryptoKey): Promise<string> {
    try {
      if (!encryptedBase64) return "";
      const combined = this.base64ToUint8Array(encryptedBase64);
      if (combined.length < 13) throw new Error("Payload too short");

      const iv = combined.slice(0, 12);
      const ciphertext = combined.slice(12);

      const decrypted = await crypto.subtle.decrypt(
        { name: this.ALGO, iv },
        key,
        ciphertext
      );
      return new TextDecoder().decode(decrypted);
    } catch (e) {
      // Catch-all for incorrect keys or corrupted data
      return "DECRYPTION_ERROR_KEY_MISMATCH";
    }
  }

  private static uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private static base64ToUint8Array(base64: string): Uint8Array {
    try {
      const binary = atob(base64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes;
    } catch (e) {
      return new Uint8Array(0);
    }
  }
}