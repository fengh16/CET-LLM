import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SearchService } from './search.service';

@ApiTags('检索')
@Controller('search')
export class SearchController {
  constructor(private searchService: SearchService) {}

  @Post('semantic')
  @ApiOperation({ summary: '语义检索' })
  async semanticSearch(
    @Body()
    body: {
      query: string;
      top_k?: number;
      filters?: { tags?: string[] };
    },
  ) {
    return this.searchService.semanticSearch(body);
  }
}