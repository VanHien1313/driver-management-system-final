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
import { TrainingResultQueryDto } from './dto/training-result-query.dto';
import { CreateTrainingResultDto } from './dto/create-training-result.dto';
import { UpdateTrainingResultDto } from './dto/update-training-result.dto';
import { TrainingResultResponseDto } from './dto/training-result-response.dto';

const TRAINING_RESULTS = ['pending', 'pass', 'fail'] as const;

type TrainingResultRecord = {
  id: number;
  driver_id: number;
  course_id: number;
  attempt_number: number;
  score: Prisma.Decimal | null;
  result: string;
  completed_at: Date | null;
  certificate_number: string | null;
  created_at: Date | null;
  created_by: number | null;
};

type CourseRecord = {
  id: number;
  max_score: Prisma.Decimal;
};

type EffectiveTrainingResultValues = {
  driver_id: number;
  course_id: number;
  attempt_number: number;
  score: number | null;
  completed_at: Date | null;
  certificate_number: string | null;
};

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService) {}

  async listResults(query: TrainingResultQueryDto): Promise<TrainingResultResponseDto[]> {
    const where: Prisma.resultsWhereInput = { is_deleted: false };

    if (query.driver_id !== undefined) {
      where.driver_id = query.driver_id;
    }

    if (query.course_id !== undefined) {
      where.course_id = query.course_id;
    }

    if (query.result) {
      this.validateResultValue(query.result);
      where.result = query.result;
    }

    const results = await this.prisma.results.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return results.map((result) => this.toTrainingResultResponse(result));
  }

  async getResult(id: number): Promise<TrainingResultResponseDto> {
    const result = await this.findResultOrThrow(id);
    return this.toTrainingResultResponse(result);
  }

  async createResult(data: CreateTrainingResultDto, userId: number): Promise<TrainingResultResponseDto> {
    await this.ensureDriverExists(data.driver_id);
    const course = await this.ensureCourseExists(data.course_id);

    const effective = this.getEffectiveValuesForCreate(data);
    this.validateScore(effective.score, course);
    await this.checkDuplicateResult(effective.driver_id, effective.course_id, effective.attempt_number);

    try {
      const createdId = await this.prisma.$transaction(async (tx) => {
        const created = await tx.results.create({
          data: {
            driver_id: effective.driver_id,
            course_id: effective.course_id,
            attempt_number: effective.attempt_number,
            score: null,
            result: 'pending',
            completed_at: effective.score === null ? effective.completed_at : null,
            certificate_number: effective.score === null ? effective.certificate_number : null,
            created_by: userId,
          },
        });

        if (effective.score !== null) {
          await tx.results.update({
            where: { id: created.id },
            data: {
              score: effective.score,
              completed_at: effective.completed_at,
              certificate_number: effective.certificate_number,
            },
          });
        }

        return created.id;
      });

      const refreshed = await this.findResultOrThrow(createdId);
      return this.toTrainingResultResponse(refreshed);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async updateResult(id: number, data: UpdateTrainingResultDto, _userId: number): Promise<TrainingResultResponseDto> {
    const existing = await this.findResultOrThrow(id);
    const effective = this.getEffectiveValuesForUpdate(existing, data);

    if (data.driver_id !== undefined) {
      await this.ensureDriverExists(effective.driver_id);
    }

    const course = data.course_id !== undefined
      ? await this.ensureCourseExists(effective.course_id)
      : await this.ensureCourseExists(existing.course_id);

    this.validateScore(effective.score, course);

    if (
      data.driver_id !== undefined ||
      data.course_id !== undefined ||
      data.attempt_number !== undefined
    ) {
      await this.checkDuplicateResult(
        effective.driver_id,
        effective.course_id,
        effective.attempt_number,
        id
      );
    }

    try {
      await this.prisma.results.update({
        where: { id },
        data: {
          driver_id: data.driver_id === undefined ? undefined : effective.driver_id,
          course_id: data.course_id === undefined ? undefined : effective.course_id,
          attempt_number: data.attempt_number === undefined ? undefined : effective.attempt_number,
          score: data.score === undefined ? undefined : effective.score,
          result: data.score === null ? 'pending' : undefined,
          completed_at: data.completed_at === undefined ? undefined : effective.completed_at,
          certificate_number: data.certificate_number === undefined ? undefined : effective.certificate_number,
        },
      });

      const refreshed = await this.findResultOrThrow(id);
      return this.toTrainingResultResponse(refreshed);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async softDeleteResult(id: number, _userId: number): Promise<void> {
    await this.findResultOrThrow(id);

    await this.prisma.results.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }

  private async findResultOrThrow(id: number): Promise<TrainingResultRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const result = await this.prisma.results.findFirst({
      where: { id, is_deleted: false },
    });

    if (!result) {
      throw new NotFoundException(
        buildErrorResponse('TRAINING_RESULT_NOT_FOUND', 'Training result not found')
      );
    }

    return result;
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

  private async ensureCourseExists(courseId: number): Promise<CourseRecord> {
    if (!Number.isInteger(courseId) || courseId <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'course_id', message: 'course_id must be a positive integer' },
        ])
      );
    }

    const course = await this.prisma.courses.findFirst({
      where: { id: courseId, is_deleted: false },
    });

    if (!course) {
      throw new NotFoundException(
        buildErrorResponse('COURSE_NOT_FOUND', 'Training course not found')
      );
    }

    return course;
  }

  private async checkDuplicateResult(
    driverId: number,
    courseId: number,
    attemptNumber: number,
    excludeId?: number
  ): Promise<void> {
    const existing = await this.prisma.results.findFirst({
      where: {
        driver_id: driverId,
        course_id: courseId,
        attempt_number: attemptNumber,
        is_deleted: false,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_TRAINING_RESULT', 'Training result already exists')
      );
    }
  }

  private getEffectiveValuesForCreate(data: CreateTrainingResultDto): EffectiveTrainingResultValues {
    return {
      driver_id: data.driver_id,
      course_id: data.course_id,
      attempt_number: data.attempt_number ?? 1,
      score: data.score ?? null,
      completed_at: data.completed_at ? this.parseDateOnly(data.completed_at, 'completed_at') : null,
      certificate_number: this.normalizeNullableString(data.certificate_number),
    };
  }

  private getEffectiveValuesForUpdate(
    existing: TrainingResultRecord,
    data: UpdateTrainingResultDto
  ): EffectiveTrainingResultValues {
    return {
      driver_id: data.driver_id === undefined
        ? existing.driver_id
        : this.normalizeRequiredNumber(data.driver_id, 'driver_id'),
      course_id: data.course_id === undefined
        ? existing.course_id
        : this.normalizeRequiredNumber(data.course_id, 'course_id'),
      attempt_number: data.attempt_number === undefined
        ? existing.attempt_number
        : this.normalizeRequiredNumber(data.attempt_number, 'attempt_number'),
      score: data.score === undefined ? this.toNumber(existing.score) : data.score,
      completed_at:
        data.completed_at === undefined
          ? existing.completed_at
          : data.completed_at
            ? this.parseDateOnly(data.completed_at, 'completed_at')
            : null,
      certificate_number:
        data.certificate_number === undefined
          ? existing.certificate_number
          : this.normalizeNullableString(data.certificate_number),
    };
  }

  private validateScore(score: number | null, course: CourseRecord): void {
    if (score === null) {
      return;
    }

    if (!Number.isFinite(score) || score < 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_TRAINING_SCORE', 'Invalid training score', [
          { field: 'score', message: 'score must be greater than or equal to 0' },
        ])
      );
    }

    if (score > course.max_score.toNumber()) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_TRAINING_SCORE', 'Invalid training score', [
          { field: 'score', message: 'score must be less than or equal to course max_score' },
        ])
      );
    }
  }

  private validateResultValue(result: string): void {
    if (!TRAINING_RESULTS.includes(result as (typeof TRAINING_RESULTS)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'result', message: 'result must be pending, pass, or fail' },
        ])
      );
    }
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} must use YYYY-MM-DD format` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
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
        buildErrorResponse('DUPLICATE_TRAINING_RESULT', 'Training result already exists')
      );
    }
  }

  private toTrainingResultResponse(result: TrainingResultRecord): TrainingResultResponseDto {
    return {
      id: result.id,
      driver_id: result.driver_id,
      course_id: result.course_id,
      attempt_number: result.attempt_number,
      score: this.toNumber(result.score),
      result: result.result,
      completed_at: this.toDateOnly(result.completed_at),
      certificate_number: result.certificate_number,
      created_at: result.created_at,
      created_by: result.created_by,
    };
  }

  private toDateOnly(value: Date | null): string | null {
    return value ? value.toISOString().slice(0, 10) : null;
  }

  private toNumber(value: Prisma.Decimal | null): number | null {
    return value === null ? null : value.toNumber();
  }
}
