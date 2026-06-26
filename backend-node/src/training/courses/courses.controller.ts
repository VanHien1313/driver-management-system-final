import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { TrainingCourseQueryDto } from './dto/training-course-query.dto';
import { CreateTrainingCourseDto } from './dto/create-training-course.dto';
import { UpdateTrainingCourseDto } from './dto/update-training-course.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { Permissions } from '../../common/decorators/permissions.decorator';

@ApiTags('Training Courses')
@Controller('training/courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.view')
  @Get()
  listCourses(@Query() query: TrainingCourseQueryDto) {
    return this.coursesService.listCourses(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.view')
  @Get(':id')
  getCourse(@Param('id', ParseIntPipe) id: number) {
    return this.coursesService.getCourse(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Post()
  createCourse(@Body() body: CreateTrainingCourseDto, @Req() req) {
    return this.coursesService.createCourse(body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Put(':id')
  updateCourse(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateTrainingCourseDto,
    @Req() req
  ) {
    return this.coursesService.updateCourse(id, body, req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Permissions('training.manage')
  @Delete(':id')
  @HttpCode(204)
  async deleteCourse(@Param('id', ParseIntPipe) id: number, @Req() req) {
    await this.coursesService.softDeleteCourse(id, req.user.id);
    return null;
  }
}
