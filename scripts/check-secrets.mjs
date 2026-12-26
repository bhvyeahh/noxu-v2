import {execFileSync} from 'node:child_process';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
// Heuristic guard, not a substitute for credential rotation or history scanning.
// Reports only filenames and categories, never matched values.
const patterns=[
 ['Supabase secret key',/sb_secret_[A-Za-z0-9_-]{20,}/],
 ['Private key header',/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
 ['GitHub token',/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/],
 ['SMTP / provider assignment',/^(?:SMTP_PASS(?:WORD)?|SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|GEOAPIFY_API_KEY)\s*=\s*["']?[A-Za-z0-9_+\-/=.!@#$%]{12,}["']?\s*$/m],
 ['Credential in database URL',/(?:mongodb(?:\+srv)?|postgres(?:ql)?):\/\/[^\s:@/]+:[^\s@/]+@[^\s/]+/i],
];
const ign=new Set(['node_modules','.next','.git','out','build','.vercel']);
const suspicious=(name)=>/(^|\/)\.env(?!\.example$)(?:\.|$)|\.(?:pem|p12|pfx|key)$/i.test(name);
const textFile=(name)=>!(/\.(?:png|jpe?g|webp|ico|woff2?|zip|pdf|mp4|lock)$/i.test(name));
let files=[],tracked=[],git=false,issues=0;
const flagged=new Set();
function alert(file,what){const key=file+' '+what;if(!flagged.has(key)){flagged.add(key);issues++;console.error('CHECK '+what+': '+JSON.stringify(file));}}
function walk(dir=''){for(const entry of readdirSync(dir||'.',{withFileTypes:true})){if(ign.has(entry.name))continue;const f=join(dir,entry.name);if(entry.isDirectory())walk(f);else if(entry.isFile()&&(!entry.name.startsWith('.env')||entry.name==='.env.example')&&!entry.name.endsWith('.tsbuildinfo'))files.push(f);}}
try{
 git=execFileSync('git',['rev-parse','--is-inside-work-tree'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()==='true';
 if(git){
  tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
  files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
 }
}catch{git=false;}
if(!git)walk();
function scan(name,bytes){if(bytes.length>2_000_000||bytes.includes(0))return;const s=bytes.toString('utf8');for(const [label,regex] of patterns)if(regex.test(s))alert(name,label);}
for(const name of new Set(files)){
 if(suspicious(name)){alert(name,'Potential credential file');continue;}
 if(!textFile(name)||name==='scripts/check-secrets.mjs')continue;
 try{if(statSync(name).isFile()&&statSync(name).size<=2_000_000)scan(name,readFileSync(name));}catch{}
}
if(git)for(const name of new Set(tracked)){
 if(suspicious(name)){alert(name,'Tracked credential file');continue;}
 if(!textFile(name)||name==='scripts/check-secrets.mjs')continue;
 try{scan(name+' (Git index)',execFileSync('git',['show',':'+name],{maxBuffer:2_100_000,stdio:['ignore','pipe','ignore']}));}catch{}
}
console.log(issues?issues+' potential findings. Review privately, rotate any real credential and clean Git history.':'No matching secret patterns found in '+(git?'working files and tracked index.':'source tree.'));
console.log('Heuristic only. Does not scan old commits, ignored local .env files, binaries or all possible credentials.');
process.exitCode=issues?1:0;
