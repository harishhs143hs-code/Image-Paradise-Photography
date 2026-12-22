document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('whatsappLeadForm');
  if (!form) return;

  const phone = '917708510143';
  const statusEl = document.getElementById('leadFormStatus');

  const setStatus = (message, href) => {
    if (!statusEl) return;
    statusEl.textContent = '';
    const text = document.createTextNode(message);
    statusEl.appendChild(text);
    if (href) {
      statusEl.appendChild(document.createTextNode(' '));
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open WhatsApp directly ↗';
      link.style.color = 'var(--pk, #D81B60)';
      link.style.fontWeight = '700';
      link.style.textDecoration = 'underline';
      statusEl.appendChild(link);
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const trap = form.querySelector('[name="companyWebsite"]');
    if (trap && trap.value.trim() !== '') {
      setStatus('Thank you. Your enquiry has been processed.');
      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      setStatus('Please complete all required fields and tick the consent box to continue.');
      return;
    }

    const d = new FormData(form);
    const val = (k) => String(d.get(k) || '').trim();
    const mobile = val('clientMobile');
    const digitsOnly = mobile.replace(/\D/g, '');
    if (digitsOnly.length < 7) {
      const mobileInput = form.querySelector('[name="clientMobile"]');
      if (mobileInput) mobileInput.focus();
      setStatus('Please enter a valid WhatsApp or phone number.');
      return;
    }

    const lines = [
      'Hello Image Paradise Photography, I would like a photography quote.',
      '',
      'Client Name: ' + val('clientName'),
      'Mobile / WhatsApp: ' + mobile,
    ];
    if (val('clientEmail')) lines.push('Email: ' + val('clientEmail'));
    lines.push('Location: ' + val('clientLocation'));
    lines.push('Service: ' + val('eventType'));
    if (val('eventDate')) {
      lines.push('Event Date: ' + val('eventDate') + (val('dateFlexibility') ? ' (' + val('dateFlexibility') + ')' : ''));
    } else if (val('dateFlexibility') && val('dateFlexibility') !== 'Confirmed date') {
      lines.push('Date Status: ' + val('dateFlexibility'));
    }
    if (val('coverage')) lines.push('Expected Coverage: ' + val('coverage'));
    if (val('budget')) lines.push('Estimated Budget: ' + val('budget'));
    if (val('requirements')) lines.push('Requirements: ' + val('requirements'));

    const waUrl = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(lines.join('\n'));
    setStatus('WhatsApp is opening with your enquiry details ready to review — tap Send there to message us.', waUrl);

    const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (!popup) {
      setStatus('If WhatsApp did not open automatically, tap the link below to send your enquiry:', waUrl);
    }
  });
});
