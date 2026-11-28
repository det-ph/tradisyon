Deno.serve(async request => {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }
  const { requestId, classId, date, guests, name, email, notes = '' } = body || {};
  if (!/^[a-f0-9-]{36}$/i.test(requestId) || !['classics', 'sizzling', 'sweet'].includes(classId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(guests) || guests < 1 || guests > 8 ||
      typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150 ||
      typeof notes !== 'string' || notes.length > 1500) {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }
  const api = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!api || !key) return Response.json({ error: 'Storage unavailable' }, { status: 503 });
  const response = await fetch(api + '/rest/v1/rpc/request_cooking_class', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      p_request_id: requestId, p_class_id: classId, p_date: date, p_guests: guests,
      p_name: name.trim(), p_email: email.trim(), p_notes: notes.trim()
    })
  });
  if (!response.ok) return Response.json({ error: 'Storage unavailable' }, { status: 503 });
  const data = await response.json();
  return Response.json(Array.isArray(data) ? data[0] : data);
});
