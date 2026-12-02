const el=id=>document.getElementById(id);
const month=el('month');
const login=el('login');
const dashboard=el('dashboard');
const statusLine=el('status');
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
month.value=today.slice(0,7);
let selected=today, data={slots:[],bookings:[]}, loadSequence=0;
const periods=[['am','9:00 AM – 1:00 PM'],['pm','2:00 PM – 6:00 PM']];
function element(tag,text,className){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(className)node.className=className;
  return node;
}
function signedIn(value){
  login.hidden=value;dashboard.hidden=!value;
  if(!value){data={slots:[],bookings:[]};el('calendar').replaceChildren();el('timeline').replaceChildren();}
}
async function api(path,body){
  const response=await fetch('/api/admin/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok)throw Object.assign(new Error(result.error||'Please try again.'),{status:response.status});
  return result;
}
async function load(quiet=false){
  const sequence=++loadSequence;
  const chosenMonth=month.value;
  if(!chosenMonth)return;
  try {
    const next=await api('calendar',{month:chosenMonth});
    if(sequence!==loadSequence)return;
    data=next;signedIn(true);
    if(!selected.startsWith(chosenMonth))selected=chosenMonth+'-01';
    render();
  }catch(error){if(sequence!==loadSequence)return;if(error.status===401)signedIn(false);if(!quiet||error.status!==401)statusLine.textContent=error.message;}
}
function render(){
  const grid=el('calendar');grid.replaceChildren();
  for(const label of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])grid.append(element('span',label,'weekday'));
  const first=new Date(month.value+'-01T12:00:00Z');
  const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=0;i<first.getUTCDay();i++)grid.append(element('span'));
  for(let i=1;i<=count;i++){
    const day=month.value+'-'+String(i).padStart(2,'0');
    const open=data.slots.filter(s=>s.day===day && s.is_open).length;
    const requests=data.bookings.filter(b=>b.preferred_date===day).length;
    const btn=element('button',undefined,'cal-day');btn.type='button';btn.setAttribute('aria-pressed',String(day===selected));
    btn.setAttribute('aria-label',day+', '+open+' open sessions, '+requests+' bookings');
    btn.append(element('strong',i));
    if(open)btn.append(element('small',open+' open'));
    if(requests)btn.append(element('small',requests+' booked'));
    btn.onclick=()=>{selected=day;statusLine.textContent='';render();};
    grid.append(btn);
  }
  const timeline=el('timeline');timeline.replaceChildren();
  const title=new Date(selected+'T12:00:00Z').toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'Asia/Manila'});
  timeline.append(element('h2',title));
  for(const [period,label] of periods){
    const slot=data.slots.find(s=>s.day===selected && s.period===period);
    const list=data.bookings.filter(b=>b.preferred_date===selected && b.period===period);
    const card=element('section',undefined,'panel timeline-slot');
    const used=list.filter(b=>b.status!=='cancelled').reduce((sum,b)=>sum+b.guests,0);
    const past=new Date(selected+(period==='am'?'T09:00:00':'T14:00:00')+'+08:00').getTime()<=Date.now();
    card.append(element('h3',label),element('p',(past?'Past session':slot?.is_open?'Open':'Closed')+' · '+used+' places booked'));
    if(!past){
      const edit=element('form',undefined,'session-edit');
      const cap=element('input');cap.type='number';cap.required=true;cap.min=Math.max(1,used);cap.max=100;cap.value=slot?.capacity??8;
      const capLabel=element('label','Total places');capLabel.append(cap);
      const state=element('select');state.add(new Option('Open','open'));state.add(new Option('Closed','closed'));state.value=slot?.is_open?'open':'closed';
      const stateLabel=element('label','Availability');stateLabel.append(state);
      const save=element('button','Save session','button');
      const saved=element('span');saved.setAttribute('role','status');
      const day=selected;
      edit.onsubmit=async event=>{
        event.preventDefault();save.disabled=true;
        try{await api('slot',{day,period,open:state.value==='open',capacity:Number(cap.value)});await load();statusLine.textContent='Saved '+day+' · '+label+'.';}
        catch(error){if(error.status===401){signedIn(false);statusLine.textContent=error.message;}else saved.textContent=error.message;}
        finally{save.disabled=false;}
      };
      edit.append(capLabel,stateLabel,save,saved);card.append(edit);
    }
    if(!list.length)card.append(element('p','No bookings for this session.','muted'));
    list.forEach(b=>card.append(bookingCard(b)));
    timeline.append(card);
  }
  const older=data.bookings.filter(b=>b.preferred_date===selected && !b.period);
  if(older.length){timeline.append(element('h3','Earlier requests without a session'));older.forEach(b=>timeline.append(bookingCard(b)));}
}
function bookingCard(b){
  const row=element('article',undefined,'record');
  row.append(element('h4',b.name+' · '+b.guests+' participant(s)'),element('p',b.reference+' · '+b.status+' · '+b.email));
  if(b.preference)row.append(element('p','Preference: '+b.preference));
  if(b.allergies)row.append(element('p','Allergies: '+b.allergies));
  if(b.notes)row.append(element('p','Ingredients and dietary notes: '+b.notes));
  if(b.payment_method)row.append(element('p','Payment choice: '+(b.payment_method==='cash'?'Cash':'PayPal')+' · ₱'+b.amount_php.toLocaleString('en-PH')));
  return row;
}
month.onchange=()=>{el('calendar').replaceChildren();el('timeline').replaceChildren();load();};
login.onsubmit=async event=>{
  event.preventDefault();const button=login.querySelector('button');button.disabled=true;
  try{await api('login',{key:login.elements.key.value.trim()});login.reset();statusLine.textContent='';await load();}
  catch(error){statusLine.textContent=error.message;}finally{button.disabled=false;}
};
el('logout').onclick=async()=>{
  try{await api('logout',{});++loadSequence;signedIn(false);statusLine.textContent='Signed out.';}
  catch(error){statusLine.textContent=error.message;}
};
load(true);
