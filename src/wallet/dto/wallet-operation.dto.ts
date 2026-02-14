import { IsNotEmpty, IsNumber, IsPositive, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class WalletOperationDto {
  @ApiProperty({ example: 'u1', description: 'The ID of the user' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 50, description: 'Amount to credit or debit', minimum: 0.01 })
  @IsNumber()
  @IsPositive()
  amount: number;
}