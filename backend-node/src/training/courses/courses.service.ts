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
import { TrainingCourseQueryDto } from './dto/training-course-query.dto';
import { CreateTrainingCourseDto } from './dto/create-training-course.dto';
import { UpdateTrainingCourseDto } from './dto/update-training-course.dto';
import { TrainingCourseResponseDto } from './dto/training-course-response.dto';

const COURSE_STATUSES = ['scheduled', 'ongoing', 'completed', 'cancelled'] as const;

type CourseRecord = {
  id: number;
  course_code: string;
  course_name: string;
  description: string | null;
  instructor: string | null;
  max_score: Prisma.Decimal;
  pass_score: Prisma.Decimal;
  is_mandatory: boolean;
  start_date: Date | null;
  end_date: Date | null;
  status: string;
  created_at: Date | null;
  created_by: number | null;
};

type EffectiveCourseValues = {
  course_code: string;
  course_name: string;
  instructor: string | null;
  max_score: number;
  pass_score: number;
  start_date: Date | null;
  end_date: Date | null;
  status: string;
};

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  async listCourses(query: TrainingCourseQueryDto): Promise<TrainingCourseResponseDto[]> {
    const where: Prisma.coursesWhereInput = { is_deleted: false };

    if (query.status) {
      where.status = query.status;
    }

    if (query.is_mandatory !== undefined) {
      where.is_mandatory = query.is_mandatory;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { course_code: { contains: search } },
        { course_name: { contains: search } },
        { instructor: { contains: search } },
      ];
    }

    const courses = await this.prisma.courses.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip: query.skip ?? 0,
      take: query.limit ?? 50,
    });

    return courses.map((course) => this.toCourseResponse(course));
  }

  async getCourse(id: number): Promise<TrainingCourseResponseDto> {
    const course = await this.findCourseOrThrow(id);
    return this.toCourseResponse(course);
  }

  async createCourse(data: CreateTrainingCourseDto, userId: number): Promise<TrainingCourseResponseDto> {
    const effective = this.getEffectiveValuesForCreate(data);
    this.validateCourseValues(effective);
    await this.checkDuplicateCourse(effective.course_code);

    try {
      const course = await this.prisma.courses.create({
        data: {
          course_code: effective.course_code,
          course_name: effective.course_name,
          description: data.description ?? null,
          instructor: effective.instructor,
          max_score: effective.max_score,
          pass_score: effective.pass_score,
          is_mandatory: data.is_mandatory ?? false,
          start_date: effective.start_date,
          end_date: effective.end_date,
          status: effective.status,
          created_by: userId,
        },
      });

      return this.toCourseResponse(course);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async updateCourse(id: number, data: UpdateTrainingCourseDto, _userId: number): Promise<TrainingCourseResponseDto> {
    const existing = await this.findCourseOrThrow(id);
    const effective = this.getEffectiveValuesForUpdate(existing, data);
    this.validateCourseValues(effective);

    if (data.course_code !== undefined && data.course_code !== null) {
      await this.checkDuplicateCourse(effective.course_code, id);
    }

    try {
      const updated = await this.prisma.courses.update({
        where: { id },
        data: {
          course_code: data.course_code === undefined ? undefined : effective.course_code,
          course_name: data.course_name === undefined ? undefined : effective.course_name,
          description: data.description === undefined ? undefined : data.description,
          instructor: data.instructor === undefined ? undefined : effective.instructor,
          max_score: data.max_score === undefined ? undefined : effective.max_score,
          pass_score: data.pass_score === undefined ? undefined : effective.pass_score,
          is_mandatory: data.is_mandatory ?? undefined,
          start_date: data.start_date === undefined ? undefined : effective.start_date,
          end_date: data.end_date === undefined ? undefined : effective.end_date,
          status: data.status === undefined ? undefined : effective.status,
        },
      });

      return this.toCourseResponse(updated);
    } catch (error) {
      this.handlePrismaError(error);
      throw error;
    }
  }

  async softDeleteCourse(id: number, _userId: number): Promise<void> {
    await this.findCourseOrThrow(id);

    await this.prisma.courses.update({
      where: { id },
      data: {
        is_deleted: true,
        deleted_at: new Date(),
      },
    });
  }

  private async findCourseOrThrow(id: number): Promise<CourseRecord> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'id', message: 'id must be a positive integer' },
        ])
      );
    }

    const course = await this.prisma.courses.findFirst({
      where: { id, is_deleted: false },
    });

    if (!course) {
      throw new NotFoundException(
        buildErrorResponse('COURSE_NOT_FOUND', 'Training course not found')
      );
    }

    return course;
  }

  private async checkDuplicateCourse(courseCode: string, excludeId?: number): Promise<void> {
    const existing = await this.prisma.courses.findFirst({
      where: {
        course_code: courseCode,
        is_deleted: false,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });

    if (existing) {
      throw new ConflictException(
        buildErrorResponse('DUPLICATE_COURSE', 'Training course code already exists')
      );
    }
  }

  private getEffectiveValuesForCreate(data: CreateTrainingCourseDto): EffectiveCourseValues {
    return {
      course_code: this.normalizeRequiredString(data.course_code, 'course_code'),
      course_name: this.normalizeRequiredString(data.course_name, 'course_name'),
      instructor: this.normalizeNullableString(data.instructor),
      max_score: data.max_score ?? 100,
      pass_score: data.pass_score ?? 60,
      start_date: data.start_date ? this.parseDateOnly(data.start_date, 'start_date') : null,
      end_date: data.end_date ? this.parseDateOnly(data.end_date, 'end_date') : null,
      status: data.status ?? 'scheduled',
    };
  }

  private getEffectiveValuesForUpdate(
    existing: CourseRecord,
    data: UpdateTrainingCourseDto
  ): EffectiveCourseValues {
    return {
      course_code:
        data.course_code === undefined
          ? existing.course_code
          : this.normalizeRequiredString(data.course_code, 'course_code'),
      course_name:
        data.course_name === undefined
          ? existing.course_name
          : this.normalizeRequiredString(data.course_name, 'course_name'),
      instructor:
        data.instructor === undefined
          ? existing.instructor
          : this.normalizeNullableString(data.instructor),
      max_score: data.max_score ?? existing.max_score.toNumber(),
      pass_score: data.pass_score ?? existing.pass_score.toNumber(),
      start_date:
        data.start_date === undefined
          ? existing.start_date
          : data.start_date
            ? this.parseDateOnly(data.start_date, 'start_date')
            : null,
      end_date:
        data.end_date === undefined
          ? existing.end_date
          : data.end_date
            ? this.parseDateOnly(data.end_date, 'end_date')
            : null,
      status:
        data.status === undefined
          ? existing.status
          : this.normalizeRequiredString(data.status, 'status'),
    };
  }

  private validateCourseValues(values: EffectiveCourseValues): void {
    if (values.course_code.length > 30) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'course_code', message: 'course_code must be at most 30 characters' },
        ])
      );
    }

    if (values.course_name.length > 150) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'course_name', message: 'course_name must be at most 150 characters' },
        ])
      );
    }

    if (values.instructor && values.instructor.length > 100) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field: 'instructor', message: 'instructor must be at most 100 characters' },
        ])
      );
    }

    this.validateScoreRange(values.max_score, values.pass_score);
    this.validateDateRange(values.start_date, values.end_date);
    this.validateStatus(values.status);
  }

  private validateScoreRange(maxScore: number, passScore: number): void {
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_SCORE', 'Invalid course score', [
          { field: 'max_score', message: 'max_score must be greater than 0' },
        ])
      );
    }

    if (!Number.isFinite(passScore) || passScore < 0) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_SCORE', 'Invalid course score', [
          { field: 'pass_score', message: 'pass_score must be greater than or equal to 0' },
        ])
      );
    }

    if (passScore > maxScore) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_SCORE', 'Invalid course score', [
          { field: 'pass_score', message: 'pass_score must be less than or equal to max_score' },
        ])
      );
    }
  }

  private validateDateRange(startDate: Date | null, endDate: Date | null): void {
    if (startDate && endDate && endDate < startDate) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_DATE_RANGE', 'Invalid course date range', [
          { field: 'end_date', message: 'end_date must be greater than or equal to start_date' },
        ])
      );
    }
  }

  private validateStatus(status: string): void {
    if (!COURSE_STATUSES.includes(status as (typeof COURSE_STATUSES)[number])) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_STATUS', 'Invalid training course status', [
          { field: 'status', message: 'status must be scheduled, ongoing, completed, or cancelled' },
        ])
      );
    }
  }

  private parseDateOnly(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_DATE_RANGE', 'Invalid course date', [
          { field, message: `${field} must use YYYY-MM-DD format` },
        ])
      );
    }

    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new UnprocessableEntityException(
        buildErrorResponse('INVALID_COURSE_DATE_RANGE', 'Invalid course date', [
          { field, message: `${field} is invalid` },
        ])
      );
    }

    return date;
  }

  private normalizeRequiredString(value: string | null | undefined, field: string): string {
    if (value === null || value === undefined) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} cannot be null` },
        ])
      );
    }

    const normalized = value.trim();
    if (!normalized) {
      throw new UnprocessableEntityException(
        buildErrorResponse('VALIDATION_ERROR', 'Invalid request data', [
          { field, message: `${field} is required` },
        ])
      );
    }

    return normalized;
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
        buildErrorResponse('DUPLICATE_COURSE', 'Training course code already exists')
      );
    }
  }

  private toCourseResponse(course: CourseRecord): TrainingCourseResponseDto {
    return {
      id: course.id,
      course_code: course.course_code,
      course_name: course.course_name,
      description: course.description,
      instructor: course.instructor,
      max_score: this.toNumber(course.max_score),
      pass_score: this.toNumber(course.pass_score),
      is_mandatory: course.is_mandatory,
      start_date: this.toDateOnly(course.start_date),
      end_date: this.toDateOnly(course.end_date),
      status: course.status,
      created_at: course.created_at,
      created_by: course.created_by,
    };
  }

  private toDateOnly(value: Date | null): string | null {
    return value ? value.toISOString().slice(0, 10) : null;
  }

  private toNumber(value: Prisma.Decimal): number {
    return value.toNumber();
  }
}
