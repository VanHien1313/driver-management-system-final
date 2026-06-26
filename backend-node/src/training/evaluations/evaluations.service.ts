import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { buildErrorResponse } from '../../common/utils/error-response';
import { EvaluationQueryDto } from './dto/evaluation-query.dto';
import { CreateEvaluationDto } from './dto/create-evaluation.dto';
import { UpdateEvaluationDto } from './dto/update-evaluation.dto';
import { EvaluationResponseDto } from './dto/evaluation-response.dto';

const EVALUATION_GRADES = ['A', 'B', 'C', 'D', 'F'] as const;

type EvaluationRecord = {
  id: number;
  driver_id: number;
  evaluation_month: number;
  evaluation_year: number;
  kpi_score: Prisma.Decimal | null;
  customer_rating: Prisma.Decimal | null;
  safety_score: Prisma.Decimal | null;
  overall_grade: string | null;
  manager_note: string | null;
  evaluator_id: number | null;
  is_acknowledged: boolean;
  acknowledged_at: Date | null;
  created_at: Date | null;
  updated_at: Date | null;
};

type EffectiveEvaluationValues = {
  driver_id: number;
  evaluation_month: number;
  evaluation_year: number;
  kpi_score: number | null;
  customer_rating: number | null;
  safety_score: number | null;
  overall_grade: string | null;
  manager_note: string | null;
  evaluator_id: number | null;
  is_acknowledged: boolean;
  acknowledged_at: Date | null;
};

@Injectable()
export class EvaluationsService {
  constructor(private prisma: PrismaService) {}

  async listEvaluations(query: EvaluationQueryDto): Promise<EvaluationResponseDto[]> {
    const where: Prisma.driver_evaluationsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }

    if (query.evaluation_month !== undefined) {
      where.evaluation_month = query.evaluation_month;
    }

    if (query.evaluation_year !== undefined) {
      where.evaluation_year = query.evaluation_year;
    }

    if (query.overall_grade) {
      this.validateGrade(query.overall_grade);
      where.overall_grade = query.overall_grade;
    }

    const evaluations = await this.prisma.driver_evaluations.findMany({
      where,
      orderBy: [
        { evaluation_year: 'desc' },
        { evaluation_month: 'desc' },
        { created_at: 'desc' },
        { id: 'desc' },
      ],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return evaluations.map((evaluation) => this.toEvaluationResponse(evaluation));
  }

  async getEvaluation(id: number): Promise<EvaluationResponseDto> {
    const evaluation = await this.findEvaluationOrThrow(id);
    return this.toEvaluationResponse(evaluation);
  }

  async createEvaluation(data: CreateEvaluationDto, userId: number): Promise<EvaluationResponseDto> {
    await this.ensureDriverExists(data.driver_id);
    const evaluatorId = data.evaluator_id === undefined ? userId : data.evaluator_id;
    if (evaluatorId !== null) {
      await this.ensureEvaluatorExists(evaluatorId);
    }

    const effective = this.getEffectiveValuesForCreate(data, evaluatorId);
    this.validateEvaluationValues(effective);
    await this.checkDuplicateEvaluation(
      effective.driver_id,
      effective.evaluation_month,
      effective.evaluation_year
    );

    try {
      const evaluation = await this.prisma.driver_evaluations.create({
        data: {
          driver_id: effective.driver_id,
          evaluation_month: effective.evaluation_month,
          evaluation_year: effective.evaluation_year,
          kpi_score: effective.kpi_score,
          customer_rating: effective.customer_rating,
          safety_score: effective.safety_score,
          overall_grade: effective.overall_grade,
          manager_note: effective.manager_note,
          evaluator_id: effective.evaluator_id,
          is_acknowledged: effective.is_acknowledged,
          acknowledged_at: effective.acknowledged_at,
        },
      });

      return this.toEvaluationResponse(evaluation);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async updateEvaluation(id: number, data: UpdateEvaluationDto, _userId: number): Promise<EvaluationResponseDto> {
    const existing = await this.findEvaluationOrThrow(id);
    const effective = this.getEffectiveValuesForUpdate(existing, data);

    if (data.driver_id !== undefined) {
      await this.ensureDriverExists(effective.driver_id);
    }

    if (data.evaluator_id !== undefined && effective.evaluator_id !== null) {
      await this.ensureEvaluatorExists(effective.evaluator_id);
    }

    this.validateEvaluationValues(effective);

    if (
      data.driver_id !== undefined ||
      data.evaluation_month !== undefined ||
      data.evaluation_year !== undefined
    ) {
      await this.checkDuplicateEvaluation(
        effective.driver_id,
        effective.evaluation_month,
        effective.evaluation_year,
        id
      );
    }

    try {
      const updated = await this.prisma.driver_evaluations.update({
        where: { id },
        data: {
          driver_id: data.driver_id === undefined ? undefined : effective.driver_id,
          evaluation_month: data.evaluation_month === undefined ? undefined : effective.evaluation_month,
          evaluation_year: data.evaluation_year === undefined ? undefined : effective.evaluation_year,
          kpi_score: data.kpi_score === undefined ? undefined : effective.kpi_score,
          customer_rating: data.customer_rating === undefined ? undefined : effective.customer_rating,
          safety_score: data.safety_score === undefined ? undefined : effective.safety_score,
          overall_grade: data.overall_grade === undefined ? undefined : effective.overall_grade,
          manager_note: data.manager_note === undefined ? undefined : effective.manager_note,
          evaluator_id: data.evaluator_id === undefined ? undefined : effective.evaluator_id,
          is_acknowledged: data.is_acknowledged ?? undefined,
          acknowledged_at: data.acknowledged_at === undefined ? undefined : effective.acknowledged_at,
          updated_at: new Date(),
        },
      });

      return this.toEvaluationResponse(updated);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async softDeleteEvaluation(id: number, _userId: number): Promise<void> {
    await this.findEvaluationOrThrow(id);

    await this.prisma.driver_evaluations.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
        updated_at: new Date(),
      },
    });
  }

  private async findEvaluationOrThrow(id: number): Promise<EvaluationRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const evaluation = await this.prisma.driver_evaluations.findFirst({
      where: { id, is_deleted: false },
    });

    if (!evaluation) {
      throw new NotFoundException(
        buildErrorResponse('EVALUATION_NOT_FOUND', 'Driver evaluation not found')
      );
    }

    return evaluation;
  }

  private async ensureDriverExists(driverId: number): Promise<void> {
    if (!Number.isInteger(driverId) || driverId <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'driver_id', message: 'driver_id must be a positive integer' },
        ])
      );
    }

    const driver = await this.prisma.drivers.findFirst({
      where: { id: driverId, is_deleted: false },
    });

    if (!driver) {
      throw new NotFoundException(
        buildErrorResponse('DRIVER_NOT_FOUND', 'Driver not found')
      );
    }
  }

  private async ensureEvaluatorExists(evaluatorId: number): Promise<void> {
    if (!Number.isInteger(evaluatorId) || evaluatorId <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'evaluator_id', message: 'evaluator_id must be a positive integer' },
        ])
      );
    }

    const user = await this.prisma.users.findFirst({
      where: { id: evaluatorId, is_deleted: false },
    });

    if (!user) {
      throw new NotFoundException(
        buildErrorResponse('EVALUATOR_NOT_FOUND', 'Evaluator not found')
      );
    }
  }

  private async checkDuplicateEvaluation(
    driverId: number,
    evaluationMonth: number,
    evaluationYear: number,
    excludeId?: number
  ): Promise<void> {
    const existing = await this.prisma.driver_evaluations.findFirst({
      where: {
        driver_id: driverId,
        evaluation_month: evaluationMonth,
        evaluation_year: evaluationYear,
        is_deleted: false,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_EVALUATION', 'Driver evaluation already exists')
      );
    }
  }

  private getEffectiveValuesForCreate(
    data: CreateEvaluationDto,
    evaluatorId: number | null
  ): EffectiveEvaluationValues {
    return {
      driver_id: data.driver_id,
      evaluation_month: data.evaluation_month,
      evaluation_year: data.evaluation_year,
      kpi_score: data.kpi_score ?? null,
      customer_rating: data.customer_rating ?? null,
      safety_score: data.safety_score ?? null,
      overall_grade: this.normalizeNullableString(data.overall_grade),
      manager_note: this.normalizeNullableString(data.manager_note),
      evaluator_id: evaluatorId,
      is_acknowledged: data.is_acknowledged ?? false,
      acknowledged_at: data.acknowledged_at
        ? this.parseDateTimeOrDate(data.acknowledged_at, 'acknowledged_at')
        : null,
    };
  }

  private getEffectiveValuesForUpdate(
    existing: EvaluationRecord,
    data: UpdateEvaluationDto
  ): EffectiveEvaluationValues {
    return {
      driver_id: data.driver_id === undefined
        ? existing.driver_id
        : this.normalizeRequiredNumber(data.driver_id, 'driver_id'),
      evaluation_month: data.evaluation_month === undefined
        ? existing.evaluation_month
        : this.normalizeRequiredNumber(data.evaluation_month, 'evaluation_month'),
      evaluation_year: data.evaluation_year === undefined
        ? existing.evaluation_year
        : this.normalizeRequiredNumber(data.evaluation_year, 'evaluation_year'),
      kpi_score: data.kpi_score === undefined ? this.toNumber(existing.kpi_score) : data.kpi_score,
      customer_rating: data.customer_rating === undefined
        ? this.toNumber(existing.customer_rating)
        : data.customer_rating,
      safety_score: data.safety_score === undefined ? this.toNumber(existing.safety_score) : data.safety_score,
      overall_grade: data.overall_grade === undefined
        ? existing.overall_grade
        : this.normalizeNullableString(data.overall_grade),
      manager_note: data.manager_note === undefined
        ? existing.manager_note
        : this.normalizeNullableString(data.manager_note),
      evaluator_id: data.evaluator_id === undefined ? existing.evaluator_id : data.evaluator_id,
      is_acknowledged: data.is_acknowledged ?? existing.is_acknowledged,
      acknowledged_at:
        data.acknowledged_at === undefined
          ? existing.acknowledged_at
          : data.acknowledged_at
            ? this.parseDateTimeOrDate(data.acknowledged_at, 'acknowledged_at')
            : null,
    };
  }

  private validateEvaluationValues(values: EffectiveEvaluationValues): void {
    this.validateEvaluationPeriod(values.evaluation_month, values.evaluation_year);
    this.validateScores(values.kpi_score, values.customer_rating, values.safety_score);
    this.validateGrade(values.overall_grade);
  }

  private validateEvaluationPeriod(month: number, year: number): void {
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_EVALUATION_PERIOD', 'Invalid evaluation period', [
          { field: 'evaluation_month', message: 'evaluation_month must be between 1 and 12' },
        ])
      );
    }

    if (!Number.isInteger(year) || year < 2020) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_EVALUATION_PERIOD', 'Invalid evaluation period', [
          { field: 'evaluation_year', message: 'evaluation_year must be greater than or equal to 2020' },
        ])
      );
    }
  }

  private validateScores(
    kpiScore: number | null,
    customerRating: number | null,
    safetyScore: number | null
  ): void {
    this.validateScoreField('kpi_score', kpiScore, 100);
    this.validateScoreField('customer_rating', customerRating, 5);
    this.validateScoreField('safety_score', safetyScore, 100);
  }

  private validateScoreField(field: string, value: number | null, max: number): void {
    if (value === null) {
      return;
    }

    if (!Number.isFinite(value) || value < 0 || value > max) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_EVALUATION_SCORE', 'Invalid evaluation score', [
          { field, message: `${field} must be between 0 and ${max}` },
        ])
      );
    }
  }

  private validateGrade(grade: string | null): void {
    if (grade === null) {
      return;
    }

    if (!EVALUATION_GRADES.includes(grade as (typeof EVALUATION_GRADES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_EVALUATION_GRADE', 'Invalid evaluation grade', [
          { field: 'overall_grade', message: 'overall_grade must be A, B, C, D, or F' },
        ])
      );
    }
  }

  private parseDateTimeOrDate(value: string, field: string): Date {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00.000Z`)
      : new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} is invalid` },
        ])
      );
    }

    return date;
  }

  private normalizeRequiredNumber(value: number | null | undefined, field: string): number {
    if (value === null || value === undefined) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} cannot be null` },
        ])
      );
    }

    return value;
  }

  private normalizeNullableString(value: string | null | undefined): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    const normalized = value.trim();
    return normalized || null;
  }

  private handlePrismaError(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_EVALUATION', 'Driver evaluation already exists')
      );
    }
  }

  private toEvaluationResponse(evaluation: EvaluationRecord): EvaluationResponseDto {
    return {
      id: evaluation.id,
      driver_id: evaluation.driver_id,
      evaluation_month: evaluation.evaluation_month,
      evaluation_year: evaluation.evaluation_year,
      kpi_score: this.toNumber(evaluation.kpi_score),
      customer_rating: this.toNumber(evaluation.customer_rating),
      safety_score: this.toNumber(evaluation.safety_score),
      overall_grade: evaluation.overall_grade,
      manager_note: evaluation.manager_note,
      evaluator_id: evaluation.evaluator_id,
      is_acknowledged: evaluation.is_acknowledged,
      acknowledged_at: evaluation.acknowledged_at,
      created_at: evaluation.created_at,
      updated_at: evaluation.updated_at,
    };
  }

  private toNumber(value: Prisma.Decimal | null): number | null {
    return value === null ? null : value.toNumber();
  }
}
