export class TrainingCourseResponseDto {
  id: number;
  course_code: string;
  course_name: string;
  description?: string | null;
  instructor?: string | null;
  max_score: number;
  pass_score: number;
  is_mandatory: boolean;
  start_date?: string | null;
  end_date?: string | null;
  status: string;
  created_at?: Date | null;
  created_by?: number | null;
}
