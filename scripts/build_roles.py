#!/usr/bin/env python3
"""Build data/roles.json and static role pages from content/roles/*.md.

Uses only the Python standard library so it runs identically locally and in
GitHub Actions without extra package dependencies.
"""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
ROLES_DIR = ROOT / "content" / "roles"
DATA_OUT = ROOT / "data" / "roles.json"
CAREERS_DIR = ROOT / "careers"
GENERATED_MARKER = "<!-- generated-by: build_roles.py -->"


def unquote_yaml(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == '"' and value[-1] == '"':
        inner = value[1:-1]
        inner = (
            inner.replace(r"\"", '"')
            .replace(r"\n", "\n")
            .replace(r"\t", "\t")
            .replace(r"\\", "\\")
        )
        return inner
    if len(value) >= 2 and value[0] == "'" and value[-1] == "'":
        return value[1:-1].replace("''", "'")
    return value


def parse_scalar(value: str):
    raw = value.strip()
    if raw == "":
        return ""
    if raw in ("true", "True", "TRUE"):
        return True
    if raw in ("false", "False", "FALSE"):
        return False
    if re.fullmatch(r"-?\d+", raw):
        return int(raw)
    return unquote_yaml(raw)


def parse_frontmatter(text: str) -> tuple[dict, str]:
    text = text.replace("\r\n", "\n")
    if not text.startswith("---\n"):
        return {}, text.strip()
    end = text.find("\n---\n", 4)
    if end == -1:
        if text.endswith("\n---"):
            end = len(text) - 4
            body = ""
        else:
            return {}, text.strip()
    else:
        body = text[end + 5 :].strip()

    fm_lines = text[4:end].split("\n")
    data: dict = {}
    i = 0
    while i < len(fm_lines):
        line = fm_lines[i]
        if not line.strip() or line.lstrip().startswith("#"):
            i += 1
            continue
        m = re.match(r"^([A-Za-z0-9_]+)\s*:\s*(.*)$", line)
        if not m:
            i += 1
            continue
        key, rest = m.group(1), m.group(2).strip()
        if rest in ("|", "|-", ">", ">-"):
            fold = rest.startswith(">")
            block_lines: list[str] = []
            i += 1
            indent: int | None = None
            while i < len(fm_lines):
                nxt = fm_lines[i]
                if nxt.strip() == "":
                    block_lines.append("")
                    i += 1
                    continue
                leading = len(nxt) - len(nxt.lstrip(" "))
                if leading == 0 and re.match(r"^[A-Za-z0-9_]+\s*:", nxt):
                    break
                if indent is None:
                    indent = leading
                block_lines.append(nxt[indent:] if len(nxt) >= indent else nxt.lstrip(" "))
                i += 1
            while block_lines and block_lines[-1] == "":
                block_lines.pop()
            if fold:
                data[key] = " ".join(l if l else "\n" for l in block_lines).replace(" \n ", "\n\n")
            else:
                data[key] = "\n".join(block_lines)
            continue

        if rest == "":
            # Check for YAML list items
            items: list[str] = []
            j = i + 1
            while j < len(fm_lines):
                nxt = fm_lines[j]
                if not nxt.strip():
                    j += 1
                    continue
                lm = re.match(r"^\s+-\s+(.*)$", nxt)
                if lm:
                    items.append(str(parse_scalar(lm.group(1))))
                    j += 1
                else:
                    break
            if items:
                data[key] = items
                i = j
                continue
            data[key] = ""
            i += 1
            continue

        data[key] = parse_scalar(rest)
        i += 1

    return data, body


def inline_md(text: str) -> str:
    escaped = html.escape(text, quote=False)
    escaped = re.sub(
        r"\[([^\]]+)\]\((https?://[^)\s]+)\)",
        lambda m: f'<a href="{html.escape(m.group(2), quote=True)}" target="_blank" rel="noopener">{m.group(1)}</a>',
        escaped,
    )
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", escaped)
    return escaped


def markdown_to_html(md: str) -> str:
    if not md:
        return ""
    lines = md.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    para: list[str] = []
    list_type: str | None = None
    list_items: list[str] = []

    def flush_para():
        nonlocal para
        if para:
            out.append("<p>" + " ".join(inline_md(x.strip()) for x in para) + "</p>")
            para = []

    def flush_list():
        nonlocal list_type, list_items
        if list_type and list_items:
            tag = list_type
            items_html = "".join(f"<li>{inline_md(it)}</li>" for it in list_items)
            out.append(f"<{tag}>{items_html}</{tag}>")
        list_type = None
        list_items = []

    for raw in lines:
        line = raw.strip()
        if not line:
            flush_para()
            flush_list()
            continue

        hm = re.match(r"^(#{1,4})\s+(.*)$", line)
        if hm:
            flush_para()
            flush_list()
            level = min(len(hm.group(1)) + 1, 4)
            out.append(f"<h{level}>{inline_md(hm.group(2).strip())}</h{level}>")
            continue

        ul = re.match(r"^[-*]\s+(.*)$", line)
        if ul:
            flush_para()
            if list_type != "ul":
                flush_list()
                list_type = "ul"
            list_items.append(ul.group(1).strip())
            continue

        ol = re.match(r"^\d+\.\s+(.*)$", line)
        if ol:
            flush_para()
            if list_type != "ol":
                flush_list()
                list_type = "ol"
            list_items.append(ol.group(1).strip())
            continue

        flush_list()
        para.append(line)

    flush_para()
    flush_list()
    return "\n".join(out)


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "role"


def render_role_page(role: dict) -> str:
    title = html.escape(role["title"])
    status = html.escape(role["status"])
    summary = html.escape(role["summary"])
    badge_cls = "badge-open" if role["status"].lower() == "open" else "badge-anticipated"
    apply_href = f"../../applications/?role={quote(role['slug'])}"

    facts = [
        ("Employment", role.get("employment_type", "")),
        ("Location", role.get("location", "")),
        ("Preference", role.get("preference", "")),
        ("Travel", role.get("travel", "")),
        ("Compensation", role.get("compensation", "")),
    ]
    facts_html = "\n".join(
        f'      <div class="role-fact"><span>{html.escape(label)}</span><strong>{html.escape(val)}</strong></div>'
        for label, val in facts
        if val
    )

    return f"""<!DOCTYPE html>
{GENERATED_MARKER}
<html lang="en-CA" data-root="../..">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title} | Careers | ARJTECH</title>
  <meta name="description" content="{summary}">
  <link rel="icon" type="image/png" href="../../assets/logo.png">
  <link rel="stylesheet" href="../../assets/styles.css">
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="../../">
      <img src="../../assets/logo.png" width="40" height="40" alt="ARJTECH logo">ARJTECH
    </a>
    <button id="nav-toggle" class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>
    <nav id="main-nav" class="main-nav" aria-label="Primary navigation">
      <a href="../../services/">Services</a>
      <a href="../../about/">About</a>
      <a href="../../careers/" class="active">Careers</a>
      <a href="../../applications/">Applications</a>
      <a href="../../privacy/">Privacy</a>
      <a class="btn" href="../../contact/">Contact</a>
    </nav>
  </div>
</header>

<section class="hero hero-sub">
  <div class="wrap">
    <div class="breadcrumb">
      <a href="../../">Home</a> <span>/</span>
      <a href="../">Careers</a> <span>/</span>
      <span>{title}</span>
    </div>
    <span class="badge {badge_cls}">{status}</span>
    <h1>{title}</h1>
    <p>{summary}</p>
    <div class="btn-row">
      <a class="btn" href="{apply_href}">Apply for this Role</a>
      <a class="btn btn-light-outline" href="../">Back to Careers</a>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="role-facts">
{facts_html}
    </div>

    <div class="role-section">
      {role["description_html"]}
    </div>

    <div class="role-section">
      <h2>Key Responsibilities</h2>
      {role["responsibilities_html"]}
    </div>

    <div class="role-section">
      <h2>Qualifications &amp; Assets</h2>
      {role["qualifications_html"]}
    </div>

    <div class="pkg">
      <div>
        <span class="tag">Interested?</span>
        <h4>Apply for {title}</h4>
        <p>Submit your candidate information and resume (PDF or DOCX) through the ARJTECH careers application process.</p>
      </div>
      <a class="btn" href="{apply_href}">Apply for this Role</a>
    </div>

    <div class="notice-box">
      <h4>Applicant Information &amp; Privacy Notice</h4>
      <p>Please do not include sensitive personal information in your resume or supporting documents that is not required for evaluating your application.</p>
      <p>By submitting an application, you acknowledge that ARJTECH INC. will collect and use the personal information you provide for recruitment and employment-related purposes, including evaluating your qualifications, communicating with you regarding your application, and maintaining appropriate recruitment records. Candidate information may be stored using business systems used by ARJTECH for recruitment administration, with access limited to authorized individuals involved in the recruitment and selection process. See our full <a href="../../privacy/">Privacy Policy</a> for details.</p>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <h4>ARJTECH INC.</h4>
        <p>Security, network, and hybrid cloud architecture for regulated and mission-critical environments. Serving the Calgary Metropolitan Area and clients across Canada.</p>
      </div>
      <div>
        <h4>Explore</h4>
        <ul>
          <li><a href="../../">Home</a></li>
          <li><a href="../../services/">Services</a></li>
          <li><a href="../../about/">About</a></li>
          <li><a href="../../careers/">Careers</a></li>
        </ul>
      </div>
      <div>
        <h4>Connect</h4>
        <ul>
          <li><a href="../../applications/">Job Applications</a></li>
          <li><a href="../../contact/">Contact</a></li>
          <li><a href="../../privacy/">Privacy Policy</a></li>
          <li><a href="https://www.linkedin.com/company/arjtech/" target="_blank" rel="noopener">LinkedIn</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div>&copy; 2026 ARJTECH INC. &middot; A federally incorporated Canadian company</div>
      <div>Calgary Metropolitan Area, Alberta &middot; Canada</div>
    </div>
  </div>
</footer>

<script src="../../assets/site.js"></script>
</body>
</html>
"""


def main() -> None:
    roles: list[dict] = []
    if ROLES_DIR.exists():
        for md_path in sorted(ROLES_DIR.glob("*.md")):
            fm, body = parse_frontmatter(md_path.read_text(encoding="utf-8"))
            title = str(fm.get("title") or md_path.stem).strip()
            slug = slugify(str(fm.get("slug") or md_path.stem))
            status = str(fm.get("status") or "Open").strip()
            active = bool(fm.get("active", True))
            order = fm.get("order", 99)
            try:
                order_int = int(order)
            except (TypeError, ValueError):
                order_int = 99

            responsibilities_md = fm.get("responsibilities", "")
            if isinstance(responsibilities_md, list):
                responsibilities_md = "\n".join(f"- {item}" for item in responsibilities_md)

            qualifications_md = fm.get("qualifications", "")
            if isinstance(qualifications_md, list):
                qualifications_md = "\n".join(f"- {item}" for item in qualifications_md)

            description_md = body or str(fm.get("description") or "")

            roles.append(
                {
                    "slug": slug,
                    "title": title,
                    "status": status,
                    "active": active,
                    "order": order_int,
                    "location": str(fm.get("location") or "Remote - Canada"),
                    "preference": str(fm.get("preference") or ""),
                    "employment_type": str(fm.get("employment_type") or "Full-Time"),
                    "compensation": str(fm.get("compensation") or ""),
                    "travel": str(fm.get("travel") or ""),
                    "summary": str(fm.get("summary") or ""),
                    "description_html": markdown_to_html(description_md),
                    "responsibilities_html": markdown_to_html(str(responsibilities_md)),
                    "qualifications_html": markdown_to_html(str(qualifications_md)),
                    "source_file": md_path.name,
                }
            )

    roles.sort(key=lambda r: (r["order"], r["title"].lower()))

    DATA_OUT.parent.mkdir(parents=True, exist_ok=True)
    DATA_OUT.write_text(json.dumps({"roles": roles}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Clean up previously generated role directories no longer active
    active_slugs = {r["slug"] for r in roles if r["active"]}
    if CAREERS_DIR.exists():
        for sub in CAREERS_DIR.iterdir():
            if not sub.is_dir() or sub.name in ("role",):
                continue
            index_file = sub / "index.html"
            if index_file.exists():
                content = index_file.read_text(encoding="utf-8", errors="ignore")
                if GENERATED_MARKER in content and sub.name not in active_slugs:
                    shutil.rmtree(sub)

    # Render static pages for all active roles
    for role in roles:
        if not role["active"]:
            continue
        role_dir = CAREERS_DIR / role["slug"]
        role_dir.mkdir(parents=True, exist_ok=True)
        (role_dir / "index.html").write_text(render_role_page(role), encoding="utf-8")

    print(f"Built {len(roles)} role(s) -> {DATA_OUT} and {len(active_slugs)} static role page(s).")


if __name__ == "__main__":
    main()
