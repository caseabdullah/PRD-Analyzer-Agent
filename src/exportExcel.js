import ExcelJS from 'exceljs';

const GREEN = ['FFC6EFCE', 'FF006100'];
const YELLOW = ['FFFFEB9C', 'FF9C5700'];
const ORANGE = ['FFF8CBAD', 'FF833C0B'];
const RED = ['FFFFC7CE', 'FF9C0006'];
const GRAY = ['FFD9D9D9', 'FF404040'];

const COLORS = {
  good: GREEN,
  excellent: GREEN,
  'ready for development': GREEN,
  moderate: YELLOW,
  minor: YELLOW,
  'needs improvement': YELLOW,
  major: ORANGE,
  poor: RED,
  'very poor': RED,
  unreliable: RED,
  critical: RED,
  'not ready for development': RED,
  'insufficient information': GRAY,
};

const pick = (v) => COLORS[String(v ?? '').trim().toLowerCase()];
const join = (a) => (Array.isArray(a) ? a.join('; ') : a ?? '');
const line = { style: 'thin', color: { argb: 'FF999999' } };
const border = { top: line, left: line, bottom: line, right: line };

function paint(cell, c) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c[0] } };
  cell.font = { bold: true, color: { argb: c[1] } };
}

function finish(row, from, to) {
  for (let i = from; i <= to; i++) {
    const cell = row.getCell(i);
    cell.border = border;
    cell.alignment = { wrapText: true, vertical: 'top' };
  }
}

export async function downloadExcel(d) {
  const s = d.summary ?? {};
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('PRD Inspection');
  ws.columns = [24, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 34, 34, 40, 30].map((width) => ({ width }));

  const title = (text) => {
    const r = ws.addRow([text]);
    ws.mergeCells(r.number, 1, r.number, 15);
    const c = r.getCell(1);
    c.font = { bold: true, size: 13 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDDEBF7' } };
  };

  const head = (arr) => {
    const r = ws.addRow(arr);
    arr.forEach((_, i) => {
      const c = r.getCell(i + 1);
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    });
    finish(r, 1, arr.length);
  };

  const kv = (key, value, color) => {
    const text = String(value ?? '');
    const r = ws.addRow([key, text]);
    ws.mergeCells(r.number, 2, r.number, 15);
    r.getCell(1).font = { bold: true };
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
    if (color) paint(r.getCell(2), color);
    finish(r, 1, 15);
    r.height = Math.max(16, Math.ceil(text.length / 150) * 16);
  };

  const score = Number(s.prd_quality_score);
  const scoreColor = Number.isNaN(score) ? null : score >= 7 ? GREEN : score >= 5 ? YELLOW : RED;

  title('OVERALL PRD RATING');
  kv('Document', d.document_name);
  kv('PRD Quality Score', `${s.prd_quality_score} / 10`, scoreColor);
  kv('Quality Category', s.quality_category, pick(s.quality_category));
  kv('Development Readiness', s.development_readiness, pick(s.development_readiness));
  kv('Overall Judgment', s.overall_judgment, pick(s.overall_judgment));
  kv('Total Requirements', d.total_requirements);
  kv('Total Defects', d.total_defects);
  kv('Key Strengths', join(s.key_strengths));
  kv('Major Weaknesses', join(s.major_weaknesses));
  kv('Recommended Next Steps', join(s.recommended_next_steps));
  ws.addRow([]);

  title('REQUIREMENT INSPECTION');
  head([
    'Requirement ID', 'Completeness', 'Clarity', 'Unambiguity', 'Consistency', 'Testability',
    'Feasibility', 'Atomicity', 'Traceability', 'Correctness', 'Verifiability',
    'Defect Notes', 'Suggested Improvement', 'Corrected Requirement', 'Open Questions',
  ]);
  for (const r of d.requirement_inspection ?? []) {
    const row = ws.addRow([
      r.requirement_id, r.completeness, r.clarity, r.unambiguity, r.consistency, r.testability,
      r.feasibility, r.atomicity, r.traceability, r.correctness, r.verifiability,
      r.defect_notes, r.suggested_improvement, r.corrected_requirement, r.open_questions,
    ]);
    finish(row, 1, 15);
    row.getCell(1).font = { bold: true };
    for (let i = 2; i <= 11; i++) {
      const c = pick(row.getCell(i).value);
      if (c) paint(row.getCell(i), c);
    }
  }
  ws.addRow([]);

  title('DEFECT LOG');
  head(['Defect ID', 'Requirement ID', 'Criterion', 'Defect Type', 'Severity', 'Evidence', 'Explanation', 'Suggested Fix']);
  for (const x of d.defect_log ?? []) {
    const row = ws.addRow([x.defect_id, x.requirement_id, x.criterion, x.defect_type, x.severity, x.evidence, x.explanation, x.suggested_fix]);
    finish(row, 1, 8);
    const c = pick(x.severity);
    if (c) paint(row.getCell(5), c);
  }
  ws.addRow([]);

  title('DOCUMENT-LEVEL ISSUES');
  head(['Issue ID', 'Issue', 'Category', 'Severity', 'Explanation', 'Suggested Fix']);
  for (const x of d.document_level_issues ?? []) {
    const row = ws.addRow([x.issue_id, x.issue, x.category, x.severity, x.explanation, x.suggested_fix]);
    finish(row, 1, 6);
    const c = pick(x.severity);
    if (c) paint(row.getCell(4), c);
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'PRD_Inspection.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}
