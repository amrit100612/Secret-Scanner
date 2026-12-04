const {test} = require('node:test');
const assert = require('node:assert/strict');
const {scan} = require('../public/scanner.js');

const cases = [
  ['GitHub token','config.js','ghp_'+'Z'.repeat(36),'GitHub token'],
  ['AWS access key','config.js','AKIA'+'Z'.repeat(16),'AWS access key ID'],
  ['Slack token','config.js','xoxb-'+'Z'.repeat(20),'Slack token'],
  ['Stripe live key','config.js','sk_live_'+'Z'.repeat(24),'Stripe live secret'],
  ['OpenAI key','config.js','sk-'+'Z'.repeat(40),'OpenAI API key'],
  ['Private-key marker','config.txt','-----BEGIN'+' OPENSSH PRIVATE KEY-----','Private key'],
  ['Hardcoded password','.env','DB_PASSWORD='+'synthetic-pass-42','Sensitive .env value'],
  ['Embedded URL password','config.txt','postgres:'+'//user:synthetic-pass@localhost/db','URL credentials'],
  ['Public HTTPS URL','config.js','https://example.org:8443?q=dev@example.org',null],
  ['Browser setting','config.js','options.credentials = "anonymous";',null],
  ['Shell pattern','script.sh',"grep '^ELEVENLABS_API_KEY=' sample.env",null],
  ['Example placeholder','.env.example','API_KEY=your_api_key_here',null],
  ['Environment reference','.env','API_KEY=$'+'{FROM_ENV}',null],
  ['Public email','contact.txt','support@example.org',null]
];

test('labelled detection cases report missed secrets and false alerts',t => {
  const missed = [], falseAlerts = [];
  for (const [label,path,source,expected] of cases) {
    const matched = scan(path,source).map(entry => entry.rule);
    if (expected && !matched.includes(expected)) missed.push(label);
    if (matched.some(rule => rule !== expected)) falseAlerts.push(label);
  }
  t.diagnostic(cases.length+' cases, '+missed.length+' missed secrets, '+falseAlerts.length+' false alerts');
  assert.deepEqual({missed,falseAlerts},{missed:[],falseAlerts:[]});
});
