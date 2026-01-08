import { Module } from '@nestjs/common';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { InMemoryRepository } from './repositories/in-memory.repository';

@Module({
  controllers: [PaymentController],
  providers: [PaymentService, InMemoryRepository],
})
export class PaymentModule {}
