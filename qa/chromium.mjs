// Local Chrome DevTools Protocol client. Only the disposable tab is closed.
export async function connect(){
 const endpoint=`http://127.0.0.1:${process.env.CDP_PORT??9342}`;
 const tab=await (await fetch(endpoint+'/json/new?about:blank',{method:'PUT'})).json();
 const socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
 let id=0;
 const pending=new Map(), errors=[];
 socket.onmessage=({data})=>{
  const result=JSON.parse(data);
  if(result.id)pending.get(result.id)?.(result);
  if(result.method==='Runtime.consoleAPICalled' && result.params.type==='error')errors.push(result.params.args.map(a=>String(a.value??a.description)).join(' '));
  if(result.method==='Runtime.exceptionThrown') errors.push(result.params.exceptionDetails.exception?.description??result.params.exceptionDetails.text);
  if(result.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(result.params.type))console.log('Console',result.params.args.map(a=>String(a.value??a.description).slice(0,440)).join(' '));
  if(result.method==='Log.entryAdded' && /INVALID_OPERATION|validation error/i.test(result.params.entry.text))errors.push(result.params.entry.text);
  if(result.method==='Log.entryAdded')console.log('Browser log',result.params.entry.text.slice(0,500));
 };
 function cdp(method,params={}){
  return new Promise((resolve,reject)=>{
   const key=++id;
   pending.set(key,msg=>{pending.delete(key);msg.error?reject(msg.error):resolve(msg.result);});
   socket.send(JSON.stringify({id:key,method,params}));
  });
 }
 async function run(expression){
  const out=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(out.exceptionDetails)throw new Error(JSON.stringify(out.exceptionDetails));
  return out.result.value;
 }
 async function wait(expression){
  const attempts=Number(process.env.QA_WAIT_ATTEMPTS??300);
  for(let attempt=0;attempt<attempts;attempt++){
   if(await run(expression))return;
   await new Promise(resolve=>setTimeout(resolve,300));
  }
  throw new Error('Timed out: '+expression);
 }

 const frame=n=>run('new Promise(ok=>{let n='+n+';function tick(){if(--n<=0)ok(true);else requestAnimationFrame(tick)}requestAnimationFrame(tick)})');
 async function close(){
  socket.close();
  await fetch(endpoint+'/json/close/'+tab.id);
 }
 return {cdp,run,wait,frame,errors,close};
}
