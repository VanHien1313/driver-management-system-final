export type DriverAssignmentDriverSummaryDto = {
  id: number;
  driver_code: string;
  full_name: string;
};

export type DriverAssignmentShiftSummaryDto = {
  id: number;
  shift_code: string;
  shift_name: string;
};

export class DriverAssignmentResponseDto {
  id: number;
  driver: DriverAssignmentDriverSummaryDto;
  shift: DriverAssignmentShiftSummaryDto;
  start_datetime: Date;
  end_datetime: Date;
  assignment_type: string;
  status: string;
  location: string | null;
  task_description: string | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date | null;
}
