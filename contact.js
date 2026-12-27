(() => {
  // Public EmailJS settings only. Set the template's To Email to the fixed
  // recipient below, Reply To to {{email}}, and use {{name}} and {{message}}.
  const serviceId = 'service_4pobeei';
  const templateId = 'template_75gzbki';
  const publicKey = 'kQIqkt2fzi71BRRyA';
  const recipient = 'sumith.maddipudi143@gmail.com';
  const direct = Boolean(serviceId && templateId && publicKey);
  const form = document.querySelector('#note');
  const button = form.querySelector('button');
  const action = button.querySelector('span');
  const status = document.querySelector('#delivery');
  const retry = document.querySelector('#retry');
  const fields = Array.from(form.querySelectorAll('input,textarea'));
  const topic = form.querySelector('#topic');
  document.querySelectorAll('[data-project]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || button.disabled) return;
      topic.value = link.dataset.project;
      topic.dispatchEvent(new Event('input', {bubbles:true}));
    });
  });
  const hint = direct ? 'Messages go directly to Sumith.' : 'Review your draft and press Send in your email app.';
  status.textContent = hint;
  button.disabled = false;
  action.textContent = direct ? 'Send message' : 'Open email draft';
  form.addEventListener('input', event => {
    event.target.setCustomValidity('');
    status.textContent = hint;
    retry.hidden = true;
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    for (const field of fields) {
      if (!field.value.trim()) {
        field.setCustomValidity('Please fill in this field.');
        field.reportValidity();
        return;
      }
    }
    const params = Object.fromEntries(fields.map(field => [field.name, field.value.trim()]));
    const subject = (topic.value || 'Portfolio enquiry') + ' from ' + params.name;
    if (topic.value) params.message = 'Project: ' + topic.value + '\n\n' + params.message;
    const body = params.message + '\n\n' + params.name + '\n' + params.email;
    retry.href = 'mailto:' + recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    if (!direct) {
      status.textContent = 'Send the draft in your email app. If it didn’t open, email ' + recipient + ' directly.';
      location.href = retry.href;
      return;
    }
    topic.disabled = button.disabled = true;
    fields.forEach(field => field.readOnly = true);
    retry.hidden = true;
    action.textContent = 'Sending…';
    status.textContent = 'Sending your message to Sumith…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({service_id:serviceId, template_id:templateId, user_id:publicKey, template_params:{
          ...params,
          title: subject,
          time: new Date().toUTCString()
        }})
      });
      if (!response.ok) throw new Error('Request failed');
      form.reset();
      status.textContent = 'Message sent. Thanks for getting in touch!';
    } catch {
      status.textContent = 'I couldn’t confirm your message was sent. Your text is still here.';
      retry.hidden = false;
    } finally {
      clearTimeout(timer);
      action.textContent = 'Send message';
      topic.disabled = button.disabled = false;
      fields.forEach(field => field.readOnly = false);
    }
  });
})();
