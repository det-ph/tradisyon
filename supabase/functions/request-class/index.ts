const api = Deno.env.get('SUPABASE_URL') + '/rest/v1/';
const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const json = (data: unknown, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});

class Problem extends Error {
  constructor(public status: number, message: string) { super(message); }
}
async function db(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(api + path, {
    method, headers:{apikey:key, Authorization:'Bearer '+key, 'Content-Type':'application/json'},
    body:body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) {
    const detail = await response.json();
    if (detail.code === 'P0001') throw new Problem(409, detail.message);
    throw new Problem(503, 'The kitchen calendar is temporarily unavailable.');
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function validDay(day: unknown) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(day+'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0,10) === day;
}
function field(value: unknown, max: number, required = false) {
  if (typeof value !== 'string' || value.length>max || (required && !value.trim()))
    throw new Problem(400, 'Please check your booking details.');
  return value.trim();
}
Deno.serve(async request => {
  try {
    if (request.method !== 'POST') return json({error:'Method not allowed'},405);
    const raw = await request.text();
    if (raw.length>10000) return json({error:'Request is too long.'},413);
    let input;
    try {input=JSON.parse(raw);} catch {return json({error:'Invalid request.'},400);}
    if (!input || typeof input!=='object') return json({error:'Invalid request.'},400);
    const {action,day,period,guests} = input;
    if (action==='availability') {
      const rows=await db('kitchen_availability?select=day,period,capacity,booked&is_open=eq.true&starts_at=gt.'+encodeURIComponent(new Date().toISOString())+'&order=day,period');
      return json(rows.map((s: any)=>({day:s.day,period:s.period,remaining:s.capacity-s.booked})).filter((s: any)=>s.remaining>0));
    }
    if (action==='book') {
      if (!validDay(day) || !['am','pm'].includes(period) || !uuid.test(input.requestId) ||
          !Number.isInteger(guests) || guests<1 || guests>8 || !['Chicken','Pork','Fish','Vegan','Vegetarian'].includes(input.preference) ||
          !['cash','paypal'].includes(input.payment) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
        throw new Problem(400,'Check the session, guest count, preferences and email.');
      const rows=await db('rpc/book_kitchen_session','POST',{p_id:input.requestId,p_day:day,p_period:period,p_guests:guests,
        p_preference:input.preference,p_payment:input.payment,p_name:field(input.name,100,true),p_email:field(input.email,150,true),
        p_notes:field(input.notes,1500),p_allergies:field(input.allergies,1000)});
      return json(rows[0],201);
    }
    if (action==='login') {
      const password=field(input.key,128,true);
      const token=await db('rpc/kitchen_login','POST',{p_key:password});
      return token ? json({token}) : json({error:'The access key did not match.'},401);
    }
    if (!['calendar','slot','logout'].includes(action)) return json({error:'Please reload the booking page.'},400);
    const token=request.headers.get('X-Kitchen-Session') || '';
    if (!uuid.test(token)) return json({error:'Sign in to the kitchen calendar.'},401);
    const sessionPath='kitchen_admin_sessions?token=eq.'+token;
    const sessions=await db(sessionPath+'&select=expires_at&expires_at=gt.'+encodeURIComponent(new Date().toISOString()));
    if (!sessions.length) return json({error:'Please sign in again.'},401);
    if (action==='logout') {await db(sessionPath,'DELETE');return json({ok:true});}
    if (action==='slot') {
      if (!validDay(day) || !['am','pm'].includes(period) || typeof input.open!=='boolean' ||
        !Number.isInteger(input.capacity) || input.capacity<1 || input.capacity>100) throw new Problem(400,'Check the date, session and capacity.');
      await db('rpc/change_kitchen_slot','POST',{p_day:day,p_period:period,p_open:input.open,p_capacity:input.capacity});
      return json({ok:true});
    }
    if (typeof input.month!=='string' || !validDay(input.month+'-01')) throw new Problem(400,'Choose a valid month.');
    const first=input.month+'-01';
    const next=new Date(first+'T00:00:00Z'); next.setUTCMonth(next.getUTCMonth()+1);
    const end=next.toISOString().slice(0,10);
    const [slots,bookings]=await Promise.all([
      db('kitchen_availability?day=gte.'+first+'&day=lt.'+end+'&order=day,period'),
      db('cooking_class_requests?select=preferred_date,period,name,email,reference,guests,preference,payment_method,amount_php,allergies,notes,status&preferred_date=gte.'+first+'&preferred_date=lt.'+end+'&order=preferred_date,period,created_at')
    ]);
    return json({slots,bookings});
  } catch(error) {
    return json({error:error instanceof Problem ? error.message : 'Please try again shortly.'},error instanceof Problem ? error.status : 503);
  }
});
