// Publishes committed work: pushes main, then puts the same files on gh-pages, which serves the live links. Never force pushes.
import {execFileSync} from 'child_process';import path from 'path';import {fileURLToPath} from 'url';
const cwd=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),git=(...a)=>execFileSync('git',a,{cwd}).toString().trim();
if(git('rev-parse','--abbrev-ref','HEAD')!=='main')throw Error('Switch to main first.');
if(git('status','--porcelain'))throw Error('Commit your changes first.');
git('push','origin','main');git('fetch','origin','+gh-pages:refs/remotes/origin/gh-pages');
if(git('rev-parse','main^{tree}')===git('rev-parse','origin/gh-pages^{tree}'))console.log('gh-pages is already up to date.');
else{const c=git('commit-tree','main^{tree}','-p','origin/gh-pages','-m',git('log','-1','--format=%B'));git('push','origin',c+':refs/heads/gh-pages');console.log('Published. The live links update in a minute or two.')}
