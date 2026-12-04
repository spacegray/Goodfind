import {inspectPhoto,open2D} from './photo-preflight.mjs?v=1';
import { bindPhotoPicker } from './photo-picker.mjs?v=2';
const asset = new URL('./assets/try-on-models.webp', import.meta.url).href;
export const models = Object.freeze([{ name:'Model A', description:'Straight build', y:0 },{ name:'Model B', description:'Curvy build', y:100 }]);
export const colors = Object.freeze([{name:'Oxblood', hex:'#652637', x:50}, {name:'Moss olive', hex:'#515639', x:100}]);
export const goals = Object.freeze([
  {id:'closet',name:'Use what I own'},
  {id:'occasion',name:'Dress it up or down'},
  {id:'palette',name:'Explore a warm palette'}
]);
export const advice = {
  closet:[
    ['Start with the ivory tee in the preview.','Oxblood also works with the charcoal jacket in this sample closet. Try those two pieces before adding anything new.'],
    ['Reach for the cream knit first.','It gives moss olive some contrast. The brown shoulder bag in this sample closet can finish the look.']
  ],
  occasion:[
    ['Try it two ways.','Keep the ivory tee and flats for daytime. For dinner, swap the tee for the sample closet’s charcoal jacket over a simple tank.'],
    ['Try it two ways.','Wear the olive with the cream knit by day. For dinner, try the ivory tee, a dark jacket and simple gold-toned earrings.']
  ],
  palette:[
    ['Compare oxblood against cream and bronze.','If you like a warm palette, those tones are a starting point. Use the preview to decide whether you prefer that contrast or the softer olive.'],
    ['Sample a tonal pairing.','Try moss olive with cream, warm brown or bronze. A warm palette is a suggestion you can ignore, not a rule.']
  ]
};
export const comparisonStyle = (model, color) => ({original:`0% ${models[model].y}%`, preview:`${colors[color].x}% ${models[model].y}%`});
export function sampleView(model,color,both) {
  const {name}=models[model];
  return [{visible:!both,position:comparisonStyle(model,color).original,label:'Original outfit',alt:name+' in charcoal pants and an ivory tee'},
    ...colors.map((shade,i)=>({visible:both||color===i,position:comparisonStyle(model,i).preview,label:shade.name,alt:name+' in the '+shade.name+' midi skirt and an ivory tee'}))];
}
const figure=(key)=>`<figure data-frame="${key}"><div class="shot" role="img"></div><figcaption></figcaption></figure>`;
const markup = `<section class="intro">
  <p class="eyebrow"><span></span> THE FITTING ROOM · INTERACTIVE DEMO</p>
  <h1>One skirt. <em>Two shades.</em></h1>
  <p>Compare the looks on a sample model before deciding which color you’d wear. These looks use fictional models.</p>
  </section>
  <div class="studio">
    <section class="control" aria-label="Try-on controls">
      <p class="eyebrow">GOODFIND SAMPLE LISTING</p><h2>The Bias Midi</h2>
      <p class="details">Bias-cut satin · Mid-calf length</p>
      <fieldset><legend>Choose a sample model</legend><div class="choices">${models.map((m,i)=>`<label><input type="radio" name="model" value="${i}" ${i===0?'checked':''}><span>${m.name}<small>${m.description}</small></span></label>`).join('')}</div></fieldset>
      <fieldset class="view-field"><legend>What do you want to see?</legend><div class="choices">
        <label><input type="radio" name="view" value="colors" checked><span>Both colors</span></label>
        <label><input type="radio" name="view" value="original"><span>Original + one color</span></label>
      </div></fieldset>
      <fieldset data-color-controls hidden><legend>Preview color</legend><div class="choices swatches">${colors.map((c,i)=>`<label><input type="radio" name="color" value="${i}" ${i===0?'checked':''}><span><i style="--swatch:${c.hex}" aria-hidden="true"></i>${c.name}</span></label>`).join('')}</div></fieldset>
      <a class="sample-jump" data-sample-jump href="#ai-fitting" hidden>See this shade on the top model</a>
    </section>
    <section class="comparison" aria-label="Sample try-on previews">
      <p class="eyebrow">SAMPLE LOOKS · FICTIONAL MODELS</p>
      <div class="frames">${['original','oxblood','olive'].map(figure).join('')}</div>
      <p class="fine comparison-note">AI-generated samples. Use them to compare style, not to predict fit, size, or exact fabric color.</p>
      <p class="sr-only" role="status" data-comparison-status></p>
    </section>
    <section class="style-panel" aria-label="Sample styling advice">
      <details class="second"><summary>Get a second opinion</summary><div class="second-inner"><label for="gf-goal">What would you like help with?</label><select id="gf-goal">${goals.map(g=>`<option value="${g.id}">${g.name}</option>`).join('')}</select><div class="answer" aria-live="polite"><div data-advice-results></div></div><small>Sample styling guidance. No body assessment.</small></div></details>
    </section>
  </div>
  <section class="photo-setup" id="photo-check" aria-labelledby="gf-photo-title">
    <div class="photo-copy">
      <p class="eyebrow">PRIVATE PHOTO CHECK</p>
      <h2 id="gf-photo-title" tabindex="-1">Check your photo</h2>
      <p>See how your framing and lighting look in the preview. A well-lit, head-to-toe photo works best. <a href="photo-guide.html">See photo examples</a>.</p>
      <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" data-photo-pick hidden>
      <div class="photo-actions">
        <button type="button" class="photo-trigger" aria-describedby="gf-photo-note" data-photo-trigger>Choose photo</button>
        <span class="photo-selected" data-photo-selection hidden>Photo selected</span>
        <button type="button" class="photo-remove" data-photo-remove hidden>Remove photo</button>
      </div>
      <p class="fine" id="gf-photo-note">Up to 20 MB. Your photo stays in this browser tab and isn’t saved or sent. This framing check does not change your outfit.</p>
      <p class="photo-status" role="status" data-photo-status></p>
      <a href="#listing-overlay" data-check-fallback hidden>Try in 2D instead</a>
    </div>
    <img class="personal-preview" data-photo alt="Preview of your selected photo" hidden>
  </section>
`;
if (typeof customElements!=='undefined' && !customElements.get('goodfind-try-on')) {
  customElements.define('goodfind-try-on',class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root=this.attachShadow({mode:'open'});
      const sheet = document.createElement('link');
      sheet.rel='stylesheet'; sheet.href=new URL('./try-on.css?v=49',import.meta.url).href;
      const wrapper = document.createElement('div'); wrapper.innerHTML=markup;
      root.append(sheet,wrapper);
      const lookup=(s)=>root.querySelector(s);
      const goal=lookup('select');
      const frames=['original','oxblood','olive'].map(key=>lookup(`[data-frame="${key}"]`));
      const adviceResults=lookup('[data-advice-results]');
      for (const frame of frames) frame.querySelector('.shot').style.backgroundImage=`url("${asset}")`;
      const update=()=>{
        const mi=Number(lookup('input[name=model]:checked').value);
        const ci=Number(lookup('input[name=color]:checked').value);
        const both=lookup('input[name=view]:checked').value==='colors';
        const m=models[mi];
        const view=sampleView(mi,ci,both);
        frames.forEach((frame,i)=>{
          const entry=view[i];
          frame.hidden=!entry.visible;
          const shot=frame.querySelector('.shot');
          shot.style.backgroundPosition=entry.position;
          shot.setAttribute('aria-label',entry.alt);
          frame.querySelector('figcaption').textContent=entry.label;
        });
        lookup('[data-color-controls]').hidden=both;
        const rows=both?[0,1]:[ci];
        adviceResults.replaceChildren(...rows.map(i=>{
          const row=document.createElement('div');
          const title=document.createElement('strong');
          const copy=document.createElement('p');
          const [lead,body]=advice[goal.value][i];
          title.textContent=colors[i].name+': '+lead;
          copy.textContent=body;
          row.append(title,copy);
          return row;
        }));
        const status=lookup('[data-comparison-status]');
        const message=m.name+': '+view.filter(v=>v.visible).map(v=>v.label).join(' and ')+'.';
        if(status.textContent!==message) status.textContent=message;
      };
      const fallback=lookup('[data-check-fallback]');
      const status=lookup('[data-photo-status]');
      let checkVersion=0;
      const canTry2D=()=>{const section=document.querySelector('#listing-overlay');return section&&!section.hidden;};
      const resetCheck=()=>{checkVersion++;fallback.hidden=true;};
      fallback.addEventListener('click',open2D);
      const clearPhoto=bindPhotoPicker(lookup('.photo-setup'),undefined,undefined,{
        opening:resetCheck,cleared:resetCheck,
        invalid(){resetCheck();fallback.hidden=!canTry2D();},
        async ready(file){
          const version=++checkVersion;
          status.textContent='Checking size and lighting on this device…';
          const check=await inspectPhoto(file);
          if(version!==checkVersion)return;
          status.textContent=check.ok?'Basic check passed. Use the preview to check framing. Nothing was uploaded.':check.text;
          fallback.hidden=check.ok||!canTry2D();
        }
      });
      this.clearPhoto=()=>{resetCheck();clearPhoto();};
      const jumpPhotoCheck=()=>{
        lookup('#photo-check').scrollIntoView({block:'start'});
        lookup('#gf-photo-title').focus({preventScroll:true});
      };
      this.onPhotoCheckLink=event=>{
        if(!event.target.closest?.('[data-photo-check-link]'))return;
        event.preventDefault();
        if(location.hash!=='#photo-check')history.pushState(null,'','#photo-check');
        jumpPhotoCheck();
      };
      this.onPhotoCheckHash=()=>{if(location.hash==='#photo-check')jumpPhotoCheck();};
      document.addEventListener('click',this.onPhotoCheckLink);
      addEventListener('hashchange',this.onPhotoCheckHash);
      if(location.hash==='#photo-check')requestAnimationFrame(this.onPhotoCheckHash);
      this.receiveSample=e=>{
        const value=e.detail?.model;
        if(value!==0&&value!==1)return;
        const radio=lookup('input[name=model][value="'+value+'"]');
        if(!radio.checked){radio.checked=true;update();}
      };
      document.addEventListener('goodfind:sample-model',this.receiveSample);
      const jump=lookup('[data-sample-jump]');
      this.receiveColor=e=>{
        const value=e.detail?.color;
        if(value!==0&&value!==1)return;
        const radio=lookup('input[name=color][value="'+value+'"]');
        if(!radio.checked){radio.checked=true;update();}
        const top=document.querySelector('#ai-fitting [data-ai-shades]');
        if(top&&!top.hidden)jump.hidden=false;
      };
      document.addEventListener('goodfind:sample-color',this.receiveColor);
      const sendShade=event=>{
        if(event.target.matches('input[name=color]'))document.dispatchEvent(new CustomEvent('goodfind:sample-color',{detail:{color:Number(event.target.value)}}));
      };
      const studio=lookup('.studio');
      // A click on a swatch that's already selected should still restore the top AI sample.
      studio.addEventListener('click',sendShade);
      studio.addEventListener('change',event=>{
        update();
        sendShade(event);
        if(event.target.matches('input[name=model]'))document.dispatchEvent(new CustomEvent('goodfind:sample-model',{detail:{model:Number(event.target.value)}}));
      });update();
    }
    disconnectedCallback(){
      this.clearPhoto?.();
      if(this.receiveColor)document.removeEventListener('goodfind:sample-color',this.receiveColor);
      if(this.receiveSample)document.removeEventListener('goodfind:sample-model',this.receiveSample);
      if(this.onPhotoCheckLink)document.removeEventListener('click',this.onPhotoCheckLink);
      if(this.onPhotoCheckHash)removeEventListener('hashchange',this.onPhotoCheckHash);
    }
  });
}
