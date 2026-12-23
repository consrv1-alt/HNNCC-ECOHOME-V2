import {mkdirSync,cpSync,rmSync} from 'node:fs';
rmSync('public',{recursive:true,force:true});
mkdirSync('public',{recursive:true});
for(const f of ['index.html','key-request.html','utilities.html','admin','assets'])cpSync(f,'public/'+f,{recursive:true});
