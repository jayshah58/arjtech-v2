# ARJTECH v2 Website

Multi-page static website for **ARJTECH INC.** designed for GitHub Pages and managed via **Pages CMS** (`.pages.yml`).

## Structure

- `/` (`index.html`) — Home overview
- `/services/` — Services, engagement models, and architecture principles
- `/about/` — Company profile, leadership (Jay Shah), platforms, and partners
- `/careers/` — Culture and dynamic open/anticipated role listings
- `/careers/role-1/` & `/careers/role-2/` — Auto-built static role pages (plus `/careers/role/?id=...` dynamic fallback)
- `/applications/` — Job application form with `?role=` pre-selection and PDF/DOCX upload
- `/contact/` — Consultation form migrated from `arjtech-website`
- `/privacy/` — Privacy Policy covering business inquiries and applicant data
- `content/roles/*.md` — Role source files managed via Pages CMS
- `scripts/build_roles.py` — Generates `data/roles.json` and `careers/<slug>/index.html`

See [ADMIN_SETUP.md](ADMIN_SETUP.md) for Pages CMS, form endpoint, and domain setup instructions.
