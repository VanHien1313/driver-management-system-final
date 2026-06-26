export class ReportMetaDto {
  report_type: string;
  filters: Record<string, unknown>;
  skip: number;
  limit: number;
  total: number;
}

export class ReportResponseDto<TSummary, TRow> {
  meta: ReportMetaDto;
  summary: TSummary;
  rows: TRow[];
}
