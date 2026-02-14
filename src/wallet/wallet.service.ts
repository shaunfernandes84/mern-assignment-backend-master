import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { WalletRepository } from './wallets.repository';
import { Mutex } from './mutex';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    private readonly repo: WalletRepository,
    private readonly mutex: Mutex,
  ) {}

  async getBalance(userId: string): Promise<number> {
    const wallet = this.repo.get(userId);
    return wallet ? wallet.balance : 0;
  }

  async credit(userId: string, amount: number): Promise<number> {
    return this.mutex.runExclusive(userId, async () => {
      const wallet = this.repo.get(userId) ?? {
        userId,
        balance: 0,
        updatedAt: new Date().toISOString(),
      };
      wallet.balance += amount;
      wallet.updatedAt = new Date().toISOString();
      this.repo.upsert(userId, wallet);
      this.logger.log(`Credited ${amount} to ${userId}. New balance: ${wallet.balance}`);
      return wallet.balance;
    });
  }

  async debit(userId: string, amount: number): Promise<number> {
    return this.mutex.runExclusive(userId, async () => {
      const wallet = this.repo.get(userId) ?? {
        userId,
        balance: 0,
        updatedAt: new Date().toISOString(),
      };
      if (wallet.balance < amount) {
        this.logger.warn(`Insufficient balance: ${wallet.balance} < ${amount} for ${userId}`);
        throw new BadRequestException('Insufficient balance');
      }
      wallet.balance -= amount;
      wallet.updatedAt = new Date().toISOString();
      this.repo.upsert(userId, wallet);
      this.logger.log(`Debited ${amount} from ${userId}. New balance: ${wallet.balance}`);
      return wallet.balance;
    });
  }
}
