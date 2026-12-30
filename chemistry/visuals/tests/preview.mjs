import {createServer} from 'node:http';
import {html} from './build.mjs';
const port=Number(process.env.PORT||4177);
createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(html);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
