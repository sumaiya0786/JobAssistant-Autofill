const {test}=require('node:test');
const assert=require('node:assert/strict');
process.env.AI_PROVIDER='mock';
const gemini=require('../server/services/geminiService');
const {computeMatch}=require('../server/services/jobMatchingService');
test('mock analysis matches skills and returns fresh cache copies',async()=>{
  const input={description:'Software Engineer. Required: JavaScript, React, SQL. Entry level.',title:'Software Engineer',company:'Test company',cacheScope:'fixture'};
  const [a,b]=await Promise.all([gemini.analyzeJobDescription(input),gemini.analyzeJobDescription(input)]);
  assert.deepEqual(a,b);
  a.requiredSkills.push('test marker');
  const c=await gemini.analyzeJobDescription(input);
  assert.ok(!c.requiredSkills.includes('test marker'));
  const match=computeMatch({profile:{professional:{skills:['JavaScript','React','SQL']}},jobAnalysis:c});
  assert.ok(match.score>=0 && match.score<=100);
  assert.ok(match.strongMatches.length>0);
});
