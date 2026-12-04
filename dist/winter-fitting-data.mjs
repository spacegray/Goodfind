const prefix='quince-winter-';
export const winterIDs=Object.freeze(['shadowplaid','hoodie','officer','high-top','laptop-bag','poplin','oxford'].map(key=>prefix+key));
const [plaid,hoodie,coat,shoes,bag,poplin,oxford]=winterIDs;
export const winterLooks=Object.freeze({
  'weekend-layers':{image:'winter-weekend',label:'Brown plaid overshirt over a black cashmere hoodie, with black leather high-tops',heading:'Weekend layers',note:'Keep the plaid as the only pattern. Echo the black hoodie with black high-tops, and give the shoes room with a straight, lightly cropped trouser.',items:[plaid,hoodie,shoes]},
  'city-tailoring':{image:'winter-city',label:'Charcoal officer coat over white poplin with a black leather laptop bag',heading:'City tailoring',note:'Let one point of contrast do the work: a crisp white collar under charcoal. Carry the slim bag by its handles so the double-breasted front stays visible.',items:[coat,poplin,bag]},
  'oxford-edit':{image:'winter-oxford',label:'White slim-fit Royal Oxford, the charcoal officer coat and a black leather laptop bag',heading:'The Oxford edit',note:'The closer-cut Royal Oxford is an alternative to the poplin, not another layer. Straight charcoal trousers balance the slimmer upper half.',items:[oxford,coat,bag]}
});
export function winterLookFor(id){
  if(id===oxford)return 'oxford-edit';
  return winterLooks['weekend-layers'].items.includes(id)?'weekend-layers':winterLooks['city-tailoring'].items.includes(id)?'city-tailoring':null;
}
