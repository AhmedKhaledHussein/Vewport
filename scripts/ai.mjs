import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,relative,resolve,isAbsolute} from 'node:path';
import {fixPrompt} from '../src/core.js';

const reportPath=process.argv[2];
if(!reportPath){
  console.error('Usage: npm run ai -- reports/.../audit.json [--send] [--output reports/ai-review.md]');
  process.exit(1);
}
const args=process.argv.slice(3);
const send=args.includes('--send');
const outputIndex=args.indexOf('--output');
const outputArg=outputIndex>=0?args[outputIndex+1]:null;
if(outputIndex>=0&&!outputArg)throw new Error('Provide a relative file path after --output.');
const report=JSON.parse(await readFile(reportPath,'utf8'));
const prompt=fixPrompt(report);

function outputPath(value){
  if(!value)return null;
  if(isAbsolute(value))throw new Error('AI output path must be relative to the project directory.');
  const destination=resolve(process.cwd(),value);
  const fromRoot=relative(process.cwd(),destination);
  if(!fromRoot||fromRoot.startsWith('..')||isAbsolute(fromRoot))throw new Error('AI output must stay inside the project directory.');
  return destination;
}
async function saveOrPrint(text){
  const destination=outputPath(outputArg);
  if(!destination){console.log(text);return}
  await mkdir(dirname(destination),{recursive:true});
  await writeFile(destination,text.endsWith('\n')?text:text+'\n','utf8');
  console.log('Saved review output to '+relative(process.cwd(),destination));
}

if(!send){
  await saveOrPrint(prompt);
  process.exit(0);
}

const key=process.env.OPENAI_API_KEY;
const model=process.env.OPENAI_MODEL;
if(!key||!model)throw new Error('Set OPENAI_API_KEY and OPENAI_MODEL locally. Never commit them.');
const res=await fetch('https://api.openai.com/v1/responses',{
  method:'POST',
  headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
  body:JSON.stringify({
    model,
    input:prompt+'\n\nReturn a review only. Do not claim to have changed files. If suggesting code, identify the exact evidence and provide a minimal diff as a proposal for human review. Never include secrets or request credentials.',
    max_output_tokens:1800,
  }),
  signal:AbortSignal.timeout(90000),
});
if(!res.ok)throw new Error('AI request failed: HTTP '+res.status);
const data=await res.json();
const answer=data.output?.flatMap(item=>item.content||[]).filter(item=>item.type==='output_text').map(item=>item.text).join('\n');
if(!answer)throw new Error('The AI service returned no review text.');
const review='# Vewport AI diagnostic review\n\n> Untrusted proposal. No code was changed or applied automatically. Review all suggestions before using them.\n\n'+answer;
await saveOrPrint(review);
