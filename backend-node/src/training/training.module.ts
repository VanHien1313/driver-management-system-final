import { Module } from '@nestjs/common';
import { CoursesController } from './courses/courses.controller';
import { CoursesService } from './courses/courses.service';
import { ResultsController } from './results/results.controller';
import { ResultsService } from './results/results.service';
import { EvaluationsController } from './evaluations/evaluations.controller';
import { EvaluationsService } from './evaluations/evaluations.service';

@Module({
  controllers: [CoursesController, ResultsController, EvaluationsController],
  providers: [CoursesService, ResultsService, EvaluationsService],
})
export class TrainingModule {}
