import { Injectable } from '@nestjs/common';

@Injectable()
export class Mutex {
  private locks = new Map<string, Promise<void>>();

  async runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.locks.get(key) ?? Promise.resolve();
    let release: () => void;
    const next = new Promise<void>((res) => (release = res));
    
    // Chain the new promise to the existing one
    const nextLock = existing.then(() => next);
    this.locks.set(key, nextLock);

    try {
      await existing; // Wait for the previous lock to release
      return await fn();
    } finally {
      release!();
      // Cleanup: if the current lock in the map is the one we just finished, remove it
      if (this.locks.get(key) === nextLock) {
        this.locks.delete(key);
      }
    }
  }
}