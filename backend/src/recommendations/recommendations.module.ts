import { Module } from '@nestjs/common';
import { RecommendationsService } from './recommendations.service';
import { RecommendationsController } from './recommendations.controller';
import { SearchModule } from '../search/search.module';
import { LlmModule } from '../llm/llm.module';

@Module({
  imports: [SearchModule, LlmModule],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
})
export class RecommendationsModule {}