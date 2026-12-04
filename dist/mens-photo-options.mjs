import {CUSTOM_MENS_ID} from './mens-custom-items.mjs?v=1';
import {editLooks} from './mens-retailer-edit.mjs?v=1';
export const mensPhotoID=key=>'quince-mens-'+key;
export const mensPhotoOptions=Object.freeze(Object.fromEntries(Object.entries(editLooks).map(([key,look])=>[mensPhotoID(key),Object.freeze({
  name:'Quince '+look.heading,
  heading:look.heading,
  // The first item in each outfit maps to that selected look.
  query:'item='+encodeURIComponent(look.items[0]),
  anchor:'#mens-photo',
  tip:key==='olive-weekend'?'Choose a well-lit head-to-toe photo with your waist and shoes visible.':'Choose a well-lit photo with your face, head and upper body in frame.'
})])));

export const mensSavedPhotos=Object.freeze({...mensPhotoOptions,[CUSTOM_MENS_ID]:Object.freeze({name:'Goodfind custom look',query:'item=quince-edit-mesh-olive',anchor:'#mens-photo'})});
