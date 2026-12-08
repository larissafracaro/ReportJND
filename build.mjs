import {mkdir,copyFile} from "node:fs/promises";
await mkdir("dist/src",{recursive:true});
for(const f of ["index.html","src/main.js","src/style.css"]) await copyFile(f,"dist/"+f);
