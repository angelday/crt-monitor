import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {createServer} from "node:http";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";

// The CRTDisplayKit checkout beside this repository, or the one CRTDISPLAYKIT_DIR names, supplies the oracles and
// fixtures: its test helpers and pinned renderer vectors.
const root=fileURLToPath(new URL("../../../",import.meta.url));
const web=resolve(root,"Web");
const displaykit=resolve(process.env.CRTDISPLAYKIT_DIR ?? resolve(root,"../CRTDisplayKit"));
const output=resolve(process.argv[2] ?? "/tmp/crt-monitor-component");
await mkdir(output,{recursive:true});
function command(name,args,cwd) {
  const result=spawnSync(name,args,{cwd,encoding:"utf8"});
  if(result.status!==0)throw Error(result.stdout+result.stderr);
  return result.stdout;
}
const archive=JSON.parse(command("npm",["pack","--json","--pack-destination",output],web))[0];
assert.deepEqual(archive.files.map(file=>file.path).sort(),["README.md","dist/crt-monitor.js","package.json"]);
const consumer=resolve(output,"consumer-"+archive.shasum.slice(0,12));
await mkdir(consumer,{recursive:true});
await writeFile(resolve(consumer,"package.json"),JSON.stringify({name:"component-consumer",private:true,type:"module",
  dependencies:{"crt-monitor":"file:"+resolve(output,archive.filename)}}));
command("npm",["install","--offline","--ignore-scripts","--no-audit","--no-fund"],consumer);
const packed=resolve(consumer,"node_modules/crt-monitor");
const nodeImport=command(process.execPath,["--input-type=module","-e",`
  import assert from 'node:assert/strict';
  import * as component from 'crt-monitor';
  assert.equal(typeof document,'undefined');assert.equal(component.CRTMonitorElement,null);
  assert.deepEqual(Object.keys(component),['CRTMonitorElement','registerCRTMonitor']);
  assert.throws(component.registerCRTMonitor,e=>e.domain==='component'&&e.code==='browserUnavailable');
  for (const entry of ['component','crt-monitor','src/crt-monitor.js','src/internal/settings.js','vendor/crtdisplaykit.js']) {
    await assert.rejects(import('crt-monitor/'+entry),{code:'ERR_PACKAGE_PATH_NOT_EXPORTED'});
  }
  console.log('Installed component imports without DOM; internal package paths are closed');
`],consumer).trim();
const base=resolve(displaykit,"Tests/CRTDisplayKitTests/Resources/ImageImportBaseline/v1");
const cases=JSON.parse(await readFile(resolve(base,"cases.json")));
const fixtures=await Promise.all(cases.pngCases.map(async item=>({id:item.id,bytes:Array.from(await readFile(resolve(base,item.path)))})));
function serverFor(library) {
  return createServer(async(request,response)=>{
    try {
      const path=decodeURIComponent(new URL(request.url,"http://localhost").pathname);
      if(request.method!=="GET"||path.includes(".."))throw Error("invalid path");
      let body,type;
      if(path.startsWith("/fixtures/") || path === "/alt/fixtures/canonical-indexed.png") {
        const name=path === "/alt/fixtures/canonical-indexed.png" ? "canonical-truecolor" : path.slice(10,-4);
        const fixture=fixtures.find(item=>item.id===(name==="slow"?"canonical-indexed":name));
        if(!fixture){response.writeHead(404);response.end("Missing fixture");return;}
        if(name==="slow")await new Promise(resolve=>setTimeout(resolve,150));
        if(response.destroyed)return;
        body=Uint8Array.from(fixture.bytes);type="image/png";
      } else if(path === "/Web/src/crt-monitor.js") {
        body=await readFile(resolve(library,library===web?"src/crt-monitor.js":"dist/crt-monitor.js"));type="text/javascript";
      } else if(path.startsWith("/Web/src/internal/") || path === "/Web/vendor/crtdisplaykit.js" || path === "/Web/test/api.js") {
        body=await readFile(resolve(root,path.slice(1)));type="text/javascript";
      } else if(path.startsWith("/CRTDisplayKit/JavaScript/src/internal/") || ["/CRTDisplayKit/JavaScript/test/api.js","/CRTDisplayKit/JavaScript/test/gif-writer.js"].includes(path)) {
        body=await readFile(resolve(displaykit,path.slice("/CRTDisplayKit/".length)));type="text/javascript";
      } else if(["/Web/Verification/component.html","/Web/Verification/component-checks.js"].includes(path)) {
        body=await readFile(resolve(root,path.slice(1)));type=path.endsWith(".html")?"text/html":"text/javascript";
      } else if(["/CRTDisplayKit/Tests/CRTDisplayKitTests/Resources/VICE/renderer-vectors.json",
        "/CRTDisplayKit/Tests/CRTDisplayKitTests/Resources/VICE/TestImages/strikeforce.png",
        "/CRTDisplayKit/Tests/CRTDisplayKitTests/Resources/VICE/TestImages/strikeforce-320x200.png",
        "/CRTDisplayKit/Tests/CRTDisplayKitTests/Resources/CRTGeomDeluxe/rgb-40x25.png"].includes(path)) {
        body=await readFile(resolve(displaykit,path.slice("/CRTDisplayKit/".length)));type=path.endsWith(".json")?"application/json":"image/png";
      } else throw Error("unavailable");
      response.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"});response.end(body);
    } catch {response.writeHead(404);response.end("Not found");}
  });
}
const servers=[serverFor(web),serverFor(packed),serverFor(packed)],origins=[];
for(const server of servers){await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));origins.push(`http://127.0.0.1:${server.address().port}`);}
const report={status:"running",archive:archive.filename,packageFiles:archive.files.map(file=>file.path),nodeImport,engines:[]};
let failed=false;
try {
  for(const name of ["chromium","webkit"]) {
    let browser;const run={engine:name,status:"running",runs:[]};report.engines.push(run);
    try {
      browser=await ({chromium,webkit}[name]).launch(name==="chromium"?{headless:true,channel:"chromium"}:{headless:true});
      run.version=browser.version();
      for(const density of [1,2]) {
        const variants=[];
        for(const [index,origin] of origins.slice(0,2).entries()) {
          const context=await browser.newContext({deviceScaleFactor:density});
          const page=await context.newPage(),errors=[];
          page.on("pageerror",error=>errors.push(String(error)));
          try {
            await page.route("**/*",route=>{
              const url=route.request().url();
              return origins.some(origin=>url.startsWith(origin+"/"))||url.startsWith("blob:")?route.continue():route.abort();
            });
            await page.goto(origin+"/Web/Verification/component.html");
            const result=await page.evaluate(async({fixtures,origin,corsOrigin})=>{
              const api=await import("/Web/test/api.js");
              if(customElements.get("crt-monitor"))throw Error("Default entry registered component");
              const preUpgrade=document.createElement("crt-monitor");
              preUpgrade.image={width:7,height:5,rgba:Uint8Array.from(Array.from({length:35},(_,i)=>{
                const c=api.CANONICAL_PALETTE[(i*7)%16];return[c.r,c.g,c.b,255];
              }).flat())};
              preUpgrade.renderer="vice";preUpgrade.input="c64";preUpgrade.settings={viceBrightness:61};document.body.append(preUpgrade);
              const component=await import("/Web/src/crt-monitor.js");
              const {runComponentChecks}=await import("/Web/Verification/component-checks.js");
              return runComponentChecks(api,component,fixtures,origin,corsOrigin,preUpgrade);
            },{fixtures,origin,corsOrigin:origins[2]});
            const corsHost=new URL(origins[2]).host;
            const expectedDiagnostics=errors.filter(message=>message.startsWith("Fetch API cannot load ")&&
              message.includes(corsHost+"/fixtures/canonical-indexed.png")&&message.endsWith("due to access control checks."));
            assert.deepEqual(errors.filter(message=>!expectedDiagnostics.includes(message)),[]);
            assert.ok(expectedDiagnostics.length<=1,"Unexpected repeated CORS diagnostics");
            result.expectedBrowserDiagnostics=expectedDiagnostics;
            variants.push(result);
            run.runs.push({density,package:index===0?"checkout":"installed",...result});
            console.log(`${name} DPR ${density} ${index===0?"checkout":"installed"}: ${result.checks.length} checks, ${result.comparisons.length} exact frames`);
          } finally {await context.close();}
        }
        assert.deepEqual(variants[0].comparisons,variants[1].comparisons,"Installed/checkout component frame hashes differ");
      }
      // An unrelated existing custom element must not be overwritten.
      const conflict=await browser.newPage();
      try {
        await conflict.goto(origins[0]+"/Web/Verification/component.html");
        const code=await conflict.evaluate(async()=>{
          customElements.define("crt-monitor",class extends HTMLElement {});
          try {await import("/Web/src/crt-monitor.js");}catch(error){return error.domain+"/"+error.code;}
        });
        assert.equal(code,"component/registrationConflict");run.registrationConflict="passed";
      } finally {await conflict.close();}
      run.status="passed";
    } catch(error) {failed=true;run.status="failed";run.error=String(error.stack??error);console.log(`${name}: failed ${error.message}`);}
    finally {await browser?.close();}
  }
} finally {for(const server of servers)await new Promise(resolve=>server.close(resolve));}
report.status=failed?"failed":"passed";
await writeFile(resolve(output,"report.json"),JSON.stringify(report,null,2)+"\n");
process.exitCode=failed?1:0;
