import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

test('application pages expose one main navigation and one native menu with the theme control inside',()=>{
  for(const file of readdirSync('dist').filter(name=>name.endsWith('.html')&&name!=='mobile.html')){
    const html=readFileSync('dist/'+file,'utf8');
    assert.equal(html.match(/<header\b/g)?.length,1,file);
    assert.equal(html.match(/data-site-theme/g)?.length,1,file);
    const panel=html.match(/<details class="gf-menu">([\s\S]*?)<\/details>/)?.[1];
    assert.ok(panel,file);
    assert.match(panel,/<summary>.*Menu<\/summary>/s);
    for(const label of ['Gift ideas','My shopping list','Shopping preferences','Help','About Goodfind','Color theme'])assert.ok(panel.includes(label),file+' '+label);
    assert.doesNotMatch(html,/<div class="studio-tools"/);
  }
});

test('menu actions follow the session on shopping and information pages',async()=>{
  const {default:worker}=await import('../dist/server/index.js');
  const render=async(path,headers={})=>{
    const response=await worker.fetch(new Request('https://goodfind.test'+path,{headers}),{});
    assert.equal(response.status,200);
    return (await response.text()).match(/<nav aria-label="More navigation">([\s\S]*?)<\/nav>/)[1];
  };
  const owner={'oai-authenticated-user-id':'owner'};
  for(const page of ['/','/about','/try-on','/cart']){
    assert.match(await render(page),/href="\/signin-with-chatgpt[^"]*" target="_top">Log in</);
    for(const [profile,label] of [['steve','Steve'],['anna','Anna'],['sara','Anna']]){
      const menu=await render(page+'?demo='+profile,owner);
      assert.ok(menu.includes('>'+label+' Demo Account</a>'));
      assert.match(menu,/data-exit-demo href="\/#account">Log out of demo</);
      assert.doesNotMatch(menu,/\/sign(?:in|out)-with-chatgpt/);
    }
  }
  assert.match(await render('/about',owner),/href="\/signout-with-chatgpt[^"]*" target="_top">Log out</);
});
