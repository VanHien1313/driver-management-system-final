import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsExportService } from './reports-export.service';
import { ReportsPdfExportService } from './reports-pdf-export.service';

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, ReportsExportService, ReportsPdfExportService],
})
export class ReportsModule {}
