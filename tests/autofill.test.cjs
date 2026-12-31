const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {resolve}=require("node:path");
const {JSDOM}=require("../frontend/node_modules/jsdom");
const files=["utils/fieldMapper.js","services/formDetector.js","services/autofill.js"];
function setup(html) {
  const dom=new JSDOM(html,{runScripts:"outside-only"});
  const w=dom.window;
  w.HTMLElement.prototype.getBoundingClientRect=()=>({width:100,height:20});
  for(const name of files)w.eval(readFileSync(resolve(__dirname,"../extension",name),"utf8"));
  const profile={personal:{fullName:"Test Candidate",firstName:"Test",lastName:"Candidate",email:"test@example.com",city:"Pune",phone:"5551234567"},professional:{skills:["JavaScript","SQL"]},other:{workAuthorization:"Yes"},education:[{university:"Test University"}]};
  return {w,profile,close:()=>dom.window.close()};
}
test("fills clear fields locally and skips existing and sensitive fields",async()=>{
  const {w,profile,close}=setup(`<form><label for="name">Full name</label><input id="name" autocomplete="name"><label for="email">Email</label><input id="email" type="email" value="keep@example.com"><label for="phone">Phone</label><input id="phone" type="tel"><label for="visa">Work authorization</label><input id="visa"><button type="submit">Submit</button></form>`);
  let submissions=0;w.document.querySelector("form").addEventListener("submit",e=>{e.preventDefault();submissions++});
  const result=await w.JA_Autofill.run(w.JA_FormDetector.detectFields(),profile,{useBackendForAmbiguous:false});
  assert.equal(w.document.querySelector("#name").value,"Test Candidate");
  assert.equal(w.document.querySelector("#email").value,"keep@example.com");
  assert.equal(w.document.querySelector("#phone").value,"5551234567");
  assert.equal(w.document.querySelector("#visa").value,"");
  assert.equal(submissions,0);
  assert.equal(result.filled.length,2);
  close();
});
test("local fill happens before ambiguous backend reply",async()=>{
  const {w,profile,close}=setup('<label for="name">Full name</label><input id="name" autocomplete="name"><label for="unknown">Something else</label><input id="unknown">');
  let resolveMapping;
  w.JA_Api={formMapping:()=>new Promise(r=>resolveMapping=r)};
  const promise=w.JA_Autofill.run(w.JA_FormDetector.detectFields(),profile);
  assert.equal(w.document.querySelector("#name").value,"Test Candidate");
  assert.ok(resolveMapping);
  resolveMapping({results:[]});await promise;close();
});
test("excludes extension UI and password forms",()=>{
  const {w,close}=setup('<div id="jobassist-root"><input id="extension"></div><form><input id="login" type="email"><input type="password"></form><input id="email" type="email" aria-label="Email">');
  const fields=w.JA_FormDetector.detectFields();
  assert.deepEqual(Array.from(fields,x=>x.id),["email"]);close();
});
test("select only fills a unique matching value and does not overwrite",async()=>{
  const {w,profile,close}=setup('<label for="city">City</label><select id="city"><option value="">Select</option><option>Pune</option><option>Mumbai</option></select>');
  const result=await w.JA_Autofill.run(w.JA_FormDetector.detectFields(),profile,{useBackendForAmbiguous:false});
  assert.equal(w.document.querySelector("#city").value,"Pune");
  assert.equal(result.filled.length,1);
  profile.personal.city="Mumbai";
  await w.JA_Autofill.run(w.JA_FormDetector.detectFields(),profile,{useBackendForAmbiguous:false});
  assert.equal(w.document.querySelector("#city").value,"Pune");close();
});
