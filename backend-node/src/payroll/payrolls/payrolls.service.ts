import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { buildErrorResponse } from '../../common/utils/error-response';
import { PayrollQueryDto } from './dto/payroll-query.dto';
import { PayrollResponseDto } from './dto/payroll-response.dto';
import { PayrollItemResponseDto } from './dto/payroll-item-response.dto';
import { PayrollSummaryResponseDto } from './dto/payroll-summary-response.dto';
import { GeneratePayrollResponseDto } from './dto/generate-payroll-response.dto';
import { ApprovePayrollDto } from './dto/approve-payroll.dto';
import { RejectPayrollDto } from './dto/reject-payroll.dto';
import { MarkPaidPayrollDto } from './dto/mark-paid-payroll.dto';
import { PayrollAuditResponseDto } from './dto/payroll-audit-response.dto';

type PayrollRecord = {
  id: number;
  driver_id: number;
  period_id: number;
  base_salary: Prisma.Decimal;
  trip_count: number;
  overtime_pay: Prisma.Decimal;
  allowance_total: Prisma.Decimal;
  bonus_total: Prisma.Decimal;
  penalty_total: Prisma.Decimal;
  insurance_amount: Prisma.Decimal;
  tax_amount: Prisma.Decimal;
  gross_salary: Prisma.Decimal | null;
  net_salary: Prisma.Decimal;
  status: string;
  approved_by: number | null;
  approved_at: Date | null;
  paid_at: Date | null;
  created_at: Date | null;
  updated_at: Date | null;
  created_by: number | null;
  updated_by: number | null;
};

type PayrollItemRecord = {
  id: number;
  payroll_id: number;
  allowance_type_id: number | null;
  item_type: string;
  description: string | null;
  amount: Prisma.Decimal;
  is_deduction: boolean;
  created_at: Date | null;
};

type PayrollSummaryRow = {
  driver_code: string;
  full_name: string;
  month: number;
  year: number;
  base_salary: unknown;
  overtime_pay: unknown;
  allowance_total: unknown;
  bonus_total: unknown;
  penalty_total: unknown;
  insurance_amount: unknown;
  tax_amount: unknown;
  gross_salary: unknown | null;
  net_salary: unknown;
  payroll_status: string;
  approved_at: Date | null;
  approved_by_name: string | null;
};

type PayrollAuditRecord = {
  id: bigint;
  payroll_id: number;
  driver_id: number;
  period_id: number;
  action: string;
  old_net: Prisma.Decimal | null;
  new_net: Prisma.Decimal | null;
  changed_by: number | null;
  change_note: string | null;
  created_at: Date | null;
};

@Injectable()
export class PayrollsService {
  constructor(private prisma: PrismaService) {}

  async generatePayroll(periodId: number, userId: number): Promise<GeneratePayrollResponseDto> {
    const period = await this.findPeriodOrThrow(periodId);
    this.ensurePeriodCanGenerate(period.status);

    try {
      await this.prisma.$executeRaw`EXEC payroll.usp_GeneratePayroll ${periodId}, ${userId}`;
    } catch (error) {
      this.handleGenerateProcedureError(error);
    }

    const summary = await this.getPayrollSummary(periodId);
    return {
      period_id: periodId,
      message: 'Payroll generated successfully',
      summary,
    };
  }

  async getPayrollSummary(periodId: number): Promise<PayrollSummaryResponseDto[]> {
    await this.findPeriodOrThrow(periodId);

    try {
      const rows = await this.prisma.$queryRaw<PayrollSummaryRow[]>`
        EXEC payroll.usp_GetPayrollSummary ${periodId}
      `;
      return rows.map((row) => this.mapSummaryRow(row));
    } catch (error) {
      this.handleSummaryProcedureError(error);
    }
  }

  async listPayrolls(query: PayrollQueryDto): Promise<PayrollResponseDto[]> {
    const where: Prisma.payrollsWhereInput = { is_deleted: false };

    if (query.period_id !== undefined) {
      where.period_id = query.period_id;
    }

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }

    if (query.status) {
      where.status = query.status;
    }

    const payrolls = await this.prisma.payrolls.findMany({
      where,
      orderBy: [{ period_id: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return payrolls.map((payroll) => this.mapPayrollResponse(payroll));
  }

  async getPayrollById(id: number): Promise<PayrollResponseDto> {
    const payroll = await this.findPayrollOrThrow(id);
    return this.mapPayrollResponse(payroll);
  }

  async getPayrollItems(payrollId: number): Promise<PayrollItemResponseDto[]> {
    await this.findPayrollOrThrow(payrollId);

    const items = await this.prisma.payroll_items.findMany({
      where: { payroll_id: payrollId },
      orderBy: { id: 'asc' },
    });

    return items.map((item) => this.mapPayrollItemResponse(item));
  }

  async approvePayroll(
    id: number,
    data: ApprovePayrollDto,
    userId: number
  ): Promise<PayrollResponseDto> {
    const payroll = await this.findPayrollOrThrow(id);
    this.ensurePayrollCanApprove(payroll);

    try {
      await this.executeApproveProcedure(id, userId, 'approve');
    } catch (error) {
      this.handleApproveProcedureError(error, 'PAYROLL_APPROVE_FAILED', 'Failed to approve payroll');
    }

    if (data.note) {
      await this.updateLatestPayrollAuditNote(id, 'approved', data.note);
    }

    const updated = await this.findPayrollOrThrow(id);
    return this.mapPayrollResponse(updated);
  }

  async rejectPayroll(
    id: number,
    data: RejectPayrollDto,
    userId: number
  ): Promise<PayrollResponseDto> {
    const payroll = await this.findPayrollOrThrow(id);
    this.ensurePayrollCanApprove(payroll);

    try {
      await this.executeApproveProcedure(id, userId, 'reject');
    } catch (error) {
      this.handleApproveProcedureError(error, 'PAYROLL_REJECT_FAILED', 'Failed to reject payroll');
    }

    if (data.reason) {
      await this.updateLatestPayrollAuditNote(id, 'rejected', data.reason);
    }

    const updated = await this.findPayrollOrThrow(id);
    return this.mapPayrollResponse(updated);
  }

  async markPayrollPaid(
    id: number,
    data: MarkPaidPayrollDto,
    userId: number
  ): Promise<PayrollResponseDto> {
    const payroll = await this.findPayrollOrThrow(id);
    this.ensurePayrollCanMarkPaid(payroll);

    const paidAt = this.parseOptionalDateTime(data.paid_at) ?? new Date();

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const paid = await tx.payrolls.update({
          where: { id },
          data: {
            status: 'paid',
            paid_at: paidAt,
            updated_at: new Date(),
            updated_by: userId,
          },
        });

        await tx.payroll_audit.create({
          data: {
            payroll_id: payroll.id,
            driver_id: payroll.driver_id,
            period_id: payroll.period_id,
            action: 'paid',
            old_net: payroll.net_salary,
            new_net: payroll.net_salary,
            changed_by: userId,
            change_note: 'Payroll marked as paid',
          },
        });

        return paid;
      });

      return this.mapPayrollResponse(updated);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new InternalServerErrorException(
        buildErrorResponse('PAYROLL_PAYMENT_FAILED', 'Failed to mark payroll as paid')
      );
    }
  }

  async getPayrollAudit(id: number): Promise<PayrollAuditResponseDto[]> {
    await this.findPayrollOrThrow(id);

    const records = await this.prisma.payroll_audit.findMany({
      where: { payroll_id: id },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    });

    return records.map((record) => this.mapPayrollAuditResponse(record));
  }

  private async findPeriodOrThrow(periodId: number) {
    const period = await this.prisma.periods.findUnique({
      where: { id: periodId },
    });

    if (!period) {
      throw new NotFoundException(
        buildErrorResponse('PERIOD_NOT_FOUND', 'Payroll period not found')
      );
    }

    return period;
  }

  private ensurePeriodCanGenerate(status: string): void {
    if (status !== 'open') {
      throw new ConflictException(
        buildErrorResponse('INVALID_PERIOD_STATUS', 'Payroll can only be generated for open periods')
      );
    }
  }

  private async findPayrollOrThrow(id: number): Promise<PayrollRecord> {
    const payroll = await this.prisma.payrolls.findFirst({
      where: { id, is_deleted: false },
    });

    if (!payroll) {
      throw new NotFoundException(
        buildErrorResponse('PAYROLL_NOT_FOUND', 'Payroll not found')
      );
    }

    return payroll;
  }

  private ensurePayrollCanApprove(payroll: PayrollRecord): void {
    if (!['draft', 'pending'].includes(payroll.status)) {
      throw new ConflictException(
        buildErrorResponse('INVALID_PAYROLL_STATUS', 'Only draft or pending payrolls can be approved or rejected')
      );
    }
  }

  private ensurePayrollCanMarkPaid(payroll: PayrollRecord): void {
    if (payroll.status !== 'approved') {
      throw new ConflictException(
        buildErrorResponse('INVALID_PAYROLL_STATUS', 'Only approved payrolls can be marked as paid')
      );
    }
  }

  private async executeApproveProcedure(
    id: number,
    userId: number,
    action: 'approve' | 'reject'
  ): Promise<void> {
    await this.prisma.$executeRaw`EXEC payroll.usp_ApprovePayroll ${id}, ${userId}, ${action}`;
  }

  private async updateLatestPayrollAuditNote(
    payrollId: number,
    action: string,
    note: string
  ): Promise<void> {
    const audit = await this.prisma.payroll_audit.findFirst({
      where: { payroll_id: payrollId, action },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    });

    if (!audit) {
      return;
    }

    await this.prisma.payroll_audit.update({
      where: { id: audit.id },
      data: { change_note: note },
    });
  }

  private mapPayrollResponse(payroll: PayrollRecord): PayrollResponseDto {
    return {
      id: payroll.id,
      driver_id: payroll.driver_id,
      period_id: payroll.period_id,
      base_salary: this.toNumber(payroll.base_salary),
      trip_count: payroll.trip_count,
      overtime_pay: this.toNumber(payroll.overtime_pay),
      allowance_total: this.toNumber(payroll.allowance_total),
      bonus_total: this.toNumber(payroll.bonus_total),
      penalty_total: this.toNumber(payroll.penalty_total),
      insurance_amount: this.toNumber(payroll.insurance_amount),
      tax_amount: this.toNumber(payroll.tax_amount),
      gross_salary: this.toNullableNumber(payroll.gross_salary),
      net_salary: this.toNumber(payroll.net_salary),
      status: payroll.status,
      approved_by: payroll.approved_by,
      approved_at: payroll.approved_at,
      paid_at: payroll.paid_at,
      created_at: payroll.created_at,
      updated_at: payroll.updated_at,
      created_by: payroll.created_by,
      updated_by: payroll.updated_by,
    };
  }

  private mapPayrollAuditResponse(audit: PayrollAuditRecord): PayrollAuditResponseDto {
    return {
      id: audit.id.toString(),
      payroll_id: audit.payroll_id,
      driver_id: audit.driver_id,
      period_id: audit.period_id,
      action: audit.action,
      old_net: this.toNullableNumber(audit.old_net),
      new_net: this.toNullableNumber(audit.new_net),
      changed_by: audit.changed_by,
      change_note: audit.change_note,
      created_at: audit.created_at,
    };
  }

  private mapPayrollItemResponse(item: PayrollItemRecord): PayrollItemResponseDto {
    return {
      id: item.id,
      payroll_id: item.payroll_id,
      allowance_type_id: item.allowance_type_id,
      item_type: item.item_type,
      description: item.description,
      amount: this.toNumber(item.amount),
      is_deduction: item.is_deduction,
      created_at: item.created_at,
    };
  }

  private mapSummaryRow(row: PayrollSummaryRow): PayrollSummaryResponseDto {
    return {
      driver_code: row.driver_code,
      full_name: row.full_name,
      month: row.month,
      year: row.year,
      base_salary: this.toNumber(row.base_salary),
      overtime_pay: this.toNumber(row.overtime_pay),
      allowance_total: this.toNumber(row.allowance_total),
      bonus_total: this.toNumber(row.bonus_total),
      penalty_total: this.toNumber(row.penalty_total),
      insurance_amount: this.toNumber(row.insurance_amount),
      tax_amount: this.toNumber(row.tax_amount),
      gross_salary: this.toNullableNumber(row.gross_salary),
      net_salary: this.toNumber(row.net_salary),
      payroll_status: row.payroll_status,
      approved_at: row.approved_at,
      approved_by_name: row.approved_by_name,
    };
  }

  private toNumber(value: unknown): number {
    if (value instanceof Prisma.Decimal) {
      return value.toNumber();
    }

    if (typeof value === 'object' && value !== null && 'toNumber' in value) {
      return (value as { toNumber: () => number }).toNumber();
    }

    return Number(value ?? 0);
  }

  private toNullableNumber(value: unknown | null): number | null {
    if (value === null || value === undefined) {
      return null;
    }
    return this.toNumber(value);
  }

  private parseOptionalDateTime(value?: string): Date | null {
    if (!value) {
      return null;
    }

    let date: Date;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      date = new Date(`${value}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new BadRequestException(
          buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
            { field: 'paid_at', message: 'paid_at is invalid' },
          ])
        );
      }
      return date;
    }

    date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'paid_at', message: 'paid_at must be a valid date or ISO datetime' },
        ])
      );
    }

    return date;
  }

  private handleGenerateProcedureError(_error: unknown): never {
    throw new InternalServerErrorException(
      buildErrorResponse('PAYROLL_GENERATE_FAILED', 'Failed to generate payroll')
    );
  }

  private handleSummaryProcedureError(_error: unknown): never {
    throw new InternalServerErrorException(
      buildErrorResponse('PAYROLL_SUMMARY_FAILED', 'Failed to load payroll summary')
    );
  }

  private handleApproveProcedureError(
    error: unknown,
    code: 'PAYROLL_APPROVE_FAILED' | 'PAYROLL_REJECT_FAILED',
    fallbackMessage: string
  ): never {
    if (error instanceof HttpException) {
      throw error;
    }

    throw new InternalServerErrorException(
      buildErrorResponse(code, fallbackMessage)
    );
  }
}
