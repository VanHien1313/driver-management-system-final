export class TrainingResultResponseDto {
  id: number;
  driver_id: number;
  course_id: number;
  attempt_number: number;
  score?: number | null;
  result: string;
  completed_at?: string | null;
  certificate_number?: string | null;
  created_at?: Date | null;
  created_by?: number | null;
}
