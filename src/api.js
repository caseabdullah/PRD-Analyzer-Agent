export async function inspectPrd(file) {
  const body = new FormData();
  body.append('data', file);
  const res = await fetch('/api/inspect', { method: 'POST', body });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? `Server returned status ${res.status}.`);
  if (!json?.requirement_inspection || !json?.summary) {
    throw new Error('The server returned an unexpected format.');
  }
  return json;
}
