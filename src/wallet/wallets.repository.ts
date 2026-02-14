import { Injectable } from '@nestjs/common';
import { Wallet } from './wallet.interface';

@Injectable()
export class WalletRepository {
  private readonly wallets = new Map<string, Wallet>();

  constructor() {
    // Initialize with default user as per requirements
    this.wallets.set('u1', {
      userId: 'u1',
      balance: 100,
      updatedAt: new Date().toISOString(),
    });
  }

  get(userId: string): Wallet | undefined {
    return this.wallets.get(userId);
  }

  upsert(userId: string, wallet: Wallet): Wallet {
    this.wallets.set(userId, wallet);
    return wallet;
  }
}