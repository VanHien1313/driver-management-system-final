import { Module } from '@nestjs/common';
import { DriversController } from './drivers.controller';
import { DriversService } from './drivers.service';
import { DriverLicensesController } from './driver-licenses.controller';
import { DriverLicensesService } from './driver-licenses.service';
import { DriverHealthRecordsController } from './driver-health-records.controller';
import { DriverHealthRecordsService } from './driver-health-records.service';
import { DriverContractsController } from './driver-contracts.controller';
import { DriverContractsService } from './driver-contracts.service';
import { DriverProfileUpdateRequestsController } from './driver-profile-update-requests.controller';
import { DriverProfileUpdateRequestsService } from './driver-profile-update-requests.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [
    DriversController,
    DriverLicensesController,
    DriverHealthRecordsController,
    DriverContractsController,
    DriverProfileUpdateRequestsController,
  ],
  providers: [
    DriversService,
    DriverLicensesService,
    DriverHealthRecordsService,
    DriverContractsService,
    DriverProfileUpdateRequestsService,
  ],
  exports: [DriversService],
})
export class DriversModule {}
