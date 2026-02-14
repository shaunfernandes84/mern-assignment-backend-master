import { Test, TestingModule } from '@nestjs/testing';
import { WalletService } from './wallet.service';
import { WalletRepository } from './wallets.repository';
import { Mutex } from './mutex';
import { BadRequestException } from '@nestjs/common';

describe('WalletService', () => {
  let service: WalletService;
  let repo: WalletRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WalletService, WalletRepository, Mutex],
    }).compile();

    service = module.get<WalletService>(WalletService);
    repo = module.get<WalletRepository>(WalletRepository);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return initial balance for u1', async () => {
    const balance = await service.getBalance('u1');
    expect(balance).toBe(100);
  });

  it('should credit amount correctly', async () => {
    const balance = await service.credit('u1', 50);
    expect(balance).toBe(150);
    expect(await service.getBalance('u1')).toBe(150);
  });

  it('should debit amount correctly', async () => {
    const balance = await service.debit('u1', 30);
    expect(balance).toBe(70);
    expect(await service.getBalance('u1')).toBe(70);
  });

  it('should throw error for insufficient balance', async () => {
    await expect(service.debit('u1', 200)).rejects.toThrow(BadRequestException);
  });

  it('should create new wallet for unknown user on credit', async () => {
    const balance = await service.credit('new-user', 10);
    expect(balance).toBe(10);
  });

  it('should handle concurrent requests safely', async () => {
    // Simulate race condition: 50 credits of 1 and 50 debits of 1
    // Initial: 100. Final should be 100.
    // Without mutex, this often fails due to interleaved reads/writes.
    const operations = [];
    for (let i = 0; i < 50; i++) {
      operations.push(service.credit('u1', 1));
      operations.push(service.debit('u1', 1));
    }

    await Promise.all(operations);

    const finalBalance = await service.getBalance('u1');
    expect(finalBalance).toBe(100);
  });
});
