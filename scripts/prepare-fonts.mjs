import fs from 'node:fs';
import path from 'node:path';
import {fontFiles} from '../public/lib/font-catalog.js';
export function prepareFonts(project,root=process.cwd()){
 const publicRoot=path.resolve(root,'website/public'),target=path.resolve(publicRoot,'fonts');
 if(path.dirname(target)!==publicRoot||path.basename(target)!=='fonts')throw new Error('Invalid font output directory');
 fs.rmSync(target,{recursive:true,force:true});
 for(const file of fontFiles(project)){const dest=path.resolve(publicRoot,file);if(!dest.startsWith(target+path.sep))throw new Error('Invalid font path');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.resolve(root,'public',file),dest);}
}
