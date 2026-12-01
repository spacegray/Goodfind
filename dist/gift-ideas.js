(function(root){
  'use strict';

  const edits=[
    {"id": "ug-coffee-sampler", "name": "For the curious coffee drinker", "note": "Try different origins side by side and compare tasting notes.", "term": "Coffee sampler", "audience": "men"},
    {"id": "brooklinen-silk-eye-mask", "name": "For softer nights", "note": "A small upgrade for their bedtime routine or an overnight flight.", "term": "Silk eye mask", "audience": "women"},
    {"id": "eeboo-library-puzzle", "name": "For the puzzle person", "note": "An illustrated library scene to piece together over a quiet weekend.", "term": "Library puzzle", "audience": "both"},
    {"id": "bellroy-slim-sleeve", "name": "For the minimalist", "note": "A slim wallet with space for folded bills and everyday cards.", "term": "Slim wallet", "audience": "men"},
    {"id": "ug-book-lovers-tea-box", "name": "For the reader", "note": "Five loose-leaf blends to pair with a chapter or two.", "term": "Tea gift box", "audience": "women"},
    {"id": "baggu-black-cloud-carry-on", "name": "For the weekender", "note": "A soft-sided bag for short trips and overnight stays.", "term": "Travel carry-on", "audience": "both"},
    {"id": "orbitkey-desk-mat-pro", "name": "For the tidy desk", "note": "A desk mat with a place to tuck loose papers out of sight.", "term": "Desk mat", "audience": "men"},
    {"id": "mejuri-beige-travel-case", "name": "For their favorite jewelry", "note": "A compact case with dedicated places for rings, earrings, and necklaces.", "term": "Jewelry travel case", "audience": "women"},
    {"id": "field-notes-original-kraft", "name": "For the note taker", "note": "Three pocket notebooks for sketches, lists, and ideas on the go.", "term": "Pocket memo books", "audience": "men"},
    {"id": "baggu-cherries-glasses-sleeve", "name": "For the print lover", "note": "A padded cherry-print sleeve that’s easy to spot inside a bag.", "term": "Glasses sleeve", "audience": "women"},
    {"id": "fellow-carter-move-mug", "name": "For the early commuter", "note": "A ceramic-lined travel mug for taking their coffee or tea along.", "term": "Insulated travel mug", "audience": "men"},
    {"id": "leuchtturm-bullet-journal-edition-2", "name": "For the planner", "note": "A dot-grid journal with structure for plans without preprinted dates.", "term": "Bullet journal", "audience": "women"},
    {id:'etsy-hammered-brass-hoops',name:'For the jewelry lover',note:'Textured hoops they can wear with just about anything.',term:'Brass hoops',audience:'women'},
    {id:'ikea-blue-gladelig-mug',name:'For slow mornings',note:'A glazed stoneware mug for their first cup of the day.',term:'Stoneware mug',audience:'both'},
    {id:'baggu-polka-dot-go-pouches',name:'For the frequent traveler',note:'A cheerful set of pouches to keep the small things together.',term:'Organizer pouch',audience:'both'},
    {id:'elf-rose-envy-lip-oil',name:'For the beauty lover',note:'A sheer rose lip oil for an easy everyday touch.',term:'Lip oil',audience:'women'},
    {id:'ikea-tokabo-table-lamp',name:'For the cozy-home person',note:'A small opal-glass lamp to soften a desk or bedside table.',term:'Table lamp',audience:'both'},
    {id:'ikea-karaff-carafe',name:'For the host',note:'A simple glass carafe for water at the table or on the nightstand.',term:'Glass carafe',audience:'men'},
    {id:'oxo-measuring-spoons',name:'For the home cook',note:'Magnetic stainless-steel spoons that stay together in the drawer.',term:'Measuring spoons',audience:'men'},
    {id:'baggu-strawberry-tote',name:'For the market regular',note:'A reusable tote that folds down small between shopping trips.',term:'Reusable tote',audience:'both'}
  ];

  const recipientTerms=['Gifts for men','Gifts for women'];
  function recipientFor(query){
    const phrase=String(query??'').trim().toLowerCase().replace(/\s+/g,' ');
    if(/^gifts? for (men|him)$/.test(phrase))return 'men';
    if(/^gifts? for (women|her)$/.test(phrase))return 'women';
    return null;
  }

  function picks(products,recipient='all'){
    const byId=new Map(products.filter(p=>!p.sample).map(p=>[p.id,p]));
    return edits.filter(edit=>recipient==='all'||edit.audience==='both'||edit.audience===recipient).flatMap(edit=>byId.has(edit.id)?[{...edit,product:byId.get(edit.id)}]:[]);
  }

  function terms(products,recipient){
    return picks(products,recipient).map(edit=>edit.term);
  }

  root.GoodfindGifts={picks,terms,recipientTerms,recipientFor};
})(globalThis);
