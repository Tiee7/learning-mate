import {build} from "esbuild";
import {mkdir,copyFile} from "node:fs/promises";

await mkdir("build",{recursive:true});
await build({entryPoints:["player.jsx"],bundle:true,define:{"process.env.NODE_ENV":'"production"'},outfile:"build/player.js"});
await copyFile("index.html","build/index.html");
