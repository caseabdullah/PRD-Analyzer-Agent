import { useState } from 'react';
import { inspectPrd } from './api.js';
import { downloadExcel } from './exportExcel.js';
import './App.css';

const cls = (v) => 'r-' + String(v ?? '').trim().toLowerCase().replace(/\s+/g, '-');
const list = (a) => (Array.isArray(a) ? a : a ? [a] : []);

const CRITERIA = [
  ['completeness', 'Completeness'],
  ['clarity', 'Clarity'],
  ['unambiguity', 'Unambiguity'],
  ['consistency', 'Consistency'],
  ['testability', 'Testability'],
  ['feasibility', 'Feasibility'],
  ['atomicity', 'Atomicity'],
  ['traceability', 'Traceability'],
  ['correctness', 'Correctness'],
  ['verifiability', 'Verifiability'],
];

function scoreClass(score) {
  const n = Number(score);
  if (Number.isNaN(n)) return '';
  return n >= 7 ? 'r-good' : n >= 5 ? 'r-moderate' : 'r-poor';
}

function Badge({ value }) {
  return <span className={`badge ${cls(value)}`}>{value}</span>;
}

export default function App() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

async function run(e) {
  e.preventDefault();
  if (!file) return;

  setStatus('loading');
  setError('');
  setResult(null);

  try {
    const response = await inspectPrd(file);

    console.log("Webhook Response:", response);

    const payload = Array.isArray(response)
      ? response[0]?.output
      : response?.output ?? response;

    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid response received from n8n.');
    }

    setResult(payload);
    setStatus('done');

  } catch (err) {
    console.error(err);
    setError(err.message || 'Something went wrong.');
    setStatus('error');
  }
}

  const s = result?.summary ?? {};

  return (
    <div className="page">
      <header className="top">
        <h1>SpecGuard Inspection</h1>
        <p>Upload a PRD, SRS or vision document and get a requirement quality report.</p>
      </header>

      <form className="card upload" onSubmit={run}>
        <label className="drop">
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt,.md"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <span>{file ? file.name : 'Choose a document'}</span>
        </label>
        <button type="submit" disabled={!file || status === 'loading'}>
          {status === 'loading' ? 'Analyzing…' : 'Inspect document'}
        </button>
      </form>

      {status === 'loading' && (
        <div className="card note">
          <div className="spinner" />
          Analyzing your document. This can take a minute or two.
        </div>
      )}

      {status === 'error' && <div className="card error">{error}</div>}

      {result && (
        <>
          <section className="card">
            <div className="row-between">
              <h2>{result.document_name || 'Overall PRD rating'}</h2>
              <button type="button" className="secondary" onClick={() => downloadExcel(result)}>
                Download Excel
              </button>
            </div>
            <div className="stats">
              <div className={`stat big ${scoreClass(s.prd_quality_score)}`}>
                <span className="label">Quality score</span>
                <strong>{s.prd_quality_score} / 10</strong>
              </div>
              <div className={`stat ${cls(s.quality_category)}`}>
                <span className="label">Category</span>
                <strong>{s.quality_category}</strong>
              </div>
              <div className={`stat ${cls(s.development_readiness)}`}>
                <span className="label">Readiness</span>
                <strong>{s.development_readiness}</strong>
              </div>
              <div className={`stat ${cls(s.overall_judgment)}`}>
                <span className="label">Judgment</span>
                <strong>{s.overall_judgment}</strong>
              </div>
              <div className="stat">
                <span className="label">Requirements</span>
                <strong>{result.total_requirements}</strong>
              </div>
              <div className="stat">
                <span className="label">Defects</span>
                <strong>{result.total_defects}</strong>
              </div>
            </div>
            <div className="three">
              <div>
                <h3>Key strengths</h3>
                <ul>{list(s.key_strengths).map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <h3>Major weaknesses</h3>
                <ul>{list(s.major_weaknesses).map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
              <div>
                <h3>Next steps</h3>
                <ul>{list(s.recommended_next_steps).map((x, i) => <li key={i}>{x}</li>)}</ul>
              </div>
            </div>
          </section>

          <section className="card">
            <h2>Requirement inspection</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    {CRITERIA.map(([, label]) => <th key={label}>{label}</th>)}
                    <th>Defect notes</th>
                    <th>Suggested improvement</th>
                    <th>Corrected requirement</th>
                    <th>Open questions</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.requirement_inspection ?? []).map((r, i) => (
                    <tr key={i}>
                      <td className="id">{r.requirement_id}</td>
                      {CRITERIA.map(([key]) => (
                        <td key={key} className={`rate ${cls(r[key])}`}>{r[key]}</td>
                      ))}
                      <td>{r.defect_notes}</td>
                      <td>{r.suggested_improvement}</td>
                      <td>{r.corrected_requirement}</td>
                      <td>{r.open_questions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Defect log</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th><th>Requirement</th><th>Criterion</th><th>Type</th>
                    <th>Severity</th><th>Evidence</th><th>Explanation</th><th>Suggested fix</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.defect_log ?? []).map((x, i) => (
                    <tr key={i}>
                      <td className="id">{x.defect_id}</td>
                      <td>{x.requirement_id}</td>
                      <td>{x.criterion}</td>
                      <td>{x.defect_type}</td>
                      <td className={`rate ${cls(x.severity)}`}>{x.severity}</td>
                      <td>{x.evidence}</td>
                      <td>{x.explanation}</td>
                      <td>{x.suggested_fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2>Document-level issues</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th><th>Issue</th><th>Category</th><th>Severity</th>
                    <th>Explanation</th><th>Suggested fix</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.document_level_issues ?? []).map((x, i) => (
                    <tr key={i}>
                      <td className="id">{x.issue_id}</td>
                      <td>{x.issue}</td>
                      <td>{x.category}</td>
                      <td className={`rate ${cls(x.severity)}`}>{x.severity}</td>
                      <td>{x.explanation}</td>
                      <td>{x.suggested_fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
