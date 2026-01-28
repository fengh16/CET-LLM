import { Module } from '@nestjs/common';
import { AttemptsService } from './attempts.service';
import { AttemptsController } from './attempts.controller';
import { ItemsModule } from '../items/items.module';
import { LlmModule } from '../llm/llm.module';

@Module({
  imports: [ItemsModule, LlmModule],
  controllers: [AttemptsController],
  providers: [AttemptsService],
  exports: [AttemptsService],
})
export class AttemptsModule {}