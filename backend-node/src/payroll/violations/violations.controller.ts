import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ViolationsService } from './violations.service';
import { ViolationQueryDto } from './dto/violation-query.dto';
import { CreateViolationDto } from './dto/create-violation.dto';
import { UpdateViolationDto } from './dto/update-violation.dto';
import { AppealViolationDto } from './dto/appeal-violation.dto';
import { ResolveViolationDto } from './dto/resolve-violation.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Violations')
@Controller('violations')
export class ViolationsController {
  constructor(private readonly violationsService: ViolationsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.view')
  @Get()
  listViolations(@Query() query: ViolationQueryDto) {
    return this.violationsService.listViolations(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.view')
  @Get(':id')
  getViolation(@Param('id', ParseIntPipe) id: number) {
    return this.violationsService.getViolationById(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.manage')
  @Post()
  createViolation(@Body() body: CreateViolationDto, @Req() req) {
    return this.violationsService.createViolation(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.manage')
  @Put(':id')
  updateViolation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateViolationDto,
    @Req() req
  ) {
    return this.violationsService.updateViolation(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteViolation(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.violationsService.softDeleteViolation(id, req.user.id);
    return null;
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.manage')
  @Post(':id/appeal')
  appealViolation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AppealViolationDto,
    @Req() req
  ) {
    return this.violationsService.appealViolation(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('violation.resolve')
  @Post(':id/resolve')
  resolveViolation(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ResolveViolationDto,
    @Req() req
  ) {
    return this.violationsService.resolveViolation(id, body, req.user.id);
  }
}
