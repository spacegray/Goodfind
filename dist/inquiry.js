const inquiryForm = document.querySelector('#project-inquiry');
const attachmentInput = inquiryForm.elements.reference;
const fileControls = inquiryForm.querySelector('[data-file-controls]');
const clearFile = inquiryForm.querySelector('[data-remove-file]');
const contactHelp = inquiryForm.querySelector('[data-inquiry-help]');
fileControls.hidden = false;

const details = inquiryForm.querySelector('.inquiry-extras');
const summary = details.querySelector('summary');
const panel = details.querySelector('.inquiry-panel');
let slide;
let expanding = false;
let detailsHandled = false;

function setDetailsOpen(open) {
  const start = details.open ? panel.getBoundingClientRect().height : 0;
  slide?.cancel();
  slide = null;
  expanding = open;
  if (!panel.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    details.open = open;
    panel.inert = false;
    return;
  }
  details.open = true;
  panel.inert = !open;
  slide = panel.animate(
    [{height: start + 'px'}, {height: (open ? panel.scrollHeight : 0) + 'px'}],
    {duration: 720, easing: 'cubic-bezier(.35,0,.2,1)'}
  );
  slide.onfinish = () => {
    details.open = open;
    panel.inert = false;
    slide = null;
  };
}

summary.addEventListener('click', event => {
  event.preventDefault();
  detailsHandled = true;
  setDetailsOpen(slide ? !expanding : !details.open);
});

inquiryForm.elements.message.addEventListener('input', event => {
  if (detailsHandled || !event.target.value.trim()) return;
  detailsHandled = true;
  if (!details.open) setDetailsOpen(true);
});

inquiryForm.addEventListener('reset', () => {
  detailsHandled = false;
  if (details.open) setDetailsOpen(false);
});

function updateFileControls() {
  clearFile.hidden = !attachmentInput.files.length;
  inquiryForm.querySelector('[data-contact-draft]').disabled = !!attachmentInput.files.length;
}
attachmentInput.addEventListener('change', updateFileControls);
clearFile.addEventListener('click', () => {
  attachmentInput.value = '';
  updateFileControls();
  attachmentInput.focus();
});
updateFileControls();

async function addReference(data, file) {
  if (file.size === 0) throw Error('Choose a file that contains an image or text.');
  if (/\.txt$/i.test(file.name)) {
    if (file.size > 16384) throw Error('Choose a text brief of 16 KB or less.');
    data.set('attachment', new Blob([file], {type:'text/plain'}), 'brief.txt');
    return;
  }
  if (file.size > 8 * 1024 * 1024) throw Error('Choose an image of 8 MB or less.');
  const signature = new Uint8Array(await file.slice(0,8).arrayBuffer());
  const jpg = signature[0]===255 && signature[1]===216 && signature[2]===255;
  const png = [137,80,78,71,13,10,26,10].every((value,i)=>signature[i]===value);
  if (!jpg && !png) throw Error('Choose a JPG, PNG or plain-text file.');
  const bitmap = await createImageBitmap(file);
  try {
    const factor = Math.min(1,1280 / Math.max(bitmap.width, bitmap.height),Math.sqrt(400000 / (bitmap.width * bitmap.height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.floor(bitmap.width*factor));
    canvas.height = Math.max(1,Math.floor(bitmap.height*factor));
    const ctx = canvas.getContext('2d',{alpha:false});
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const rgb=new Uint8Array(canvas.width*canvas.height*3);
    for(let source=0,dest=0; source<rgba.length; source+=4) {
      rgb[dest++]=rgba[source]; rgb[dest++]=rgba[source+1]; rgb[dest++]=rgba[source+2];
    }
    data.set('width',String(canvas.width));
    data.set('height',String(canvas.height));
    data.set('attachment',new Blob([rgb],{type:'application/octet-stream'}),'reference.rgb');
  } finally { bitmap.close(); }
}

inquiryForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = inquiryForm.querySelector('[type=submit]');
  if (submit.disabled) return;
  submit.disabled = true;
  const status = inquiryForm.querySelector('[role=status]');
  const data = new FormData(inquiryForm);
  const file = attachmentInput.files[0];
  data.delete('reference');
  contactHelp.hidden = true;
  status.textContent = file ? 'Checking your attachment…' : 'Sending your inquiry…';
  try {
    if (file) {
      try { await addReference(data,file); }
      catch (error) {
        status.textContent = error.name === 'Error' ? error.message : 'The file could not be read. Choose another reference.';
        contactHelp.hidden = false;
        return;
      }
    }
    const response = await fetch(inquiryForm.action, {method:'POST',headers:{Accept:'application/json'},body:data});
    const result = await response.json();
    status.textContent = result.message;
    if (response.ok) { inquiryForm.reset(); updateFileControls(); }
    else contactHelp.hidden = !file;
  } catch {
    status.textContent = 'Delivery could not be confirmed. Your message is still here. Please try again.';
    contactHelp.hidden = !file;
  } finally { submit.disabled = false; }
});
