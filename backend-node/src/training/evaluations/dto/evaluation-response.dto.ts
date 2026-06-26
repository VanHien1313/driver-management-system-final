export class EvaluationResponseDto {
  id: number;
  driver_id: number;
  evaluation_month: number;
  evaluation_year: number;
  kpi_score?: number | null;
  customer_rating?: number | null;
  safety_score?: number | null;
  overall_grade?: string | null;
  manager_note?: string | null;
  evaluator_id?: number | null;
  is_acknowledged: boolean;
  acknowledged_at?: Date | null;
  created_at?: Date | null;
  updated_at?: Date | null;
}
