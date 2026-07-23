/** Generate kode akses 6 karakter — tanpa karakter ambigu (0/O/1/I/l). */
const SAFE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function generateAccessCode(length = 6): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  let code = ''
  for (let i = 0; i < length; i++) {
    code += SAFE_CHARS[bytes[i] % SAFE_CHARS.length]
  }
  return code
}

/** Generate manual_code 6 karakter uppercase alfanumerik. */
export function generateManualCode(): string {
  return generateAccessCode(6)
}

/** Validasi poin challenge: min 5, max 500, kelipatan 5. */
export function validatePoints(points: number): string | null {
  if (typeof points !== 'number' || points < 5 || points > 500) {
    return 'Poin harus antara 5–500'
  }
  if (points % 5 !== 0) {
    return 'Poin harus kelipatan 5'
  }
  return null
}

/** Sanitasi string input — trim + batasi panjang. */
export function sanitize(str: string, maxLen: number): string {
  return str.trim().slice(0, maxLen)
}

/** Daftar kata kasar bahasa Indonesia — auto-hide jika ditemukan. */
const PROFANITY_WORDS = [
  'anjing', 'anjg', 'anj', 'bangsat', 'bangst', 'bgsat',
  'kontol', 'kntl', 'memek', 'mmk', 'jembut', 'jmbt',
  'babi', 'goblok', 'gblk', 'tolol', 'tll', 'idiot',
  'bajingan', 'bjngan', 'setan', 'bangke', 'pepek', 'ppk',
  'titit', 'titt', 'pantek', 'pntk', 'ngentot', 'ngntot',
  'fuck', 'shit', 'dick', 'pussy', 'asshole', 'bitch',
  'jancok', 'jncok', 'jancuk', 'jncuk', 'cok', 'cuk',
  'asu', 'taek', 'taik', 'tai', 'kampret', 'kmprt',
]

/** Cek apakah teks mengandung kata kasar. Return true jika ada. */
export function containsProfanity(text: string): boolean {
  const lower = text.toLowerCase()
  return PROFANITY_WORDS.some(word => lower.includes(word))
}

/** Generate HMAC-SHA256 signature untuk QR token. */
export async function hmacSign(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16)
}

/** Get current time slot (60-second windows). */
export function getTimeSlot(): number {
  return Math.floor(Date.now() / 60000)
}
