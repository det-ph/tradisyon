import {readFile} from 'node:fs/promises';
const {CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID} = process.env;
if (!CLOUDFLARE_API_TOKEN || !CLOUDFLARE_ACCOUNT_ID) {
  throw new Error('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID before deploying.');
}
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify({
  main_module:'worker.js',
  compatibility_date:'2026-11-28',
  keep_bindings:['secret_text', 'plain_text']
})], {type:'application/json'}));
form.append('worker.js', new Blob([await readFile('dist/server/index.js')], {
  type:'application/javascript+module'
}), 'worker.js');
const response = await fetch(
  'https://api.cloudflare.com/client/v4/accounts/' + CLOUDFLARE_ACCOUNT_ID +
  '/workers/scripts/tradisyon-kitchen',
  {method:'PUT', headers:{Authorization:'Bearer ' + CLOUDFLARE_API_TOKEN}, body:form}
);
const deployment = await response.json();
if (!response.ok || !deployment.success) {
  throw new Error('Cloudflare deployment failed: ' + JSON.stringify(deployment.errors));
}
console.log('Tradisyon Kitchen Worker deployed.');
