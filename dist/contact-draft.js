(() => {
  // Keep a single encoded destination while the studio uses a temporary inbox.
  const mailbox = 'YXlsYWJhc2hhQGdtYWlsLmNvbQ==';
  const subjects = {
    project: 'Project inquiry from Goodfind',
    privacy: 'Goodfind privacy request',
    terms: 'Goodfind terms inquiry'
  };
  for (const button of document.querySelectorAll('[data-contact-draft]')) {
    const topic = button.dataset.contactDraft;
    if (!Object.hasOwn(subjects, topic)) continue;
    button.addEventListener('click', () => {
      let draft = 'mailto:' + atob(mailbox) + '?subject=' + encodeURIComponent(subjects[topic]);
      if (topic === 'project' && button.form) {
        const {name, email, message} = button.form.elements;
        const description = button.form.hasAttribute?.('data-project-brief') ? new FormData(button.form).get('message') : message.value.trim();
        const optional = [['organization','Organization'],['timeline','Target timeline'],['projectType','Project type']]
          .filter(([key]) => button.form.elements[key]?.value.trim())
          .map(([key,label]) => label + ': ' + button.form.elements[key].value.trim());
        const body = [description, ...optional, name.value.trim(), email.value.trim()].filter(Boolean).join('\n\n');
        if (body) draft += '&body=' + encodeURIComponent(body);
      }
      window.location.assign(draft);
    });
    button.hidden = false;
  }
})();
