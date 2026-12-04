const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {mkdtemp, rm, writeFile} = require('node:fs/promises');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');

const assets = {
  '/': ['index.html','text/html'],
  '/style.css': ['style.css','text/css'],
  '/scanner.js': ['scanner.js','text/javascript'],
  '/app.js': ['app.js','text/javascript']
};
const server = createServer((req,res) => {
  const asset = Object.hasOwn(assets,req.url) ? assets[req.url] : null;
  if (!asset) { res.writeHead(404).end(); return; }
  const [file,type] = asset;
  res.writeHead(200,{'Content-Type':type}).end(readFileSync(join(__dirname,'../public',file)));
});

async function main() {
  const folder = await mkdtemp(join(__dirname,'fixture-'));
  let browser;
  try {
    const token = 'ghp_'+'B'.repeat(36);
    const password = 'synthetic-password-42';
    await Promise.all([
      writeFile(join(folder,'ignored.txt'),token),
      writeFile(join(folder,'.env'),'DB_PASSWORD='+password),
      writeFile(join(folder,'oversized.txt'),' '.repeat(2_000_001)),
      writeFile(join(folder,'archive.zip'),'sample'),
      writeFile(join(folder,'binary.dat'),Buffer.from([0,8,0])),
      writeFile(join(folder,'.secretsweep.json'),JSON.stringify({allow:[{path:'ignored.txt',rule:'GitHub token'}]}))
    ]);
    await new Promise((resolve,reject) => server.listen(0,'127.0.0.1',resolve).once('error',reject));
    browser = await chromium.launch({channel:process.env.SECRET_SWEEP_BROWSER_CHANNEL});
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.getByRole('button',{name:'Run sample scan'}).click();
    await page.getByText('3 findings',{exact:true}).waitFor();
    await page.getByLabel('Filter by severity').selectOption('High');
    assert.equal(await page.locator('#rows tr').count(),2);

    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button',{name:'Choose folder'}).click();
    await (await chooser).setFiles(folder);
    await page.getByText('4 skipped',{exact:true}).waitFor();
    await page.getByText('1 finding',{exact:true}).waitFor();
    await page.getByText('What was skipped?',{exact:true}).click();
    await page.getByText('1 over the 2 MB file limit',{exact:true}).waitFor();
    assert.equal(await page.locator('#rows tr').count(),1);
    const download = page.waitForEvent('download');
    await page.getByRole('button',{name:'Export JSON'}).click();
    const report = readFileSync(await (await download).path(),'utf8');
    const {coverage,findings} = JSON.parse(report);
    assert.deepEqual(coverage.skipReasons,{excluded:1,tooLarge:1,nonText:1,configuration:1});
    assert.deepEqual(findings.map(x=>[x.rule,x.line]),[['Sensitive .env value',1]]);
    assert.ok(!report.includes(token) && !report.includes(password));
    console.log('Browser smoke passed: demo, filter, folder allowlist, skip reasons, JSON redaction.');
  } finally {
    await browser?.close();
    server.close();
    await rm(folder,{recursive:true,force:true});
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
