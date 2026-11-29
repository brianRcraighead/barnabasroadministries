import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
export function validatePublishSnapshot(job,project){
 if(!job||!/^[a-f0-9-]{36}$/.test(job.deploymentId||'')||!Number.isInteger(job.revision)||job.revision<1)throw Error('A saved editor publication job is required.');
 if(job.config?.accountId!=='19bc15e9a46712fcf67701027b7b44b9'||job.config?.workerName!=='barnabasroadministries')throw Error('Publication destination must be the Barnabas public Worker.');
 if(!job.project||JSON.stringify(job.project)!==JSON.stringify(project))throw Error('Build content differs from the saved publication snapshot.');
 return createHash('sha256').update(JSON.stringify(project)).digest('hex');
}
export function requirePublishJob({snapshotOnly=false,root=path.resolve(fileURLToPath(new URL('..',import.meta.url)))}={}){
 const jobPath=path.join(root,'artifacts/astro-job.json'),projectPath=path.join(root,'website/project.json');
 if(!fs.existsSync(jobPath)||!fs.existsSync(projectPath))throw Error('Source pushes must not publish starter content. Use Publish site in the Barnabas editor; its authenticated GitHub workflow supplies the saved revision.');
 const job=JSON.parse(fs.readFileSync(jobPath,'utf8')),project=JSON.parse(fs.readFileSync(projectPath,'utf8')),hash=validatePublishSnapshot(job,project);
 if(!snapshotOnly)for(const page of project.pages){const relative=page.path==='/'?'index.html':page.path.slice(1)+'index.html';const target=path.resolve(root,'website/dist',relative);if(!target.startsWith(path.resolve(root,'website/dist')+path.sep))throw Error('Invalid public page path.');const html=fs.readFileSync(target,'utf8');if(!html.includes(`name="studio-content-hash" content="${hash}"`))throw Error('Public output does not match the saved publication snapshot.');}
 return job;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{requirePublishJob({snapshotOnly:process.argv.includes('--snapshot-only')});console.log('Verified saved Barnabas publication job.');}
 catch(error){console.error(error.message);process.exitCode=1;}
}
