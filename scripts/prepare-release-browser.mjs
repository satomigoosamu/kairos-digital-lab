import {createHash} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {chmod,mkdtemp,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pipeline} from 'node:stream/promises';
import {createBrotliDecompress} from 'node:zlib';

const source='@sparticuz/chromium@147.0.2';
const expected='3abf8e491155e0030d375427f4383a1b363cb1782d0b0ce8545c19b40efb1ba4';
export async function prepareReleaseBrowser(npmCli){
  const dir=await mkdtemp(join(tmpdir(),'kdl-release-chromium-'));
  try{
    // npm pack fetches the pinned tarball without changing the dependency tree or running lifecycle scripts.
    const pack=spawnSync(process.execPath,[npmCli,'pack','--ignore-scripts','--pack-destination',dir,source],{stdio:'inherit'});
    if(pack.error) throw pack.error;
    if(pack.status!==0)throw new Error('Unable to download release Chromium');
    const files=await readdir(dir);
    if(files.length!==1||files[0]!=='sparticuz-chromium-147.0.2.tgz')throw new Error('Unexpected Chromium package');
    const tarball=join(dir,files[0]);
    const hash=createHash('sha256');
    await pipeline(createReadStream(tarball),hash);
    if(hash.digest('hex')!==expected)throw new Error('Release Chromium integrity mismatch');
    // Extract only the executable payload from the verified package.
    const extract=spawnSync('tar',['-xzf',tarball,'-C',dir,'package/bin/chromium.br'],{stdio:'inherit'});
    if(extract.error)throw extract.error;
    if(extract.status!==0)throw new Error('Unable to extract release Chromium');
    const executable=join(dir,'chromium');
    await pipeline(createReadStream(join(dir,'package/bin/chromium.br')),createBrotliDecompress(),createWriteStream(executable,{flags:'wx',mode:0o700}));
    await chmod(executable,0o700);
    return {executable,cleanup:()=>rm(dir,{recursive:true,force:true})};
  }catch(err){
    await rm(dir,{recursive:true,force:true});
    throw err;
  }
}
