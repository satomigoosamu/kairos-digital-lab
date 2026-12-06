import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';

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
 if(result.status!==0)process.exit(result.status||1);
}
npm(['test']);
npm(['run','build']);
// Cloudflare's Linux build must install its own browser and OS libraries.
// Local verification may explicitly reuse an existing browser executable.
if(!process.env.BROWSER_EXE)npm(['exec','--','playwright','install',...(process.platform==='linux'?['--with-deps']:[]),'chromium']);
npm(['run','test:browser:build']);
const git=spawnSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
const sha=git.status===0?git.stdout.trim():null;
if(process.env.CI&&(!sha||!/^[a-f0-9]{40}$/.test(sha)))throw new Error('Cannot identify release commit');
writeFileSync('dist/release.json',JSON.stringify({version:pkg.version,commit:sha,builtAt:new Date().toISOString(),checks:'unit-build-browser-passed'})+'\n');
console.log(`Release gate passed: v${pkg.version} ${sha||'(local verification)'}`);
