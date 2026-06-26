import { Module } from '@nestjs/common';
import { DriverAssignmentsController } from './driver-assignments.controller';
import { DriverAssignmentsService } from './driver-assignments.service';
import { WorkShiftsController } from './work-shifts.controller';
import { WorkShiftsService } from './work-shifts.service';

@Module({
  controllers: [WorkShiftsController, DriverAssignmentsController],
  providers: [WorkShiftsService, DriverAssignmentsService],
})
export class ScheduleModule {}
