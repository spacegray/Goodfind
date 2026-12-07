import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('public contact pages provide a fallback and create an email draft only on activation',()=>{
  const script=readFileSync('dist/contact-draft.js','utf8');
  let recipient;
  for(const [page,topic,subject] of [
    ['about','project','Project inquiry from Goodfind'],
    ['privacy','privacy','Goodfind privacy request'],
    ['terms','terms','Goodfind terms inquiry']
  ]){
    const html=readFileSync('dist/'+page+'.html','utf8');
    for(const asset of [html,script])assert.doesNotMatch(asset,/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
    assert.doesNotMatch(html,/href="mailto:/i);
    assert.ok(html.includes('data-contact-draft="'+topic+'"'));
    assert.match(html,/href="https:\/\/www\.linkedin\.com\/in\/aylabasha"/);
    let onClick,opened;
    const button={hidden:true,dataset:{contactDraft:topic},addEventListener:(event,fn)=>{assert.equal(event,'click');onClick=fn;}};
    runInNewContext(script,{document:{querySelectorAll:()=>[button]},atob,window:{location:{assign:url=>{opened=url;}}}});
    assert.equal(button.hidden,false);assert.equal(opened,undefined);
    onClick();
    const url=new URL(opened);
    assert.equal(url.protocol,'mailto:');assert.match(url.pathname,/^[^@]+@[^@]+\.[a-z]+$/);
    assert.equal(url.searchParams.get('subject'),subject);
    if(recipient)assert.equal(url.pathname,recipient);
    recipient=url.pathname;
  }
});

test('email draft includes the project message, name and reply address as literal text',()=>{
  let click, opened;
  const button={form:{elements:{name:{value:'Alex'},email:{value:'alex@example.org'},message:{value:'Pricing & timing?\nA second line.'}}},dataset:{contactDraft:'project'},addEventListener:(_,fn)=>{click=fn;}};
  runInNewContext(readFileSync('dist/contact-draft.js','utf8'),{atob,document:{querySelectorAll:()=>[button]},window:{location:{assign:value=>{opened=value;}}}});
  click();
  assert.equal(new URL(opened).searchParams.get('body'),'Pricing & timing?\nA second line.\n\nAlex\n\nalex@example.org');
});
