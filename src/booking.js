const form=document.querySelector('#booking');
const {guests,day,period}=form.elements;
const result=document.querySelector('#result');
const availability=document.querySelector('#availability');
const submit=form.querySelector('button');
const pesos=amount=>'₱'+amount.toLocaleString('en-PH');
const sessions={am:'9:00 AM – 1:00 PM',pm:'2:00 PM – 6:00 PM'};
let slots=[], ready=false, busy=false, requestId, previous;
function refreshSessions(){
  const selected=period.value;
  const available=slots.filter(s=>s.day===day.value && s.remaining>=Number(guests.value));
  period.replaceChildren(new Option('Choose a session',''),...available.map(s=>new Option(sessions[s.period]+' · '+s.remaining+' places left',s.period)));
  period.value=available.some(s=>s.period===selected)?selected:'';
  period.disabled=!available.length;
  submit.disabled=busy || !period.value;
}
function refreshDates(){
  const selected=day.value;
  const dates=[...new Set(slots.filter(s=>s.remaining>=Number(guests.value)).map(s=>s.day))];
  day.replaceChildren(new Option('Choose a date',''),...dates.map(d=>new Option(new Date(d+'T12:00:00Z').toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'Asia/Manila'}),d)));
  day.value=dates.includes(selected)?selected:'';
  day.disabled=!dates.length;
  availability.textContent=!ready?'':dates.length?'All times are Philippine time (UTC+8).':'No sessions are open for this group size. Please check back for new dates.';
  refreshSessions();
}
async function loadSlots(){
  try{
    const response=await fetch('/api/availability',{cache:'no-store'});
    if(!response.ok)throw new Error();
    slots=await response.json();ready=true;refreshDates();
  }catch{
    slots=[];ready=false;refreshDates();availability.textContent='Could not load dates. ';
    const retry=document.createElement('button');retry.type='button';retry.className='secondary';retry.textContent='Try again';retry.onclick=loadSlots;availability.append(retry);
  }
}
function updateTotal(){
  const paypal=form.elements.payment.value==='paypal';
  document.querySelector('#total').textContent=pesos(Number(guests.value)*(paypal?1600:1500));
  document.querySelector('#pay-note').textContent=paypal?'After submitting, continue to PayPal and check the amount for your group.':'Pay in cash at the class.';
}
guests.onchange=()=>{refreshDates();updateTotal();};
day.onchange=refreshSessions;
period.onchange=()=>{submit.disabled=busy||!period.value;};
form.querySelectorAll('[name=payment]').forEach(r=>r.onchange=updateTotal);
form.onsubmit=async event=>{
  event.preventDefault();
  if(busy || !period.value)return;
  const data=Object.fromEntries(new FormData(form));data.guests=Number(data.guests);
  const signature=JSON.stringify(data);
  if(signature!==previous)requestId=crypto.randomUUID();
  previous=signature;busy=true;submit.disabled=true;
  result.textContent='Saving your booking request…';
  try{
    const response=await fetch('/api/bookings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,requestId})});
    const receipt=await response.json();
    if(!response.ok){if(response.status===409)await loadSlots();throw new Error(receipt.error||'Please try again.');}
    form.hidden=true;
    const heading=document.createElement('h2');heading.textContent='Request received';
    const copy=document.createElement('p');copy.textContent='Reference '+receipt.reference+' · '+data.day+' · '+sessions[data.period]+' Philippine time · '+data.guests+' participant(s). Your booking awaits kitchen confirmation.';
    const payment=document.createElement('p');payment.textContent='Total: '+pesos(receipt.amount_php)+(receipt.payment_method==='cash'?' · Pay in cash at the class.':' · Pay with PayPal. Check the total before completing payment.');
    result.replaceChildren(heading,copy,payment);
    if(receipt.payment_method==='paypal'){
      const link=document.createElement('a');link.className='button';link.href='https://www.paypal.com/ncp/payment/ZBPDEVGT87R8C';link.target='_blank';link.rel='noopener';link.textContent='Continue to PayPal ↗';result.append(link);
    }
    heading.tabIndex=-1;heading.focus();
  }catch(error){result.textContent=error.message||'Please try again.';}
  finally{busy=false;submit.disabled=!period.value;}
};
loadSlots();
