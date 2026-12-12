const {chromium}=require(process.env.HOME+'/.local/lib/node_modules/@playwright/cli/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(''+e));
await p.goto('file:///home/hatch/workspace/kizuna-museum/index.html');await p.waitForTimeout(3500);
await p.screenshot({path:'/home/hatch/workspace/kizuna-museum/play-helix.png'});
console.log('errors',JSON.stringify(errs));await b.close()})()
