(function () {
  // -------------------------------------------------------------------------
  // GUARD: Redirect to /careers/ if opened without a ?role= parameter.
  // Works with any base path (GitHub Pages /arjtech-v2/ or www.arjtech.ca/).
  // -------------------------------------------------------------------------
  var _roleParam = new URLSearchParams(window.location.search).get('role');
  if (!_roleParam || !_roleParam.trim()) {
    window.location.replace('../careers/');
    return; // stop all further execution on this page
  }

  /**
   * =========================================================================
   * APPLICATION FORM ENDPOINT CONFIGURATION (FORMSPREE OR WEB3FORMS)
   * =========================================================================
   * 1. Create a free Formspree form (https://formspree.io) that accepts file
   *    uploads (or configure Web3Forms / Getform with multipart/form-data).
   * 2. Paste your form endpoint URL below, replacing 'YOUR_FORMSPREE_ENDPOINT'.
   *    Example: 'https://formspree.io/f/abcdwxyz'
   *    (If using Web3Forms, set endpoint to 'https://api.web3forms.com/submit'
   *     and paste your access_key below.)
   */
  var FORM_CONFIG = {
    provider: 'formspree', // 'formspree' or 'web3forms'
    endpoint: 'https://formspree.io/f/YOUR_FORMSPREE_ENDPOINT',
    web3formsAccessKey: ''
  };

  var MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
  var ALLOWED_EXT = ['.pdf', '.docx'];

  var form = document.getElementById('app-form');
  var roleSelect = document.getElementById('role-select');
  var roleTitleInput = document.getElementById('role-title-hidden');
  var resumeInput = document.getElementById('resume-input');
  var fileMeta = document.getElementById('resume-meta');
  var prefillBanner = document.getElementById('role-prefill-banner');
  var msg = document.getElementById('app-msg');
  if (!form || !roleSelect) return;

  var params = new URLSearchParams(window.location.search);
  var requestedRole = (params.get('role') || '').trim();
  var rolesUrl = window.ARJTECH.assetUrl('data/roles.json');

  function syncRoleTitle() {
    if (!roleTitleInput) return;
    var opt = roleSelect.options[roleSelect.selectedIndex];
    roleTitleInput.value = opt ? opt.textContent : '';
  }

  function applyRoleSelection(roles) {
    if (!requestedRole) return;
    var needle = requestedRole.toLowerCase();
    var matched = null;
    for (var i = 0; i < roleSelect.options.length; i++) {
      var o = roleSelect.options[i];
      if (o.value.toLowerCase() === needle || o.textContent.toLowerCase() === needle) {
        matched = o;
        break;
      }
    }
    if (matched) {
      roleSelect.value = matched.value;
      syncRoleTitle();
      if (prefillBanner) {
        var roleObj = roles.find(function (r) { return r.slug === matched.value; });
        var statusTag = roleObj ? ' (' + roleObj.status + ')' : '';
        prefillBanner.textContent = 'Applying for: ' + matched.textContent + statusTag;
        prefillBanner.style.display = 'block';
      }
    }
  }

  fetch(rolesUrl, { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : { roles: [] }; })
    .then(function (data) {
      var roles = Array.isArray(data && data.roles) ? data.roles.filter(function (x) { return x.active; }) : [];
      if (roles.length) {
        var generalOpt = roleSelect.querySelector('option[value="general"]');
        roles.forEach(function (role) {
          if (!roleSelect.querySelector('option[value="' + CSS.escape(role.slug) + '"]')) {
            var opt = document.createElement('option');
            opt.value = role.slug;
            opt.textContent = role.title + ' (' + role.status + ')';
            if (generalOpt) {
              roleSelect.insertBefore(opt, generalOpt);
            } else {
              roleSelect.appendChild(opt);
            }
          }
        });
      }
      applyRoleSelection(roles);
      syncRoleTitle();
    })
    .catch(function () {
      applyRoleSelection([]);
      syncRoleTitle();
    });

  roleSelect.addEventListener('change', syncRoleTitle);

  if (resumeInput && fileMeta) {
    resumeInput.addEventListener('change', function () {
      var file = resumeInput.files && resumeInput.files[0];
      if (!file) {
        fileMeta.textContent = 'Accepted formats: PDF or DOCX (max 10 MB).';
        return;
      }
      var lower = file.name.toLowerCase();
      var validExt = ALLOWED_EXT.some(function (ext) { return lower.endsWith(ext); });
      if (!validExt) {
        fileMeta.textContent = 'Invalid file type. Please upload a .pdf or .docx file.';
        resumeInput.value = '';
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        fileMeta.textContent = 'File is larger than 10 MB. Please choose a smaller PDF or DOCX.';
        resumeInput.value = '';
        return;
      }
      var kb = Math.max(1, Math.round(file.size / 1024));
      fileMeta.textContent = 'Selected: ' + file.name + ' (' + kb + ' KB)';
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.className = 'msg';
    msg.textContent = '';

    var file = resumeInput && resumeInput.files && resumeInput.files[0];
    if (!file) {
      msg.className = 'msg show error';
      msg.textContent = 'Please attach your resume in PDF or DOCX format before submitting.';
      return;
    }

    if (FORM_CONFIG.endpoint.indexOf('YOUR_FORMSPREE_ENDPOINT') !== -1) {
      msg.className = 'msg show warn';
      msg.innerHTML = 'Application validated locally, but the live form endpoint has not been configured yet. Paste your Formspree endpoint key in <code>assets/applications.js</code> (see <code>ADMIN_SETUP.md</code>) to enable live resume submissions.';
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Submitting Application...';

    var payload = new FormData(form);
    if (FORM_CONFIG.provider === 'web3forms' && FORM_CONFIG.web3formsAccessKey) {
      payload.append('access_key', FORM_CONFIG.web3formsAccessKey);
    }

    fetch(FORM_CONFIG.endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: payload
    })
      .then(function (resp) {
        if (!resp.ok) throw new Error('Submission failed');
        form.reset();
        if (fileMeta) fileMeta.textContent = 'Accepted formats: PDF or DOCX (max 10 MB).';
        msg.className = 'msg show success';
        msg.textContent = 'Thank you for applying to ARJTECH INC. Your application and resume have been submitted.';
      })
      .catch(function () {
        msg.className = 'msg show error';
        msg.textContent = 'Unable to submit right now. Please verify your form configuration or reach us via the Contact page.';
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = 'Submit Application';
      });
  });
})();
