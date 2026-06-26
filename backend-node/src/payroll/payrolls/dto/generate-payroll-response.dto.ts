import { PayrollSummaryResponseDto } from './payroll-summary-response.dto';

export class GeneratePayrollResponseDto {
  period_id: number;
  message: string;
  summary: PayrollSummaryResponseDto[];
}
