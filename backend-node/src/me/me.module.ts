import { Module } from '@nestjs/common';
import { MeController } from './me.controller';
import { MeService } from './me.service';
import { MePayslipPdfService } from './me-payslip-pdf.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [MeController],
  providers: [MeService, MePayslipPdfService],
})
export class MeModule {}
