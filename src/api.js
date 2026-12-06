const WEBHOOK_URL = import.meta.env.VITE_WEBHOOK_URL;

function normalize(json) {
  let out = Array.isArray(json) ? json[0] : json;
  out = out?.output ?? out;
  if (typeof out === 'string') {
    const text = out.replace(/```json|```/gi, '');
    out = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  }
  if (!out || !out.requirement_inspection || !out.summary) {
    throw new Error('The workflow returned an unexpected format.');
  }
  return out;
}

export async function inspectPrd(file) {
  if (!WEBHOOK_URL) throw new Error('VITE_WEBHOOK_URL is not set. Copy .env.example to .env.');
  const body = new FormData();
  body.append('data', file);
  const res = await fetch(WEBHOOK_URL, { method: 'POST', body });
  if (!res.ok) throw new Error(`Workflow returned status ${res.status}.`);
  return normalize(await res.json());
}
