const prefix='quince-edit-';
export const editIDs=Object.freeze(['mesh-olive','indigo-check','navy-canvas','cashmere-teak','cashmere-moss','white-high-top','bourbon-belt','black-rope-cap','charcoal-trucker','black-grenadine'].map(key=>prefix+key));
const [mesh,check,navy,teak,moss,shoes,belt,rope,trucker,tie]=editIDs;
export const editLooks=Object.freeze({
  'olive-weekend':{image:'winter-olive-weekend',label:'Bayberry Olive mesh polo with a Bourbon woven belt and white high-tops',heading:'Olive weekend',note:'Wear the open-knit polo over ivory. A warm woven belt adds definition, and white high-tops keep the palette light.',items:[mesh,belt,shoes]},
  'navy-teak':{image:'winter-navy-teak',label:'Navy canvas overshirt, Teak cashmere crewneck and black rope cap',heading:'Navy + teak',note:'Wear the navy overshirt open to show the warm cashmere. The rope cap puts a casual finish on the workwear layer.',items:[navy,teak,rope]},
  'indigo-moss':{image:'winter-indigo-moss',label:'Indigo Check fleece shirt, Moss cashmere crewneck and charcoal trucker cap',heading:'Indigo + moss',note:'Let the blue check be the only pattern. The dark green knit and charcoal cap pick up its quieter tones.',items:[check,moss,trucker]},
  'grenadine':{image:'winter-grenadine',label:'White Royal Oxford and black grenadine tie under a charcoal officer coat',heading:'After dark',note:'Give the textured black tie a crisp white backdrop and keep the coat open so the shirting and tie stay visible.',items:[tie,'quince-winter-oxford','quince-winter-officer']}
});
export const editLookFor=id=>editIDs.includes(id)?Object.keys(editLooks).find(key=>editLooks[key].items.includes(id)):null;
