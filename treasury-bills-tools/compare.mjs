// Visual check. Opens every screen and state in the PUBLISHED version (origin/main) and in your working copy, and compares them.
//   npm install && npx playwright install chromium     (first time on a machine)
//   npm run check                                       (run before every commit: shows exactly which screens changed)
//   npm run reference                                   (re-create reference/ from the working copy after an approved change)
// Keep the data-act attributes and ids: the script clicks through the screens with them.
import {chromium} from 'playwright';import pixelmatch from 'pixelmatch';import {PNG} from 'pngjs';
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';import {fileURLToPath,pathToFileURL} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),arg=n=>{const i=process.argv.indexOf('--'+n);return i<0?null:process.argv[i+1]};
const MAX=0.1; // allowed difference per screen, in percent
const NOW=new Date('2026-12-28T10:00:00+02:00');
const root=path.join(here,'..'),base=path.join(here,'.baseline'),DIR={mobile:'treasury-bills',admin:'treasury-bills-admin'};
const page=(dir,app)=>pathToFileURL(path.join(dir,DIR[app],'index.html')).href;
function baseline(){const git=(...a)=>execFileSync('git',a,{cwd:root,maxBuffer:1e9});try{git('fetch','-q','origin')}catch(e){console.log('Could not fetch, using the last known origin/main')}
  fs.rmSync(base,{recursive:true,force:true});
  for(const f of git('ls-tree','-r','--name-only','-z','origin/main',...Object.values(DIR)).toString().split('\0').filter(Boolean)){const o=path.join(base,f);fs.mkdirSync(path.dirname(o),{recursive:true});fs.writeFileSync(o,git('show','origin/main:'+f))}}
const withLang=(u,l)=>l==='ar'?u+(u.includes('?')?'&':'?')+'lang=ar':u;

async function mobile(pg,url,l,shot){
  const c=async s=>{await pg.locator(s).first().click({timeout:6000});await pg.waitForTimeout(650)},open=async()=>{await pg.goto('about:blank');await pg.goto(withLang(url,l));await pg.waitForTimeout(900)};
  await pg.setViewportSize({width:375,height:1500});await open();await shot('00_dashboard_full');
  await pg.setViewportSize({width:375,height:812});await open();await shot('01_dashboard');
  await c('#uNew');await c('[data-act=tbills]');await shot('02_onboarding');
  await c('[data-act="go:about"]');await shot('03_about');await c('[data-act=back]');
  await c('[data-act="go:buy"]');await shot('04_buy_keypad');
  for(const k of '30000')await c(`[data-act="key:${k}"]`);await c('[data-act=kbDone]');await shot('05_buy_error');
  await c('#ffld');await c('[data-act="quick:50000"]');await shot('06_buy_amount');
  await c('[data-act="days:91"]');await shot('07_buy_period_selected');
  await c('[data-act=faceInfo]');await shot('08_face_value_sheet');await c('#sheet [data-act=close]');
  await c('[data-act=toReview]');await shot('09_review');
  await c('[data-act=rateInfo]');await shot('10_interest_rate_sheet');await c('#sheet .btn[data-act=close]');
  await c('[data-act=accs]');await shot('11_account_picker');await c('[data-act="pick:cur"]');
  await c('[data-act=back]');await c('#ffld');await c('[data-act="quick:125000"]');await c('[data-act=kbDone]');await c('[data-act=toReview]');await shot('12_review_insufficient_balance');
  await c('[data-act=accs]');await c('[data-act="pick:sav"]');await c('[data-act=submit]');await pg.waitForTimeout(1200);await shot('13_success_sheet');
  await c('[data-act=done]');await shot('14_my_requests_one');
  await open();await c('#uOld');await c('[data-act=tbills]');await shot('15_my_requests');
  await c('[data-act="filter:In progress"]');await shot('16_my_requests_filtered');await c('[data-act="filter:All"]');
  for(const [id,n] of [[10,'17_details_in_progress'],[1,'19_details_purchased'],[4,'20_details_cancelled'],[3,'21_details_rejected']]){
    await c(`[data-act="open:${id}"]`);await shot(n);
    if(id===10){await c('[data-act=cancelAsk]');await shot('18_cancel_sheet');await c('#sheet .btn.out')}
    await c('[data-act=back]')}
}
async function admin(pg,url,_,shot){
  const c=async s=>{await pg.locator(s).first().click();await pg.waitForTimeout(300)};
  await pg.setViewportSize({width:1440,height:1100});await pg.goto(url);await pg.waitForTimeout(700);await shot('01_maker_schedule');
  await c('[data-fld="3"]');await shot('02_maker_calendar');await c('.cal button[data-d="2026-11-16"]');await shot('03_maker_unsaved_change');
  await c('[data-save="3"]');await shot('04_maker_confirm_cutoff');await c('#modal [data-close]');await c('[data-undo="3"]');
  await c('#offNew');await shot('05_maker_turn_on_off');await c('.ddo[data-ex="20261229"]');await c('#mats [data-k="6"]');await shot('06_maker_turn_off_selected');await c('#modal [data-close]');
  await c('#manT');await shot('07_maker_cutoff_time');await c('#modal [data-close]');
  await c('[data-cancel]');await shot('08_maker_cancel_request');await c('#modal [data-close]');
  await c('[data-tab=hist]');await shot('09_history');await c('[data-f="Cut-off day"]');await shot('10_history_filtered');
  await c('[data-tab=sched]');await c('#as_o');await shot('11_checker_schedule');
  await c('[data-ok]');await shot('12_checker_approve');await c('#modal [data-close]');await c('[data-no]');await shot('13_checker_reject');await c('#modal [data-close]');
}
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
async function capture(flow,url,lang){
  const ctx=await br.newContext({deviceScaleFactor:2,timezoneId:'Africa/Cairo',locale:'en-GB',reducedMotion:'reduce'});const pg=await ctx.newPage();await pg.clock.install({time:NOW});
  await pg.addInitScript(()=>{try{sessionStorage.clear()}catch(e){}});const out={},errors=[];pg.on('pageerror',e=>errors.push(String(e)));
  let stop=null;try{await flow(pg,url,lang,async n=>{await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(350);out[n]=await pg.screenshot()})}catch(e){stop=String(e.message).split('\n').slice(0,3).join(' ')}
  await ctx.close();return {out,errors,stop}}
const jobs=[['mobile-en',mobile,'mobile','en'],['mobile-ar',mobile,'mobile','ar'],['admin',admin,'admin','en']];
const save=arg('save');let bad=0;if(!save)baseline();fs.rmSync(path.join(here,'result'),{recursive:true,force:true});
for(const [name,flow,app,lang] of jobs){
  const mine=arg(app)||page(root,app);
  const a=await capture(flow,page(save?root:base,app),lang);if(a.stop||a.errors.length)console.log('BASELINE problem',name,a.stop,a.errors);
  if(save){const d=path.resolve(save,name);fs.mkdirSync(d,{recursive:true});for(const n in a.out)fs.writeFileSync(path.join(d,n+'.png'),a.out[n]);console.log(name,Object.keys(a.out).length,'saved');continue}
  const b=await capture(flow,mine,lang);if(b.stop){console.log(`FAIL ${name}: stopped, ${b.stop}`);bad++}
  for(const e of b.errors)console.log('PAGE ERROR',name,e);
  const d=path.join(here,'result',name);fs.mkdirSync(d,{recursive:true});
  for(const n in a.out){if(!b.out[n]){console.log(`FAIL ${name}/${n}: screen not reached`);bad++;continue}
    const x=PNG.sync.read(a.out[n]),y=PNG.sync.read(b.out[n]);let pc=100;
    if(x.width===y.width&&x.height===y.height){const o=new PNG({width:x.width,height:x.height});pc=pixelmatch(x.data,y.data,o.data,x.width,x.height,{threshold:.1})/(x.width*x.height)*100;fs.writeFileSync(path.join(d,n+'.diff.png'),PNG.sync.write(o))}
    fs.writeFileSync(path.join(d,n+'.published.png'),a.out[n]);fs.writeFileSync(path.join(d,n+'.yours.png'),b.out[n]);
    const ok=pc<=MAX;if(!ok)bad++;console.log(`${ok?'same   ':'CHANGED'} ${name}/${n}  ${pc.toFixed(3)}%`)}}
await br.close();if(!save){console.log(bad?`\n${bad} screens differ from the published version. See treasury-bills-tools/result.`:'\nEvery screen matches the published version.');process.exit(bad?1:0)}
