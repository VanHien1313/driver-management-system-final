import { Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import PDFDocument from 'pdfkit';

export type MyPayslipPdfItem = {
  item_type: string;
  description: string | null;
  amount: number;
  is_deduction: boolean;
};

export type MyPayslipPdfData = {
  driver: {
    driver_code: string;
    full_name: string;
  };
  period: {
    year: number;
    month: number;
    period_name: string;
    start_date: string;
    end_date: string;
  };
  payroll: {
    id: number;
    status: string;
    base_salary: number;
    trip_count: number;
    overtime_pay: number;
    allowance_total: number;
    bonus_total: number;
    penalty_total: number;
    insurance_amount: number;
    tax_amount: number;
    gross_salary: number | null;
    net_salary: number;
    paid_at: Date | null;
  };
  items: MyPayslipPdfItem[];
};

export type MyPayslipPdfFile = {
  filename: string;
  buffer: Buffer;
};

const PDF_MARGIN = 42;
const ROW_HEIGHT = 20;

@Injectable()
export class MePayslipPdfService {
  async buildPayslip(data: MyPayslipPdfData): Promise<MyPayslipPdfFile> {
    return {
      filename: this.buildFilename(data.period.year, data.period.month),
      buffer: await this.buildPdf(data),
    };
  }

  private buildPdf(data: MyPayslipPdfData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const doc = new PDFDocument({
        size: 'A4',
        margin: PDF_MARGIN,
        info: {
          Title: `Payslip ${data.period.period_name}`,
          Author: 'Driver Management System',
        },
      });
      const fonts = this.configureFonts(doc);

      doc.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      this.renderHeader(doc, fonts, data);
      this.renderDriverAndPeriod(doc, fonts, data);
      this.renderAmounts(doc, fonts, data);
      this.renderItems(doc, fonts, data.items);
      this.renderFooter(doc, fonts);

      doc.end();
    });
  }

  private renderHeader(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    data: MyPayslipPdfData
  ): void {
    doc.font(fonts.bold).fontSize(16).fillColor('#111827').text('Driver Management System');
    doc.moveDown(0.35);
    doc.font(fonts.bold).fontSize(20).fillColor('#111827').text('Payslip / Phiếu lương');
    doc.moveDown(0.25);
    doc.font(fonts.regular).fontSize(10).fillColor('#4B5563')
      .text(`Period: ${data.period.period_name}`);
    doc.moveDown(0.8);
  }

  private renderDriverAndPeriod(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    data: MyPayslipPdfData
  ): void {
    this.renderSectionTitle(doc, fonts, 'Driver and Period');
    this.renderPairs(doc, fonts, [
      ['Driver Name', data.driver.full_name],
      ['Driver Code', data.driver.driver_code],
      ['Period', data.period.period_name],
      ['Date Range', `${data.period.start_date} - ${data.period.end_date}`],
      ['Status', data.payroll.status],
      ['Paid Date', this.formatDate(data.payroll.paid_at)],
    ]);
  }

  private renderAmounts(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    data: MyPayslipPdfData
  ): void {
    this.renderSectionTitle(doc, fonts, 'Payroll Summary');
    this.renderPairs(doc, fonts, [
      ['Base Salary', this.formatCurrency(data.payroll.base_salary)],
      ['Trip Count', data.payroll.trip_count],
      ['Overtime Amount', this.formatCurrency(data.payroll.overtime_pay)],
      ['Allowances', this.formatCurrency(data.payroll.allowance_total)],
      ['Bonuses', this.formatCurrency(data.payroll.bonus_total)],
      ['Penalties', this.formatCurrency(data.payroll.penalty_total)],
      ['Insurance', this.formatCurrency(data.payroll.insurance_amount)],
      ['Tax', this.formatCurrency(data.payroll.tax_amount)],
      ['Gross Salary', this.formatCurrency(data.payroll.gross_salary)],
      ['Net Salary', this.formatCurrency(data.payroll.net_salary)],
    ]);
  }

  private renderItems(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    items: MyPayslipPdfItem[]
  ): void {
    this.renderSectionTitle(doc, fonts, 'Payroll Items');

    const startX = doc.page.margins.left;
    const widths = [90, 245, 95, 80];
    const headers = ['Type', 'Description', 'Amount', 'Deduction'];
    let y = doc.y + 4;

    y = this.ensureSpace(doc, y, ROW_HEIGHT * 2);
    this.drawTableRow(doc, fonts, startX, y, widths, headers, true);
    y += ROW_HEIGHT;

    if (items.length === 0) {
      this.drawTableRow(doc, fonts, startX, y, widths, ['-', 'No payroll items', '-', '-']);
      doc.y = y + ROW_HEIGHT + 10;
      return;
    }

    items.forEach((item) => {
      y = this.ensureSpace(doc, y, ROW_HEIGHT);
      this.drawTableRow(doc, fonts, startX, y, widths, [
        item.item_type,
        item.description ?? '-',
        this.formatCurrency(item.amount),
        item.is_deduction ? 'Yes' : 'No',
      ]);
      y += ROW_HEIGHT;
    });

    doc.y = y + 10;
  }

  private renderFooter(doc: PDFKit.PDFDocument, fonts: { regular: string; bold: string }): void {
    doc.moveDown(0.5);
    doc.font(fonts.regular).fontSize(8).fillColor('#6B7280')
      .text(`Generated At: ${new Date().toISOString()}`);
  }

  private renderSectionTitle(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    title: string
  ): void {
    doc.moveDown(0.4);
    doc.font(fonts.bold).fontSize(12).fillColor('#111827').text(title);
    doc.moveDown(0.3);
  }

  private renderPairs(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    pairs: Array<[string, unknown]>
  ): void {
    const startX = doc.page.margins.left;
    const columnWidth = (doc.page.width - doc.page.margins.left - doc.page.margins.right) / 2;
    const lineHeight = 17;
    let y = doc.y;

    pairs.forEach(([label, value], index) => {
      if (index > 0 && index % 2 === 0) {
        y += lineHeight;
      }
      y = this.ensureSpace(doc, y, lineHeight);
      const x = startX + (index % 2) * columnWidth;
      doc.font(fonts.bold).fontSize(9).fillColor('#4B5563')
        .text(`${label}:`, x, y, { width: 105, lineBreak: false });
      doc.font(fonts.regular).fontSize(9).fillColor('#111827')
        .text(this.formatValue(value), x + 110, y, {
          width: columnWidth - 115,
          lineBreak: false,
          ellipsis: true,
        });
    });

    doc.y = y + lineHeight + 6;
  }

  private drawTableRow(
    doc: PDFKit.PDFDocument,
    fonts: { regular: string; bold: string },
    startX: number,
    y: number,
    widths: number[],
    values: string[],
    header = false
  ): void {
    let x = startX;
    values.forEach((value, index) => {
      if (header) {
        doc.save().fillColor('#E5E7EB').rect(x, y, widths[index], ROW_HEIGHT).fill().restore();
      }
      doc.rect(x, y, widths[index], ROW_HEIGHT).strokeColor('#D1D5DB').stroke();
      doc.font(header ? fonts.bold : fonts.regular).fontSize(8).fillColor('#111827')
        .text(value, x + 4, y + 6, {
          width: widths[index] - 8,
          lineBreak: false,
          ellipsis: true,
        });
      x += widths[index];
    });
  }

  private ensureSpace(doc: PDFKit.PDFDocument, y: number, height: number): number {
    if (y + height > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      return doc.page.margins.top;
    }
    return y;
  }

  private configureFonts(doc: PDFKit.PDFDocument): { regular: string; bold: string } {
    const fontPairs = [
      {
        regular: join(process.cwd(), 'assets', 'fonts', 'NotoSans-Regular.ttf'),
        bold: join(process.cwd(), 'assets', 'fonts', 'NotoSans-Bold.ttf'),
      },
      {
        regular: 'C:\\Windows\\Fonts\\arial.ttf',
        bold: 'C:\\Windows\\Fonts\\arialbd.ttf',
      },
    ];
    const fonts = fontPairs.find((pair) => existsSync(pair.regular) && existsSync(pair.bold));
    if (fonts) {
      doc.registerFont('PayslipRegular', fonts.regular);
      doc.registerFont('PayslipBold', fonts.bold);
      return { regular: 'PayslipRegular', bold: 'PayslipBold' };
    }

    return { regular: 'Helvetica', bold: 'Helvetica-Bold' };
  }

  private buildFilename(year: number, month: number): string {
    return `payslip-${year}-${String(month).padStart(2, '0')}.pdf`;
  }

  private formatCurrency(value: number | null): string {
    if (value === null || value === undefined) {
      return '-';
    }

    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(value);
  }

  private formatDate(value: Date | null): string {
    return value ? value.toISOString().slice(0, 10) : '-';
  }

  private formatValue(value: unknown): string {
    if (value === null || value === undefined || value === '') {
      return '-';
    }
    return String(value);
  }
}
