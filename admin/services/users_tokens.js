import { createHash, randomBytes } from 'node:crypto';

export function hashActionToken(token) {
  return createHash('sha256')
    .update(String(token || ''))
    .digest('hex');
}

export function createActionTokenValue() {
  return randomBytes(32).toString('hex');
}

export function publicUser(user) {
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  const { password_hash, ...safe } = plain;
  return safe;
}
