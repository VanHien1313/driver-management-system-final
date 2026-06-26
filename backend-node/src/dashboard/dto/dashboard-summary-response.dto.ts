export class DashboardPeriodResponseDto {
  year: number;
  month: number;
  start_date: string;
  end_date: string;
}

export class DashboardDriversResponseDto {
  total: number;
  active: number;
  probation: number;
  suspended: number;
  terminated: number;
}

export class DashboardAttendanceResponseDto {
  records: number;
  present: number;
  absent: number;
  leave: number;
  holiday: number;
  half_day: number;
  overtime_hours: number;
  trip_count: number;
}

export class DashboardPayrollResponseDto {
  total: number;
  draft: number;
  pending: number;
  approved: number;
  paid: number;
  rejected: number;
  gross_salary: number;
  net_salary: number;
  paid_net_salary: number;
}

export class DashboardViolationsResponseDto {
  total: number;
  open: number;
  resolved: number;
  appealed: number;
  dismissed: number;
  penalty_amount: number;
}

export class DashboardTrainingResponseDto {
  courses_total: number;
  scheduled_courses: number;
  ongoing_courses: number;
  completed_courses: number;
  cancelled_courses: number;
  results_created_in_period: number;
  pending: number;
  pass: number;
  fail: number;
  pass_rate: number;
}

export class DashboardEvaluationGradesResponseDto {
  A: number;
  B: number;
  C: number;
  D: number;
  F: number;
}

export class DashboardEvaluationsResponseDto {
  total: number;
  average_kpi_score: number;
  average_customer_rating: number;
  average_safety_score: number;
  grades: DashboardEvaluationGradesResponseDto;
}

export class DashboardLeaveResponseDto {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  leave_days_total: number;
}

export class DashboardSummaryResponseDto {
  period: DashboardPeriodResponseDto;
  drivers: DashboardDriversResponseDto;
  attendance: DashboardAttendanceResponseDto;
  payroll: DashboardPayrollResponseDto;
  violations: DashboardViolationsResponseDto;
  training: DashboardTrainingResponseDto;
  evaluations: DashboardEvaluationsResponseDto;
  leave: DashboardLeaveResponseDto;
}
