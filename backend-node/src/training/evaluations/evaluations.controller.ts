import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EvaluationsService } from './evaluations.service';
import { EvaluationQueryDto } from './dto/evaluation-query.dto';
import { CreateEvaluationDto } from './dto/create-evaluation.dto';
import { UpdateEvaluationDto } from './dto/update-evaluation.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Training Evaluations')
@Controller('training/evaluations')
export class EvaluationsController {
  constructor(private readonly evaluationsService: EvaluationsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('evaluation.view')
  @Get()
  listEvaluations(@Query() query: EvaluationQueryDto) {
    return this.evaluationsService.listEvaluations(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('evaluation.view')
  @Get(':id')
  getEvaluation(@Param('id', ParseIntPipe) id: number) {
    return this.evaluationsService.getEvaluation(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('evaluation.manage')
  @Post()
  createEvaluation(@Body() body: CreateEvaluationDto, @Req() req) {
    return this.evaluationsService.createEvaluation(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('evaluation.manage')
  @Put(':id')
  updateEvaluation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateEvaluationDto,
    @Req() req
  ) {
    return this.evaluationsService.updateEvaluation(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('evaluation.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteEvaluation(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.evaluationsService.softDeleteEvaluation(id, req.user.id);
    return null;
  }
}
