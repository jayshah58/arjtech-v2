(function () {
  var form = document.getElementById('cf');
  var msg = document.getElementById('cfmsg');
  if (!form || !msg) return;

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbwBMD8AtESffbgUMrqhIqFEdJMdtktxxcWgQFaGV1mF0GHRdTPgXiqUiQ8T-RjDgSrP/exec';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    msg.className = 'msg';
    msg.textContent = '';

    fetch(ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      body: new URLSearchParams(new FormData(form))
    })
      .then(function () {
        form.reset();
        msg.className = 'msg show success';
        msg.textContent = 'Thank you! Your request has been received. We will be in touch shortly.';
      })
      .catch(function () {
        msg.className = 'msg show error';
        msg.textContent = 'Sorry, something went wrong. Please try again or reach us on LinkedIn.';
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = 'Request a Consultation';
      });
  });
})();
