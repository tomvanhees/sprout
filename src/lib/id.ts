import * as Crypto from 'expo-crypto';

/** Collision-resistant client-generated id (UUID v4). */
export function newId(): string {
  return Crypto.randomUUID();
}
