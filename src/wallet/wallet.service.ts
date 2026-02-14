import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { WalletRepository } from './wallets.repository';
import { Mutex } from './mutex';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name); // Structured service-level logging

  constructor(
    private readonly repo: WalletRepository, // Abstracted storage layer (Repository Pattern)
    private readonly mutex: Mutex, // Per-user lock to prevent race conditions
  ) {}

  async getBalance(userId: string): Promise<number> {
    // Simple read operation (no lock required as it's read-only)
    const wallet = this.repo.get(userId);

    // If wallet doesn't exist, return default balance = 0
    return wallet ? wallet.balance : 0;
  }

  async credit(userId: string, amount: number): Promise<number> {
    // Ensures atomic update per user (prevents lost updates)
    return this.mutex.runExclusive(userId, async () => {

      // Create wallet lazily if it doesn't exist (create-on-first-use)
      const wallet = this.repo.get(userId) ?? {
        userId,
        balance: 0,
        updatedAt: new Date().toISOString(),
      };

      // Increase balance
      wallet.balance += amount;
      wallet.updatedAt = new Date().toISOString();

      // Persist updated wallet
      this.repo.upsert(userId, wallet);

      // Log successful credit operation
      this.logger.log(`Credited ${amount} to ${userId}. New balance: ${wallet.balance}`);

      return wallet.balance;
    });
  }

  async debit(userId: string, amount: number): Promise<number> {
    // Ensures atomic update per user (prevents concurrent debit corruption)
    return this.mutex.runExclusive(userId, async () => {

      // Create wallet lazily if it doesn't exist
      const wallet = this.repo.get(userId) ?? {
        userId,
        balance: 0,
        updatedAt: new Date().toISOString(),
      };

      // Guard against insufficient funds
      if (wallet.balance < amount) {
        this.logger.warn(`Insufficient balance: ${wallet.balance} < ${amount} for ${userId}`);
        throw new BadRequestException('Insufficient balance');
      }

      // Deduct balance
      wallet.balance -= amount;
      wallet.updatedAt = new Date().toISOString();

      // Persist updated wallet
      this.repo.upsert(userId, wallet);

      // Log successful debit operation
      this.logger.log(`Debited ${amount} from ${userId}. New balance: ${wallet.balance}`);

      return wallet.balance;
    });
  }
}
