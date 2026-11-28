const form = document.querySelector('#booking');
const date = form.elements.date;
const result = document.querySelector('#result');
date.min = new Intl.DateTimeFormat('en-CA', {
  timeZone:'Asia/Manila', year:'numeric', month:'2-digit', day:'2-digit'
}).format(new Date());
const selectedClass = new URLSearchParams(location.search).get('class');
if (Array.from(form.elements.classId.options).some(option => option.value === selectedClass)) {
  form.elements.classId.value = selectedClass;
}
let requestId;
let previous;
form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  const data = Object.fromEntries(new FormData(form));
  const signature = JSON.stringify(data);
  if (signature !== previous) requestId = crypto.randomUUID();
  previous = signature;
  button.disabled = true;
  result.textContent = 'Sending your booking request…';
  try {
    const response = await fetch('/api/bookings', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...data, requestId})
    });
    const booking = await response.json();
    if (!response.ok) throw new Error(booking.error);
    const heading = document.createElement('strong');
    heading.textContent = 'Request received · ' + booking.reference;
    const detail = document.createElement('p');
    detail.textContent = 'Preferred date ' + booking.date + ' · ' + booking.guests +
      ' participant(s). The kitchen will follow up to confirm availability, schedule and price.';
    result.replaceChildren(heading, detail);
  } catch (error) {
    result.textContent = error.message || 'Please try submitting again.';
  } finally {
    button.disabled = false;
  }
});
