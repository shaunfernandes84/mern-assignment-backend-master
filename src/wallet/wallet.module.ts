import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { WalletRepository } from './wallets.repository';
import { Mutex } from './mutex';

@Module({
  controllers: [WalletController],
  providers: [WalletService, WalletRepository, Mutex],
})
export class WalletModule {}