import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResultsService } from './results.service';
import { TrainingResultQueryDto } from './dto/training-result-query.dto';
import { CreateTrainingResultDto } from './dto/create-training-result.dto';
import { UpdateTrainingResultDto } from './dto/update-training-result.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Training Results')
@Controller('training/results')
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.view')
  @Get()
  listResults(@Query() query: TrainingResultQueryDto) {
    return this.resultsService.listResults(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.view')
  @Get(':id')
  getResult(@Param('id', ParseIntPipe) id: number) {
    return this.resultsService.getResult(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Post()
  createResult(@Body() body: CreateTrainingResultDto, @Req() req) {
    return this.resultsService.createResult(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Put(':id')
  updateResult(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateTrainingResultDto,
    @Req() req
  ) {
    return this.resultsService.updateResult(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteResult(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.resultsService.softDeleteResult(id, req.user.id);
    return null;
  }
}
