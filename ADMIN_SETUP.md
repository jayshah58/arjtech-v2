# ARJTECH v2 Admin & CMS Setup Guide

This guide explains how to manage careers with **Pages CMS**, configure the **Applications** resume upload endpoint, and map **`GAdmin.arjtech.ca`**.

---

## 1. Connect `jayshah58/arjtech-v2` to Pages CMS (`app.pagescms.org`)

1. Sign in at **[https://app.pagescms.org](https://app.pagescms.org)** using your **GitHub** account (`jayshah58`).
2. Authorize Pages CMS for the **`jayshah58/arjtech-v2`** repository.
3. Open the `arjtech-v2` project in Pages CMS. It automatically reads `.pages.yml` from the repository root and displays the **Career Roles** collection (`content/roles/`).
4. To **add, edit, or hide a role**:
   - **Title**: Role title displayed on `/careers/` and its detail page.
   - **URL Slug**: Short URL segment (e.g., `role-1`, `role-2`, `cloud-security-architect`). The detail page builds at `/careers/<slug>/`.
   - **Status**: `Open` or `Anticipated Opportunity`.
   - **Active (Visible on Site)**: Toggle ON to publish, or OFF to remove from `/careers/` without deleting the file.
   - **Location**, **Location Preference**, **Employment Type**, **Compensation Range**, **Travel Requirements**, **Card Summary**, **Responsibilities**, **Qualifications & Assets**, and **Full Description**.
5. Click **Save** in Pages CMS. Pages CMS commits the Markdown change directly to `main`.

### Automatic Rebuild on GitHub Pages
Whenever a commit touches `content/roles/**`, the GitHub Actions workflow `.github/workflows/build-roles.yml` automatically runs `python scripts/build_roles.py` to:
- Regenerate `data/roles.json` (used dynamically by `/careers/`, `/careers/role/?id=...`, and `/applications/`).
- Build or update static role pages at `/careers/<slug>/index.html` (including `role-1`, `role-2`, and any new role added in the CMS).
- Commit the generated outputs back to `main`, which triggers GitHub Pages to publish the updated site within ~1–2 minutes.

*(Optional local rebuild: run `python scripts/build_roles.py` from the repository root.)*

---

## 2. Configure the Applications Form (`PDF/DOCX` Resume Upload)

The Contact form (`/contact/`) already uses your existing Google Apps Script endpoint. Because static sites need a multipart-friendly endpoint to receive file attachments (`PDF`/`DOCX`), `/applications/` is wired for **Formspree** (or **Web3Forms**):

1. Create a form at **[https://formspree.io](https://formspree.io)** (enable file uploads on the form) and copy your endpoint URL, e.g. `https://formspree.io/f/abcdwxyz`.
2. Open `assets/applications.js` and replace `YOUR_FORMSPREE_ENDPOINT` in `FORM_CONFIG`:
   ```js
   var FORM_CONFIG = {
     provider: 'formspree',
     endpoint: 'https://formspree.io/f/abcdwxyz',
     web3formsAccessKey: ''
   };
   ```
3. Commit and push to `main`.

---

## 3. Mapping `GAdmin.arjtech.ca`

Because `app.pagescms.org` is a hosted GitHub-backed CMS web app (and Pages CMS does not host custom CNAME white-labels on `app.pagescms.org` unless self-hosted), you have two straightforward ways to use **`GAdmin.arjtech.ca`**:

### Option A: Clean Redirect Subdomain (Recommended, Zero Server Maintenance)
1. In your DNS provider (where `arjtech.ca` DNS is hosted), configure a redirect / forwarding rule (e.g., Cloudflare Redirect Rule, DNS provider URL forwarding, or a tiny static GitHub Pages redirect repo on `GAdmin.arjtech.ca`) pointing:
   - `https://GAdmin.arjtech.ca` &rarr; `https://app.pagescms.org/jayshah58/arjtech-v2/main` (or `https://app.pagescms.org`)
2. Visiting `GAdmin.arjtech.ca` immediately opens your ARJTECH CMS login/editor while GitHub OAuth remains securely bound to `app.pagescms.org`.

### Option B: Self-Hosted Pages CMS on `GAdmin.arjtech.ca`
If you prefer `GAdmin.arjtech.ca` in the address bar throughout editing, deploy the open-source Pages CMS Next.js app (e.g., on Vercel or Azure App Service), register your own GitHub OAuth App with callback URL `https://gadmin.arjtech.ca/api/auth/callback/github`, and add a DNS `CNAME` record for `gadmin.arjtech.ca` pointing to that host.

---

## 4. Cutover Later to `www.arjtech.ca`

All links and asset paths in `arjtech-v2` are relative, so the site works cleanly both at `https://jayshah58.github.io/arjtech-v2/` and at `https://www.arjtech.ca/`. When you are ready to switch `www.arjtech.ca` from Google Sites to `arjtech-v2`:
1. Add a `CNAME` file containing `www.arjtech.ca` in the root of `jayshah58/arjtech-v2` (or configure Custom Domain in **GitHub Repository Settings &rarr; Pages**).
2. Update your `www` DNS `CNAME` record to `jayshah58.github.io`.
3. Enable **Enforce HTTPS** in GitHub Pages settings.
