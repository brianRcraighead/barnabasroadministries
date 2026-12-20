import fs from 'node:fs';
import path from 'node:path';
import {loadBuildProject} from '../website/project.mjs';
import {studioMediaUrl} from './studio-origin.mjs';
export async function prepareMedia({project=loadBuildProject(),root=process.cwd(),env=process.env,send=fetch}={}){
 const urls=new Set();
 const visit=value=>{if(typeof value==='string'&&/^https?:\/\//.test(value)){const url=new URL(value);if(/^\/media\/library\/[a-f0-9]{64}\.(webp|pdf)$/.test(url.pathname)){studioMediaUrl(value,env);urls.add(value);}}else if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')Object.values(value).forEach(visit);};visit(project);
 const publicRoot=path.resolve(root,'website/public'),folder=path.resolve(publicRoot,'uploads');if(path.dirname(folder)!==publicRoot)throw Error('Invalid media directory.');fs.mkdirSync(folder,{recursive:true});
 for(const name of fs.readdirSync(folder))if(/^[a-f0-9]{64}\.(webp|pdf|png|jpg|jpeg|gif)$/.test(name))fs.unlinkSync(path.join(folder,name));
 const map={};for(const url of urls){const response=await send(studioMediaUrl(url,env),{redirect:'error',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Unable to copy a selected media file ('+response.status+'). Your published site has not changed.');if(Number(response.headers.get('Content-Length')||0)>1000000)throw Error('Media exceeds build limit.');const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.length>1000000)throw Error('Media exceeds build limit.');const name=new URL(url).pathname.split('/').pop();fs.writeFileSync(path.join(folder,name),bytes);map[url]='/uploads/'+name;}
 fs.writeFileSync(path.join(root,'website/media-map.json'),JSON.stringify(map));console.log('Copied '+urls.size+' media files into static site assets.');return map;
}
