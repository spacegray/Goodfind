import {readFileSync,readdirSync,writeFileSync} from 'node:fs';

function header(page){
  const home=page==='index', fitting=page==='try-on', photo=page==='photo-guide';
  const anchor=id=>(home?'':'/')+'#'+id;
  const discover=page==='item'?'/?resume=closer#sample-catalog':anchor('sample-catalog');
  const link=(href,text,attr='')=>'<a '+(attr?attr+' ':'')+'href="'+href+'">'+text+'</a>';
  const primary=link(discover,'Discover')+link('/try-on.html','Fitting Room','class="nav-fitting"')+
    link(anchor('saved'),'Saved'+(home?' <span id="saved-count"></span>':''),'class="head-saved"');
  const access=(id,label)=>home?'<button type="button" id="'+id+'">'+label+'</button>':link('/?panel='+(id==='pref-open'?'preferences':'help')+'#account',label);
  const studio=fitting||photo?'<div class="gf-menu-group">'+
    link('/try-on.html','All fitting room looks')+link('/try-on#my-outfits','My Looks',fitting?'data-my-looks-nav':'')+link('/photo-guide','Photo guide')+'</div>':'';
  return '<header class="gf-header"'+(home?' id="page-top" tabindex="-1"':'')+'>'+
    '<a class="gf-brand" href="'+(home?'#discover':'/')+'" aria-label="Goodfind home"><img src="/assets/goodfind-logo.svg" width="114" height="29" alt=""></a>'+
    '<nav aria-label="Main navigation">'+primary+'</nav>'+
    '<details class="gf-menu"><summary><span class="gf-bars" aria-hidden="true"></span>Menu</summary>'+
    '<div class="gf-menu-panel"><nav aria-label="More navigation">'+
    '<div class="gf-menu-group">'+link(discover,'Discover','class="gf-mobile"')+link('/try-on.html','Fitting Room','class="gf-mobile"')+
    link(anchor('gifts'),'Gift ideas')+link(anchor('list'),'My shopping list')+'</div>'+studio+
    '<div class="gf-menu-group">'+link(anchor('account'),'Account','data-account-nav')+
    '<a data-menu-session href="/signin-with-chatgpt?return_to=%2F%23account" target="_top">Log in</a>'+access('pref-open','Shopping preferences')+access('help-open','Help')+link('/about','About Goodfind')+'</div>'+
    '</nav><label class="gf-theme">Theme <select data-site-theme aria-label="Color theme"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div></details></header>';
}

export function buildHeaders(){
  for(const file of readdirSync('dist').filter(name=>name.endsWith('.html')&&name!=='mobile.html')){
    const path='dist/'+file,source=readFileSync(path,'utf8');
    const pattern=/<header\b[^>]*>[\s\S]*?<\/header>(?:<div class="studio-tools"[^>]*>[\s\S]*?<\/select><\/label><\/div>)?/;
    if(!pattern.test(source))throw new Error('Missing page header in '+file);
    let html=source.replace(pattern,()=>header(file.slice(0,-5)));
    if(!html.includes('src="/site-header.js"'))html=html.replace('</head>','<link rel="stylesheet" href="/site-header.css"><script defer src="/site-header.js"></script></head>');
    if(html!==source)writeFileSync(path,html);
  }
}
