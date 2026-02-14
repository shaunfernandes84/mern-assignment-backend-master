import { Controller, Post, Body, Get, Query, BadRequestException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletOperationDto } from './dto/wallet-operation.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';

@ApiTags('wallet')
@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('credit')
  @ApiOperation({ summary: 'Credit amount to a user wallet' })
  @ApiResponse({ status: 200, description: 'Balance updated successfully', schema: { example: { balance: 150 } } })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async credit(@Body() dto: WalletOperationDto) {
    const balance = await this.walletService.credit(dto.userId, dto.amount);
    return { balance };
  }

  @Post('debit')
  @ApiOperation({ summary: 'Debit amount from a user wallet' })
  @ApiResponse({ status: 200, description: 'Balance updated successfully', schema: { example: { balance: 70 } } })
  @ApiResponse({ status: 400, description: 'Insufficient balance or validation error' })
  async debit(@Body() dto: WalletOperationDto) {
    const balance = await this.walletService.debit(dto.userId, dto.amount);
    return { balance };
  }

  @Get('balance')
  @ApiOperation({ summary: 'Get current balance for a user' })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiResponse({ status: 200, schema: { example: { balance: 100 } } })
  async getBalance(@Query('userId') userId: string) {
    if (!userId) {
      throw new BadRequestException('userId query parameter is required');
    }
    const balance = await this.walletService.getBalance(userId);
    return { balance };
  }
}