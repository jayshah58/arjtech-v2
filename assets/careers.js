(function () {
  var esc = window.ARJTECH.escapeHtml;
  var rolesUrl = window.ARJTECH.assetUrl('data/roles.json');

  function badgeClass(status) {
    return String(status || '').toLowerCase() === 'open' ? 'badge-open' : 'badge-anticipated';
  }

  function renderCareerList(roles) {
    var listEl = document.getElementById('roles-list');
    if (!listEl) return;

    var activeFilter = 'all';
    var buttons = document.querySelectorAll('.filter-btn');

    function draw() {
      var filtered = roles.filter(function (role) {
        if (!role.active) return false;
        if (activeFilter === 'all') return true;
        return String(role.status || '').toLowerCase() === activeFilter;
      });

      if (!filtered.length) {
        listEl.innerHTML = '<div class="proof"><p>No matching roles are currently listed under this filter. You are still welcome to submit a general application via our <a href="../applications/">Applications page</a>.</p></div>';
        return;
      }

      listEl.innerHTML = filtered.map(function (role) {
        var roleHref = './' + encodeURIComponent(role.slug) + '/';
        var applyHref = '../applications/?role=' + encodeURIComponent(role.slug);
        var compLine = role.compensation ? '<li><strong>Compensation:</strong> ' + esc(role.compensation) + '</li>' : '';
        var prefLine = role.preference ? '<li><strong>Preference:</strong> ' + esc(role.preference) + '</li>' : '';
        return (
          '<article class="card">' +
            '<div>' +
              '<span class="badge ' + badgeClass(role.status) + '">' + esc(role.status) + '</span>' +
              '<h3>' + esc(role.title) + '</h3>' +
              '<p>' + esc(role.summary) + '</p>' +
              '<ul class="role-meta-list">' +
                '<li><strong>Term:</strong> ' + esc(role.employment_type) + '</li>' +
                '<li><strong>Location:</strong> ' + esc(role.location) + '</li>' +
                prefLine +
                compLine +
              '</ul>' +
            '</div>' +
            '<div class="btn-row">' +
              '<a class="btn btn-navy" href="' + roleHref + '">View Role</a>' +
              '<a class="btn btn-outline" href="' + applyHref + '">Apply</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeFilter = btn.getAttribute('data-filter') || 'all';
        draw();
      });
    });

    draw();
  }

  function renderDynamicRole(roles) {
    var host = document.getElementById('dynamic-role-host');
    if (!host) return;

    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var role = roles.find(function (r) { return r.slug === id && r.active; });

    if (!role) {
      host.innerHTML =
        '<div class="proof">' +
          '<h3>Role not found</h3>' +
          '<p>The requested position could not be found or is no longer active. Browse all current and anticipated roles on our <a href="../">Careers page</a>.</p>' +
        '</div>';
      return;
    }

    document.title = role.title + ' | Careers | ARJTECH';
    var titleEl = document.getElementById('dyn-role-title');
    var badgeEl = document.getElementById('dyn-role-badge');
    var summaryEl = document.getElementById('dyn-role-summary');
    if (titleEl) titleEl.textContent = role.title;
    if (badgeEl) {
      badgeEl.textContent = role.status;
      badgeEl.className = 'badge ' + badgeClass(role.status);
    }
    if (summaryEl) summaryEl.textContent = role.summary;

    var applyHref = '../../applications/?role=' + encodeURIComponent(role.slug);
    var facts = [
      ['Employment', role.employment_type],
      ['Location', role.location],
      ['Preference', role.preference],
      ['Travel', role.travel],
      ['Compensation', role.compensation]
    ].filter(function (f) { return Boolean(f[1]); });

    host.innerHTML =
      '<div class="role-facts">' +
        facts.map(function (f) {
          return '<div class="role-fact"><span>' + esc(f[0]) + '</span><strong>' + esc(f[1]) + '</strong></div>';
        }).join('') +
      '</div>' +
      '<div class="role-section">' + (role.description_html || '') + '</div>' +
      '<div class="role-section"><h2>Key Responsibilities</h2>' + (role.responsibilities_html || '') + '</div>' +
      '<div class="role-section"><h2>Qualifications &amp; Assets</h2>' + (role.qualifications_html || '') + '</div>' +
      '<div class="pkg">' +
        '<div><span class="tag">Interested?</span><h4>Apply for ' + esc(role.title) + '</h4><p>Submit your candidate details and resume (PDF or DOCX) through the ARJTECH applications portal.</p></div>' +
        '<a class="btn" href="' + applyHref + '">Apply for this Role</a>' +
      '</div>' +
      '<div class="notice-box">' +
        '<h4>Applicant Information &amp; Privacy Notice</h4>' +
        '<p>Please do not include sensitive personal information in your resume or supporting documents that is not required for evaluating your application. By submitting an application, you acknowledge that ARJTECH INC. will collect and use the personal information you provide for recruitment and employment-related purposes in accordance with our <a href="../../privacy/">Privacy Policy</a>.</p>' +
      '</div>';
  }

  fetch(rolesUrl, { cache: 'no-store' })
    .then(function (resp) {
      if (!resp.ok) throw new Error('Failed to load role data');
      return resp.json();
    })
    .then(function (data) {
      var roles = Array.isArray(data && data.roles) ? data.roles : [];
      renderCareerList(roles);
      renderDynamicRole(roles);
    })
    .catch(function () {
      var listEl = document.getElementById('roles-list');
      if (listEl) {
        listEl.innerHTML = '<div class="proof"><p>Unable to load dynamic role listings right now. View our featured roles: <a href="./role-1/">Security Service Delivery Lead</a> and <a href="./role-2/">Senior Security &amp; Infrastructure Engineer</a>.</p></div>';
      }
    });
})();
