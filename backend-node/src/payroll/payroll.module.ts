import { Module } from '@nestjs/common';
import { PayrollPeriodsController } from './periods/periods.controller';
import { PayrollPeriodsService } from './periods/periods.service';
import { ViolationsController } from './violations/violations.controller';
import { ViolationsService } from './violations/violations.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { PayrollsController } from './payrolls/payrolls.controller';
import { PayrollsService } from './payrolls/payrolls.service';

@Module({
  imports: [NotificationsModule],
  controllers: [PayrollPeriodsController, ViolationsController, PayrollsController],
  providers: [PayrollPeriodsService, ViolationsService, PayrollsService],
})
export class PayrollModule {}
