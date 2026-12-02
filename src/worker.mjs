const maps = 'https://maps.app.goo.gl/kQYuwFgZFL3r8q5x7';
const brand = '<a class="brand" href="/">Tradisyon<span>Kitchen</span></a>';
const bookLink = '<a class="button" href="/booking">Book a class <span aria-hidden="true">↗</span></a>';
const locationLink = '<a class="text-link" href="'+maps+'" target="_blank" rel="noopener">Poblacion, Panglao, Bohol · Directions ↗</a>';
const details = `<div class="facts"><div><b>Four hours</b><span>9 AM–1 PM or 2 PM–6 PM</span></div><div><b>Three Filipino dishes</b><span>A seasonal, hands-on menu</span></div><div><b>From ₱1,500</b><span>Per person, paying cash</span></div></div>`;
const menu = `<section class="wrap section"><div class="section-head"><div><p class="kicker">Inside the class</p><h2>What’s cooking?</h2></div><p>We choose three Filipino dishes around the weather, the season and your preferred ingredients. Tell us about dietary restrictions and allergies when booking so we can plan with you.</p></div>
<div class="gallery">${[['adobo','Chicken adobo','Soy, vinegar & garlic'],['sisig','Pork sisig','Sizzle & calamansi'],['halo','Halo-halo','Ube & sweet ice']].map(([image,name,flavors])=>`<article><img src="/images/${image}.webp" alt="${name}" loading="lazy"><div><h3>${name}</h3><p>${flavors}</p></div></article>`).join('')}</div><p class="caption">A few flavors you might explore. Your class menu varies.</p></section>`;
const visit = `<section class="visit wrap"><div><p class="kicker">Visit the kitchen</p><h2>Cook with us in Panglao.</h2><p>Tradisyon Filipino Cooking Class<br>Poblacion, Panglao, Bohol, Philippines</p></div><a class="button light" href="${maps}" target="_blank" rel="noopener">Open Google Maps ↗</a></section>`;
const pages = {
 '/':{title:'Tradisyon Kitchen · Filipino cooking classes',body:`<section class="wrap hero"><div><p class="kicker">Filipino cooking classes · Panglao, Bohol</p><h1>Cook Filipino.<br><span>Gather around.</span></h1><p class="lead">Make three Filipino dishes with your own hands, then sit down and share what you’ve cooked.</p><div class="actions">${bookLink}<a class="text-link" href="/classes">Inside the class →</a></div></div><img class="hero-photo" src="/images/adobo.webp" alt="Filipino chicken adobo with bay leaves, rice and calamansi" fetchpriority="high"></section><div class="wrap">${details}</div>${menu}${visit}`},
 '/classes':{title:'The class · Tradisyon Kitchen',body:`<section class="wrap page-head"><p class="kicker">The cooking class</p><h1>From prep to plate.</h1><p class="lead">Spend four hours cooking three Filipino dishes. Choose chicken, pork, fish, vegan or vegetarian when you book.</p>${bookLink}</section><div class="wrap">${details}</div>${menu}${visit}`},
 '/booking':{title:'Book a class · Tradisyon Kitchen',body:`<section class="wrap page-head"><p class="kicker">Booking</p><h1>Save your place.</h1><p class="lead">Choose an open session and tell us what you like to cook.</p></section><section class="wrap booking-layout"><aside class="aside"><img src="/images/adobo.webp" alt="Filipino chicken adobo"><div><h2>Your class</h2><p>Three Filipino dishes, prepared together over four hours. We adapt the menu to the weather, season, preferred ingredients, dietary restrictions and allergies.</p><p><strong>Morning</strong> · 9 AM–1 PM<br><strong>Afternoon</strong> · 2 PM–6 PM<br>Philippine time (UTC+8)</p><p><strong>Cash</strong> · ₱1,500 per person<br><strong>PayPal</strong> · ₱1,600 per person</p>${locationLink}</div></aside>
<div class="panel"><form id="booking"><h2>Booking details</h2><div class="fields">
<label>Participants<select name="guests">${Array.from({length:8},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label>
<label>Open date<select name="day" required disabled><option value="">Loading dates…</option></select></label>
<label class="wide">Session<select name="period" required disabled><option value="">Choose a date first</option></select></label></div><p id="availability" role="status"></p>
<div class="fields"><label class="wide">Preferred protein or diet<select name="preference" required><option value="">Select a preference</option>${['Chicken','Pork','Fish','Vegan','Vegetarian'].map(p=>'<option>'+p+'</option>').join('')}</select></label>
<label class="wide">Ingredients & dietary restrictions <small>Optional</small><textarea name="notes" maxlength="1500" rows="2"></textarea></label>
<label class="wide">Food allergies <small>Optional</small><textarea name="allergies" maxlength="1000" rows="2"></textarea></label>
<label>Full name<input name="name" required autocomplete="name" maxlength="100"></label>
<label>Email<input name="email" required type="email" autocomplete="email" maxlength="150"></label></div>
<fieldset><legend>Payment method</legend><label class="choice"><input type="radio" name="payment" value="cash" checked> Cash · ₱1,500 per person</label><label class="choice"><input type="radio" name="payment" value="paypal"> PayPal · ₱1,600 per person</label></fieldset>
<p class="total">Booking total <strong id="total">₱1,500</strong></p><p id="pay-note">Pay in cash at the class.</p>
<button type="submit" class="button" disabled>Request booking →</button></form><div id="result" role="status" aria-live="polite"></div></div></section>`},
 '/admin':{title:'Kitchen calendar · Tradisyon Kitchen',body:`<section class="wrap page-head"><p class="kicker">Staff</p><h1>Kitchen calendar</h1></section><section class="wrap admin"><form class="panel login" id="login"><h2>Staff sign-in</h2><label>Kitchen access key<input required name="key" type="password" autocomplete="current-password"></label><button class="button">Sign in</button></form>
<div id="dashboard" hidden><div class="toolbar"><label>Calendar month<input type="month" id="month"></label><button class="secondary" id="logout">Sign out</button></div>
<p>Times are local to Panglao. Select a date to manage sessions and see its booking timeline.</p><div class="calendar" id="calendar" aria-label="Monthly booking calendar"></div><div id="timeline" aria-live="polite"></div></div><p role="status" id="status"></p></section>`}
};
function documentFor(path,page) {
  const script = path==='/admin' ? 'admin' : path==='/booking' ? 'booking' : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${page.title}</title><meta name="description" content="Hands-on Filipino cooking classes in Panglao, Bohol. Cook three seasonal dishes and share a meal."><link rel="stylesheet" href="/site.css">${script?'<script defer src="/'+script+'.js"></script>':''}</head><body><header class="wrap">${brand}<nav><a href="/">Home</a><a href="/classes">The class</a></nav>${bookLink}</header><main>${page.body}</main><footer><div class="wrap">${brand}${locationLink}<a href="/admin">Staff calendar</a></div></footer></body></html>`;
}
const apiRoutes = {'/api/bookings':'book','/api/availability':'availability','/api/admin/login':'login','/api/admin/logout':'logout','/api/admin/calendar':'calendar','/api/admin/slot':'slot'};
function json(value,status=200,extra={}) {return Response.json(value,{status,headers:{'Cache-Control':'no-store',...extra}});}
async function handleApi(request,env,action) {
  const method=action==='availability'?'GET':'POST';
  if(request.method!==method) return json({error:'Method not allowed.'},405);
  if(method==='POST' && request.headers.get('Origin')!==new URL(request.url).origin) return json({error:'Open this form on the kitchen website.'},403);
  let input={};
  if(method==='POST'){
    const body=await request.text();
    if(body.length>10000)return json({error:'Please shorten your details.'},413);
    try {input=JSON.parse(body);} catch {return json({error:'Invalid form data.'},400);}
  }
  const cookie=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-kitchen_session=([a-f0-9-]{36})(?:;|$)/)?.[1] || '';
  try {
    const upstream=await fetch(env.SUPABASE_URL+'/functions/v1/request-class',{method:'POST',headers:{'Content-Type':'application/json',apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+env.SUPABASE_ANON_KEY,'X-Kitchen-Session':cookie},body:JSON.stringify({...input,action})});
    const value=await upstream.json();
    if(action==='login' && upstream.ok && value.token) return json({ok:true},200,{'Set-Cookie':'__Host-kitchen_session='+value.token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800'});
    if(action==='logout') return json({ok:true},200,{'Set-Cookie':'__Host-kitchen_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
    return json(upstream.ok?value:{error:value.error||'The kitchen calendar is temporarily unavailable.'},upstream.status);
  }catch{return json({error:'The kitchen calendar is temporarily unavailable. Please try again.'},503);}
}
export default {async fetch(request,env){
  const path=new URL(request.url).pathname.replace(/\/$/,'')||'/';
  if(Object.hasOwn(apiRoutes,path))return handleApi(request,env,apiRoutes[path]);
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  if(path==='/features'||path==='/reservations')return Response.redirect(new URL(path==='/features'?'/classes':'/booking',request.url),301);
  if(Object.hasOwn(assets,path)){
    const asset=assets[path];
    const body=request.method==='HEAD'?null:asset.image?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
    return new Response(body,{headers:{'Content-Type':asset.type,'Cache-Control':asset.image?'public,max-age=3600':'no-cache'}});
  }
  if(!Object.hasOwn(pages,path))return new Response('Page not found',{status:404});
  return new Response(request.method==='HEAD'?null:documentFor(path,pages[path]),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}};
