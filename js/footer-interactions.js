// Client-side interactions for Igloo Himalaya Treks Reference-Matched Footer
(function () {
  var currentScript = document.currentScript || (function () {
    var scripts = document.querySelectorAll('script[src*="footer-interactions.js"]');
    return scripts.length ? scripts[scripts.length - 1] : null;
  })();

  function loadChatbotScript() {
    if (window.__iglooChatbotLoaded) return;
    window.__iglooChatbotLoaded = true;
    var chatbotSrc = 'js/chatbot.js?v=1';
    if (currentScript && currentScript.src) {
      chatbotSrc = currentScript.src.replace(/footer-interactions\.js(?:\?.*)?$/i, 'chatbot.js?v=1');
    }
    var s = document.createElement('script');
    s.defer = true;
    s.src = chatbotSrc;
    document.body.appendChild(s);
  }

  function initFooterInteractions() {
    loadChatbotScript();
    const newsletterForm = document.getElementById('ref-newsletter-form');
    const feedbackEl = document.getElementById('ref-newsletter-feedback');

    if (newsletterForm && feedbackEl) {
      newsletterForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = newsletterForm.querySelector('input[type="email"]');
        const email = emailInput ? emailInput.value.trim() : '';

        if (!email || !email.includes('@') || !email.includes('.')) {
          feedbackEl.textContent = 'Please enter a valid email address.';
          feedbackEl.className = 'ref-newsletter-feedback error';
          return;
        }

        // Transmit newsletter subscription to info@igloohimalayatreks.com
        const emailPayload = {
          "Subscription Type": "Himalayan Trail Notes Newsletter",
          "Subscriber Email": email,
          "Source Page URL": window.location.href,
          "Subscribed At (NPT)": new Date().toLocaleString('en-US', { timeZone: 'Asia/Kathmandu' }) + ' (NPT)',
          "_subject": `[Newsletter Subscription] ${email}`,
          "_replyto": email,
          "_template": "table",
          "_captcha": "false"
        };

        try {
          const w3Body = new FormData();
          w3Body.append('access_key', 'b89a642c-e9fc-44e2-8c4a-1151cab82ce5');
          w3Body.append('from_name', 'Igloo Himalaya Treks');
          w3Body.append('subject', emailPayload._subject);
          w3Body.append('name', 'Newsletter Subscriber');
          w3Body.append('email', email);
          w3Body.append('replyto', email);
          w3Body.append('message', `Newsletter signup from ${email}`);
          Object.entries(emailPayload).forEach(([k, v]) => {
            if (!k.startsWith('_') && v !== undefined && v !== null) w3Body.append(k, String(v));
          });

          fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Accept': 'application/json' },
            body: w3Body
          })
            .then((res) => res.json().catch(() => null).then((d) => ({ ok: res.ok, d })))
            .then(({ ok, d }) => {
              if (ok && d && (d.success === true || d.success === 'true')) return;
              return fetch('https://formsubmit.co/ajax/info@igloohimalayatreks.com', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
                },
                body: JSON.stringify(emailPayload)
              });
            })
            .catch((err) => {
              console.warn('Web3Forms newsletter fallback notice:', err);
            });
        } catch (err) {
          console.warn('Direct email dispatch notice:', err);
        }

        // Display accessible confirmation
        feedbackEl.textContent = 'Thank you for subscribing! Himalayan Trail Notes are on their way.';
        feedbackEl.className = 'ref-newsletter-feedback success';
        newsletterForm.reset();

        // Reset feedback after 6 seconds
        setTimeout(() => {
          feedbackEl.style.display = 'none';
          feedbackEl.className = 'ref-newsletter-feedback';
          feedbackEl.textContent = '';
        }, 6000);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFooterInteractions);
  } else {
    initFooterInteractions();
  }
})();
