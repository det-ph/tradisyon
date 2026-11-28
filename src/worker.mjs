const classes = [
 {id:'classics',name:'The Filipino Classics',tag:'A taste of home',description:'Explore the balance of soy, vinegar and garlic with chicken adobo, garlic rice and a bright cucumber salad.',dishes:'Chicken adobo · Sinangag · Ensaladang pipino',image:'adobo'},
 {id:'sizzling',name:'Sizzling & Shared',tag:'For the communal table',description:'Discover the textures and bold flavors of sisig, then bring everything together with calamansi and fresh aromatics.',dishes:'Pork sisig · Steamed rice · Calamansi dressing',image:'sisig'},
 {id:'sweet',name:'A Sweet Merienda',tag:'An afternoon in the kitchen',description:'Build a colorful halo-halo and discover the ingredients that make Filipino afternoon treats so memorable.',dishes:'Halo-halo · Ube · Sweet preserves',image:'halo'}
];
const brand='<a class="brand" href="/">tradisyon<span> KITCHEN</span></a>';
const cta='<a class="button" href="/booking">Book a Class <span aria-hidden="true">↗</span></a>';
const photo=(key,alt,lazy=true)=>'<img src="/images/'+key+'.webp" alt="'+alt+'" '+(lazy?'loading="lazy"':'fetchpriority="high"')+'>';
const cards='<div class="cards">'+classes.map(c=>'<article class="card">'+photo(c.image,c.name)+'<div><span class="eyebrow">'+c.tag+'</span><h3>'+c.name+'</h3><p>'+c.description+'</p><a class="text-link" href="/booking?class='+c.id+'">Choose this class ↗</a></div></article>').join('')+'</div>';
const pages={
 '/':{title:'Tradisyon Kitchen | Filipino cooking classes',body:
 '<section class="hero"><div class="wrap hero-grid"><div class="hero-copy"><span class="eyebrow">Filipino cooking classes</span><h1>A little tradition.<br><em>A lot of flavor.</em></h1><p>Roll up your sleeves. Discover Filipino dishes, share stories around the stove, and bring a little more of the Philippines to your table.</p><div class="actions">'+cta+'<a class="text-link" href="/classes">Explore the classes →</a></div></div><div class="hero-image">'+photo('adobo','Filipino chicken adobo, ready to share',false)+'<div class="image-note">Cook. Share. Carry it home.</div></div></div></section>'+
 '<section class="intro"><div class="wrap intro-grid"><span class="eyebrow">Welcome to the kitchen</span><h2>Tradition starts<br>with <em>your own hands.</em></h2><p>From the first chop to the last shared bite, explore the ingredients and techniques behind Filipino home cooking. Come curious, cook together, and leave with something worth making again.</p></div></section>'+
 '<section class="section"><div class="wrap"><div class="section-head"><div><span class="eyebrow">Find your flavor</span><h2>What will you cook?</h2></div><a class="text-link" href="/classes">View the classes ↗</a></div>'+cards+'</div></section>'+
 '<section class="callout"><span class="eyebrow">There’s a place for you here</span><h2>Good food begins<br>with good company.</h2>'+cta+'</section>'},
 '/classes':{title:'Cooking classes | Tradisyon Kitchen',body:
 '<section class="page-title"><div class="wrap"><span class="eyebrow">The class collection</span><h1>Recipes with <em>roots.</em></h1><p>Explore Filipino flavors through familiar classics, shared plates, and something sweet.</p></div></section><section class="section"><div class="wrap">'+cards+'<p class="sample">Proposed class menus. Final dishes, schedules and prices will be confirmed by Tradisyon Kitchen.</p></div></section><section class="intro"><div class="wrap intro-grid"><span class="eyebrow">The experience</span><h2>Learn it.<br><em>Make it. Share it.</em></h2><p>Get to know the ingredients, practice the techniques, and enjoy what you create. Each class request gives you space to share your experience level and dietary needs with the kitchen.</p></div></section>'},
 '/booking':{title:'Book a cooking class | Tradisyon Kitchen',body:
 '<section class="page-title"><div class="wrap"><span class="eyebrow">Join us in the kitchen</span><h1>Let’s <em>cook together.</em></h1><p>Tell us which class you’re interested in and your preferred date. The kitchen will confirm the schedule, price and availability with you.</p></div></section><section class="section"><div class="wrap reserve-layout"><aside><span class="eyebrow">A seat at the table</span><h2>Bring your<br><em>appetite to learn.</em></h2><p>Request places for up to eight people. Share any dietary requirements so the kitchen can discuss suitable options before confirming.</p>'+photo('sisig','Filipino sisig with fresh calamansi')+'<p class="sample">Submitting this form creates a booking request. Your class is confirmed after the kitchen follows up.</p></aside><div class="panel"><form id="booking"><div class="fields"><label class="full">Choose your class<select name="classId" required><option value="">Select a class</option>'+classes.map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')+'</select></label><label>Preferred date<input type="date" name="date" required></label><label>Participants<select name="guests">'+Array.from({length:8},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+(i?' people':' person')+'</option>').join('')+'</select></label><label class="full">Full name<input name="name" autocomplete="name" maxlength="100" required></label><label class="full">Email<input type="email" name="email" autocomplete="email" maxlength="150" required></label><label class="full">Anything we should know? <span class="optional">Optional</span><textarea name="notes" maxlength="1500" rows="4" placeholder="Dietary requirements, cooking experience or group details"></textarea></label></div><p class="privacy">Your contact details will be used to respond to this class request.</p><button class="button" type="submit">Send Booking Request <span aria-hidden="true">↗</span></button></form><div id="result" role="status" aria-live="polite"></div></div></div></section>'}
};
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function book(request,env){
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Please submit your request from this website.'},403);
 let data;
 try{const body=await request.text();if(body.length>8192)return json({error:'Please shorten your notes.'},413);data=JSON.parse(body);}catch{return json({error:'Please check your details and try again.'},400);}
 const {classId,date,guests:count,name,email,notes='',requestId}=data||{};
 const guests=Number(count);
 const parsed=typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)?new Date(date+'T00:00:00Z'):null;
 if(!classes.some(c=>c.id===classId)||!parsed||!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date||
 !Number.isInteger(guests)||guests<1||guests>8||typeof name!=='string'||!name.trim()||name.length>100||
 typeof email!=='string'||email.length>150||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||
 typeof notes!=='string'||notes.length>1500||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))
 return json({error:'Check your class, date, participants, name and email.'},400);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(date<today)return json({error:'Choose a preferred date from today onward.'},400);
 if(!env.SUPABASE_URL||!env.SUPABASE_SECRET_KEY)return json({error:'Booking requests are temporarily unavailable. Please try again later.'},503);
 try{
 const response=await fetch(env.SUPABASE_URL+'/rest/v1/rpc/request_cooking_class',{
 method:'POST',headers:{'Content-Type':'application/json',apikey:env.SUPABASE_SECRET_KEY},
 body:JSON.stringify({p_request_id:requestId,p_class_id:classId,p_date:date,p_guests:guests,p_name:name.trim(),p_email:email.trim(),p_notes:notes.trim()})});
 if(!response.ok)throw new Error('Booking storage returned '+response.status);
 const rows=await response.json();const row=Array.isArray(rows)?rows[0]:rows;
 return json({reference:row.reference,date:row.preferred_date,guests:row.guests},201);
 }catch(error){console.error('Booking request failed',error.message);return json({error:'Your request could not be saved. Please try again.'},503);}
}
function html(path,page){
 const nav=[['/','Home'],['/classes','The Classes'],['/booking','Book a Class']].map(([href,label])=>'<a href="'+href+'"'+(href===path?' aria-current="page"':'')+'>'+label+'</a>').join('');
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Explore Filipino cooking classes at Tradisyon Kitchen. Discover traditional flavors and request a place in the kitchen."><title>'+page.title+'</title><link rel="stylesheet" href="/site.css">'+(path==='/booking'?'<script defer src="/booking.js"></script>':'')+'</head><body><header class="top"><div class="wrap">'+brand+'<nav aria-label="Main navigation">'+nav+'</nav>'+cta+'</div></header><main>'+page.body+'</main><footer class="footer"><div class="wrap">'+brand+'<span>Filipino flavors. Shared traditions.</span><a href="/booking">Come cook with us ↗</a></div></footer></body></html>';
}
export default{async fetch(request,env){
 let path=new URL(request.url).pathname.replace(/\/$/,'')||'/';
 if(path==='/features')return Response.redirect(new URL('/classes',request.url),301);
 if(path==='/reservations')return Response.redirect(new URL('/booking',request.url),301);
 if(path==='/api/bookings'&&request.method==='POST')return book(request,env);
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 const asset=Object.hasOwn(assets,path)?assets[path]:null;
 if(asset)return new Response(request.method==='HEAD'?null:asset.image?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'public,max-age=3600'}});
 const page=Object.hasOwn(pages,path)?pages[path]:null;
 return new Response(request.method==='HEAD'?null:page?html(path,page):'Page not found',{status:page?200:404,headers:{'Content-Type':page?'text/html; charset=utf-8':'text/plain; charset=utf-8'}});
}};
