import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {prepareReleaseBrowser} from './prepare-release-browser.mjs';

const npmCli=process.env.npm_execpath;
if(!npmCli)throw new Error('Run with npm run release:check');
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
if(pkg.version!==lock.version||pkg.version!==lock.packages[''].version)throw new Error('Package/lock version mismatch');
// Never leave an earlier success receipt when a later check fails.
if(existsSync('dist/release.json'))rmSync('dist/release.json');
function npm(args){
 const result=spawnSync(process.execPath,[npmCli,...args],{stdio:'inherit',env:process.env});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error('Release command failed: npm '+args.join(' '));
}
npm(['test']);
npm(['run','build']);
// The CI worker is unprivileged. Never attempt a system package install.
let browser;
try{
 if(!process.env.BROWSER_EXE){
  if(process.platform==='linux'&&process.arch==='x64'){
   browser=await prepareReleaseBrowser(npmCli);
   process.env.BROWSER_EXE=browser.executable;
  }else{
   npm(['exec','--','playwright','install','chromium']);
  }
 }
 npm(['run','test:browser:build']);
 const morse=spawnSync(process.execPath,['tests/morse-browser.mjs','--release'],{stdio:'inherit',env:process.env});
 if(morse.error)throw morse.error;
 if(morse.status!==0)throw new Error('Release command failed: Morse browser checks');
}finally{
 await browser?.cleanup();
}
const git=spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
const sha=git.status===0?git.stdout.trim():null;
if(process.env.CI&&(!sha||!/^[a-f0-9]{40}$/.test(sha)))throw new Error('Cannot identify release commit');
writeFileSync('dist/release.json',JSON.stringify({version:pkg.version,commit:sha,builtAt:new Date().toISOString(),checks:'unit-build-browser-passed'})+'\n');
console.log(`Release gate passed: v${pkg.version} ${sha||'(local verification)'}`);
