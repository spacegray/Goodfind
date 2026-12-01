'use strict';
// The fallback remains behind the image until it decodes, including after a cached error.
for (const photo of document.querySelectorAll('#retailer-edit .retailer-photo img')) {
  const setState = state => { photo.parentElement.dataset.photoState = state; };
  photo.addEventListener('load', () => setState(photo.naturalWidth ? 'ready' : 'missing'), { once: true });
  photo.addEventListener('error', () => setState('missing'), { once: true });
  if (photo.complete) setState(photo.naturalWidth ? 'ready' : 'missing');
}
