import { randomUUID } from 'node:crypto'

export function initDynamicSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      hours TEXT DEFAULT '',
      whatsapp TEXT DEFAULT '',
      contact_person TEXT DEFAULT '',
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title_en TEXT NOT NULL,
      title_te TEXT DEFAULT '',
      title_hi TEXT DEFAULT '',
      subtitle_en TEXT DEFAULT '',
      content_en TEXT DEFAULT '',
      content_te TEXT DEFAULT '',
      content_hi TEXT DEFAULT '',
      sections_json TEXT DEFAULT '[]',
      seo_title TEXT DEFAULT '',
      seo_desc TEXT DEFAULT '',
      status TEXT DEFAULT 'published',
      version INTEGER DEFAULT 1,
      updated_by TEXT DEFAULT 'System',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS page_revisions (
      id TEXT PRIMARY KEY,
      page_id TEXT NOT NULL,
      version INTEGER NOT NULL,
      content_en TEXT DEFAULT '',
      saved_by TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      department TEXT DEFAULT 'General Enquiry',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      attachment_url TEXT DEFAULT '',
      preferred_contact TEXT DEFAULT 'email',
      status TEXT DEFAULT 'Received',
      admin_note TEXT DEFAULT '',
      replies_json TEXT DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ad_packages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'Digital',
      placement TEXT DEFAULT 'Homepage Banner',
      duration TEXT DEFAULT '7 Days',
      price_note TEXT DEFAULT 'Contact for quote',
      districts TEXT DEFAULT 'All Telangana',
      description TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ad_enquiries (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      business_name TEXT NOT NULL,
      contact_person TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT NOT NULL,
      ad_type TEXT DEFAULT 'Homepage Banner',
      duration TEXT DEFAULT '',
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      budget TEXT DEFAULT '',
      locations TEXT DEFAULT 'Hyderabad',
      notes TEXT DEFAULT '',
      attachment_url TEXT DEFAULT '',
      status TEXT DEFAULT 'Received',
      admin_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS job_vacancies (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      department TEXT DEFAULT 'Editorial',
      location TEXT DEFAULT 'Hyderabad',
      employment_type TEXT DEFAULT 'Full-time',
      experience TEXT DEFAULT '',
      qualifications TEXT DEFAULT '',
      responsibilities TEXT DEFAULT '',
      skills TEXT DEFAULT '',
      deadline TEXT DEFAULT '',
      salary_range TEXT DEFAULT 'Competitive / Based on experience',
      status TEXT DEFAULT 'open',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      job_id TEXT DEFAULT '',
      job_title TEXT DEFAULT '',
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      mobile TEXT DEFAULT '',
      district TEXT DEFAULT 'Hyderabad',
      education TEXT DEFAULT '',
      experience TEXT DEFAULT '',
      languages TEXT DEFAULT 'Telugu, English',
      resume_url TEXT DEFAULT '',
      portfolio_url TEXT DEFAULT '',
      cover_letter TEXT DEFAULT '',
      status TEXT DEFAULT 'Received',
      admin_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policies (
      slug TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_te TEXT DEFAULT '',
      title_hi TEXT DEFAULT '',
      body_en TEXT NOT NULL,
      body_te TEXT DEFAULT '',
      body_hi TEXT DEFAULT '',
      version TEXT DEFAULT '1.0',
      effective_date TEXT DEFAULT '',
      updated_by TEXT DEFAULT 'Editorial Board',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS policy_versions (
      id TEXT PRIMARY KEY,
      policy_slug TEXT NOT NULL,
      version TEXT NOT NULL,
      body_en TEXT NOT NULL,
      updated_by TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fact_check_submissions (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      claim TEXT NOT NULL,
      source_url TEXT DEFAULT '',
      screenshot_url TEXT DEFAULT '',
      details TEXT DEFAULT '',
      contact TEXT DEFAULT '',
      status TEXT DEFAULT 'Under Review',
      admin_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS correction_requests (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      article_url TEXT DEFAULT '',
      category TEXT DEFAULT 'Incorrect information',
      description TEXT NOT NULL,
      suggested TEXT DEFAULT '',
      attachment_url TEXT DEFAULT '',
      contact TEXT DEFAULT '',
      status TEXT DEFAULT 'Submitted',
      resolution_note TEXT DEFAULT '',
      publish_public INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS grievances (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      mobile TEXT DEFAULT '',
      category TEXT DEFAULT 'Published news complaint',
      article_url TEXT DEFAULT '',
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      attachment_url TEXT DEFAULT '',
      preferred_comm TEXT DEFAULT 'email',
      priority TEXT DEFAULT 'normal',
      status TEXT DEFAULT 'Received',
      assigned_to TEXT DEFAULT '',
      updates_json TEXT DEFAULT '[]',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS privacy_requests (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      type TEXT DEFAULT 'data_access',
      name TEXT DEFAULT '',
      email TEXT NOT NULL,
      details TEXT DEFAULT '',
      status TEXT DEFAULT 'Received',
      admin_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS footer_sections (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      links_json TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1
    );
  `)

  seedDynamicDefaults(db)
}

function seedDynamicDefaults(db) {
  const now = Date.now()
  const today = new Date().toISOString().slice(0, 10)

  // Departments (honest defaults — no fabricated phone numbers)
  if (db.prepare('SELECT COUNT(*) as c FROM departments').get().c === 0) {
    const ins = db.prepare('INSERT OR IGNORE INTO departments (id, slug, name, email, hours, description, sort_order) VALUES (?,?,?,?,?,?,?)')
    const depts = [
      ['General Enquiry', 'contact@telanganaecho.in', 'Mon–Sat, 9:00 AM – 7:00 PM IST', 'General questions and assistance'],
      ['Editorial Department', 'news@telanganaecho.in', '24×7 News Desk', 'Press releases, story leads and editorial queries'],
      ['News Submission', 'news@telanganaecho.in', '24×7 Citizen Desk', 'Send verified local reports and documents'],
      ['Advertising Department', 'ads@telanganaecho.in', 'Mon–Sat, 10:00 AM – 6:00 PM IST', 'Digital banners, e-Paper ads and sponsorships'],
      ['Technical Support', 'support@telanganaecho.in', 'Mon–Sat, 9:00 AM – 6:00 PM IST', 'Website, app, e-Paper or login issues'],
      ['Careers', 'careers@telanganaecho.in', 'Mon–Fri, 10:00 AM – 6:00 PM IST', 'Recruitment and internships'],
      ['Corrections', 'corrections@telanganaecho.in', '24×7 Desk', 'Report factual errors or outdated information'],
      ['Grievances', 'grievance@telanganaecho.in', 'Mon–Sat, 10:00 AM – 6:00 PM IST', 'Formal editorial or content complaints'],
      ['Business Partnerships', 'contact@telanganaecho.in', 'Mon–Fri, 10:00 AM – 6:00 PM IST', 'Syndication and media partnerships']
    ]
    depts.forEach(([name, email, hours, desc], i) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      ins.run(slug, slug, name, email, hours, desc, i + 1)
    })
  }

  // Dynamic About page
  if (db.prepare('SELECT COUNT(*) as c FROM pages').get().c === 0) {
    db.prepare(`
      INSERT INTO pages (id, slug, title_en, title_te, title_hi, subtitle_en, content_en, sections_json, status, version, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      'page-about', 'about',
      'About Telangana Echo Media',
      'తెలంగాణ ఎకో మీడియా గురించి',
      'तेलंगाना इको मीडिया के बारे में',
      'ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని',
      'Telangana Echo Media is an independent regional digital newsroom delivering journalism in Telugu, English, and Hindi across all 33 districts of Telangana. Our platform brings together digital reporting, our daily broadsheet e-Paper (తెలంగాణ ఎకో), TE LIVE broadcasts, ground reports, fact checks, and citizen journalism.',
      JSON.stringify([
        { id: 'mission', heading: 'Our Mission', body: 'To amplify verified local voices across Telangana through accurate, accessible, multilingual journalism that serves citizens first.' },
        { id: 'vision', heading: 'Our Vision', body: 'A trusted regional public-interest newsroom uniting digital speed, newspaper depth, and transparent editorial standards.' },
        { id: 'values', heading: 'Core Journalism Values', body: 'Accuracy before speed • Editorial independence • Right of reply • Transparent corrections • Respect for privacy and citizen dignity.' },
        { id: 'coverage', heading: 'District & Platform Network', body: 'Coverage organized across all 33 Telangana districts, powered by TE LIVE, TE Ground, TE Expose, TE Fact Check, TE Radio, and our daily digital e-Paper (తెలంగాణ ఎకో).' }
      ]),
      'published', 1, now, now
    )
  }

  // Ad Packages (honest pricing — configurable by Admin)
  if (db.prepare('SELECT COUNT(*) as c FROM ad_packages').get().c === 0) {
    const ins = db.prepare('INSERT OR IGNORE INTO ad_packages (id, name, category, placement, duration, price_note, districts, description, sort_order) VALUES (?,?,?,?,?,?,?,?,?)')
    ;[
      ['pkg-hp', 'Homepage Banner', 'Digital', 'Homepage Top / Mid Banner', '7 / 15 / 30 Days', 'Request quote', 'All Telangana or selected districts', 'High-visibility display banner across desktop and mobile readers.', 1],
      ['pkg-epaper-front', 'e-Paper Front Page Ad', 'Newspaper', 'తెలంగాణ ఎకో Front Page', 'Daily / Weekly', 'Request quote', 'State or District Edition', 'Prominent broadsheet display ad in downloadable PDF and online e-Paper.', 2],
      ['pkg-epaper-inner', 'e-Paper Inner Page Ad', 'Newspaper', 'తెలంగాణ ఎకో Inner Pages', 'Daily / Weekly', 'Request quote', 'Selected districts', 'Cost-effective print-style placement alongside news columns.', 3],
      ['pkg-sponsored', 'Sponsored Article', 'Content', 'Clearly Labelled Feature', 'Permanent / Campaign', 'Request quote', 'All Telangana', 'Dedicated brand story published with clear "Sponsored" disclosure.', 4],
      ['pkg-live', 'TE LIVE Broadcast Sponsor', 'Broadcast', 'Live Overlay / Programme Slot', 'Per Show / Monthly', 'Request quote', 'All Telangana', 'Integrated branding during scheduled TE LIVE bulletins and debates.', 5],
      ['pkg-social', 'Social Media Promotion', 'Social', 'Instagram, YouTube, WhatsApp', 'Campaign', 'Request quote', 'Regional Audience', 'Branded poster and story promotion across official Telangana Echo channels.', 6],
      ['pkg-local', 'Local Business Package', 'Local', 'District Section + e-Paper', '30 Days', 'Request quote', 'Single District', 'Designed for regional businesses, institutions, and community events.', 7]
    ].forEach(row => ins.run(...row))
  }

  // Job Vacancies (editable open listings — zero invented salaries)
  if (db.prepare('SELECT COUNT(*) as c FROM job_vacancies').get().c === 0) {
    const ins = db.prepare('INSERT OR IGNORE INTO job_vacancies (id, slug, title, department, location, employment_type, experience, qualifications, responsibilities, skills, deadline, salary_range, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    ;[
      ['job-1', 'district-correspondent-telangana', 'District Correspondent', 'Editorial', 'Across 33 Telangana Districts', 'Full-time / Stringer', '1–3 years preferred', 'Graduate in Journalism, Mass Communication, or any discipline with strong Telugu writing.', 'Cover district governance, civic problems, agriculture, and breaking news with verified photo/video.', 'Telugu typing, smartphone reporting, fact checking, field interviewing', '', 'Negotiable / Based on experience', 'open', now],
      ['job-2', 'sub-editor-trilingual', 'Sub Editor (Telugu / English)', 'Editorial Desk', 'Hyderabad', 'Full-time', '2+ years', 'Degree in Journalism or relevant editorial background.', 'Review reporter drafts, write sharp headlines, verify sources, and prepare e-Paper layouts.', 'Copy editing, translation, SEO headlines, CMS workflows', '', 'Negotiable / Based on experience', 'open', now],
      ['job-3', 'video-editor-broadcast', 'Video Editor & Broadcast Operator', 'Video & TE LIVE', 'Hyderabad', 'Full-time', '1–3 years', 'Diploma or Degree in Media Production or equivalent portfolio.', 'Edit ground report packages, short vertical news videos, and assist with OBS live broadcasts.', 'Premiere Pro / DaVinci Resolve, OBS Studio, YouTube Live, audio mixing', '', 'Negotiable / Based on experience', 'open', now],
      ['job-4', 'journalism-internship', 'Editorial & Digital News Intern', 'Internship', 'Hyderabad / Remote', 'Internship', 'Freshers welcome', 'Pursuing or completed degree in Journalism, Literature, or Digital Media.', 'Assist with research, fact-check monitoring, social cards, and district story formatting.', 'Telugu/English comprehension, curiosity, accuracy', '', 'Stipend discussed at interview', 'open', now]
    ].forEach(row => ins.run(...row))
  }

  // Structured Policies (editable from Admin -> Policies with auto-versioning!)
  if (db.prepare('SELECT COUNT(*) as c FROM policies').get().c === 0) {
    const ins = db.prepare('INSERT OR IGNORE INTO policies (slug, title_en, title_te, title_hi, body_en, version, effective_date, updated_at) VALUES (?,?,?,?,?,?,?,?)')
    const policies = [
      ['editorial-policy', 'Editorial Policy', 'సంపాదకీయ విధానం', 'संपादकीय नीति',
        `## Editorial Principles\nTelangana Echo publishes independent, verified, public-interest journalism in Telugu, English, and Hindi.\n\n## Accuracy & Fairness\nEvery story must be reviewed for factual accuracy, balanced context, and right of reply before publication. Rumours and unverified forwards are never published as fact.\n\n## Source Verification\nPrimary official documents, direct interviews, and on-ground corroboration take precedence over secondary claims. Anonymous sources are used only when public interest outweighs disclosure risk and are vetted by a senior editor.\n\n## Editorial Independence\nNewsroom decisions are independent of commercial sponsorships, advertisers, and political organisations. Sponsored features are clearly labelled.\n\n## AI-Assisted Journalism\nAI tools such as Echo AI may assist with grammar, translation drafts, summaries, or headline options. All AI-assisted output requires human editorial verification prior to publication. AI is never permitted to fabricate quotes, statistics, or sources.\n\n## Image & Video Authenticity\nOriginal photographs are preserved in our archive. Minor exposure/crop adjustments and privacy blurring (faces/number plates where legally or ethically required) are logged as derivatives. Manipulative edits are prohibited.\n\n## Approval Process\nReporters submit drafts to the Editorial Review Queue. Authorised Editors or Chief Editors approve, request corrections, or publish.`
      ],
      ['fact-check-policy', 'Fact Checking Policy', 'ఫ్యాక్ట్ చెక్ విధానం', 'फैक्ट चेक नीति',
        `## Verification Methodology\nWe monitor viral messages, public statements, screenshots, and videos circulating across Telangana and verify them against primary records.\n\n## Rating Definitions\n- **Verified**: Supported by authoritative primary records or multiple independent credible sources.\n- **Misleading**: Contains accurate fragments presented out of context or exaggerated to create a false impression.\n- **False**: Contradicted by official Government Orders, verified records, or eyewitness evidence.\n- **Missing Context**: Requires critical background information to avoid misinterpretation.\n- **Unverified / Under Review**: Insufficient primary evidence yet available to reach a verdict.\n\n## Photo & Video Verification\nWe check original upload timestamps, metadata where available, landmarks, reverse image matches, and audio consistency.\n\n## Editorial Review\nFact-check verdicts are reviewed by editors before publication. AI tools may help list claims to check but never publish verdicts independently.`
      ],
      ['corrections-policy', 'Corrections Policy', 'సవరణల విధానం', 'सुधार नीति',
        `## Commitment to Transparency\nWhen Telangana Echo makes a factual error, we correct it promptly, transparently, and visibly.\n\n## How to Request a Correction\nReaders can submit a correction request using the form on this page or directly from any article via the "Report Error" button. Every request receives a tracking reference ID.\n\n## Types of Errors Covered\nFactual errors, misspelled names or designations, incorrect dates/numbers, wrong photographs, misleading headlines, missing context, translation mistakes, and broken links.\n\n## Public Correction Notices\nSubstantive factual corrections include a visible correction box on the affected article showing the updated date and explanation of what changed, while preserving internal revision history.`
      ],
      ['privacy', 'Privacy Policy', 'గోప్యతా విధానం', 'गोपनीयता नीति',
        `## Information We Collect\nTelangana Echo stores language, theme, district, font-size, and bookmark preferences locally in your browser (localStorage). Optional contact details are stored only when you voluntarily submit a form, newsletter signup, comment, job application, or grievance.\n\n## Cookies & Local Storage\nStrictly necessary session cookies are used only for authenticated newsroom staff (/admin, /editor, /reporter). Use the Cookie Preference Manager on this page to manage optional preferences.\n\n## Purpose of Collection\nSubmissions are used strictly for journalistic verification, responding to enquiries, processing applications, or fulfilling statutory grievance obligations.\n\n## Data Requests\nYou may submit a personal data access or deletion request using the interactive form below. Identity verification is required before private records are disclosed or removed.\n\n## Third-Party Services\nFonts (Google Fonts), weather (Open-Meteo), and optional live video embeds (YouTube) operate under their respective privacy terms.`
      ],
      ['terms', 'Terms and Conditions', 'నిబంధనలు & షరతులు', 'नियम एवं शर्तें',
        `## Website Usage\nBy accessing Telangana Echo, you agree to use published content lawfully and refrain from automated scraping, spam, or abusive behaviour.\n\n## Intellectual Property & Content Ownership\nArticles, photographs, graphics, brand marks, broadcasts, and e-Paper layouts published by Telangana Echo Media are protected by applicable copyright law. Short quotations must credit Telangana Echo with a link to the original article.\n\n## Comments & User Submissions\nReader comments and Citizen Desk submissions are moderated before public display. You warrant that submitted media is original or authorised for journalistic use.\n\n## Newspaper Downloads\ne-Paper PDFs and single-article clippings are provided for personal reading and sharing with attribution intact.\n\n## External Links\nLinks to third-party platforms (such as YouTube, WhatsApp, or official government portals) are provided for convenience. Telangana Echo is not responsible for external site policies.\n\n## Changes to Terms\nUpdated terms are published on this page with an effective date and version history.`
      ],
      ['grievance', 'Grievance Contact', 'ఫిర్యాదుల విభాగం', 'शिकायत निवारण',
        `## Grievance Redressal Mechanism\nTelangana Echo Media provides a structured, trackable process for readers to raise complaints regarding published news, privacy, copyrights, photographs, advertisements, or staff conduct.\n\n## Grievance Officer\nConfigure your official Grievance Officer name, designation, and email inside Admin → Settings. No placeholder phone numbers or unverified statutory details are displayed.\n\n## How Complaints Are Processed\n1. Submit your complaint with optional supporting documents.\n2. Receive a unique reference number (format: TE-GRV-2026-XXXXXX).\n3. Track status securely at /track-complaint using your Reference ID + Email/Mobile verification.\n4. Authorised officers review, update status, and respond within the resolution log.`
      ]
    ]
    policies.forEach(([slug, en, te, hi, body]) => {
      ins.run(slug, en, te, hi, body, '1.0', today, now)
    })
  }

  // Dynamic Mega Footer Sections
  if (db.prepare('SELECT COUNT(*) as c FROM footer_sections').get().c === 0) {
    const ins = db.prepare('INSERT OR IGNORE INTO footer_sections (id, title, links_json, sort_order, active) VALUES (?,?,?,?,1)')
    ;[
      ['sec-news', 'News', [
        ['Latest News', '/category/latest-news'], ['Breaking News', '/category/breaking-news'],
        ['Telangana', '/category/telangana'], ['Hyderabad', '/category/hyderabad'],
        ['Districts', '/districts'], ['Politics', '/category/politics'],
        ['National', '/category/national'], ['Business', '/category/business'],
        ['Agriculture', '/category/agriculture'], ['Sports', '/category/sports'], ['Education', '/category/education']
      ], 1],
      ['sec-org', 'Organization', [
        ['About Us', '/page/about'], ['Contact Us', '/page/contact'],
        ['Our Team', '/page/team'], ['Advertise With Us', '/page/advertise'],
        ['Careers', '/page/careers'], ['Social Channels', '/page/social'], ['RSS Feed', '/page/rss']
      ], 2],
      ['sec-policies', 'Policies & Ethics', [
        ['Editorial Policy', '/page/editorial-policy'], ['Fact Checking Policy', '/page/fact-check-policy'],
        ['Corrections Policy', '/page/corrections-policy'], ['Privacy Policy', '/page/privacy'],
        ['Terms and Conditions', '/page/terms'], ['Grievance Contact', '/page/grievance']
      ], 3],
      ['sec-services', 'Digital Services', [
        ['Live TV (TE LIVE)', '/live'], ['e-Paper (తెలంగాణ ఎకో)', '/epaper'],
        ['TE Radio', '/radio'], ['Fact Check Centre', '/fact-check'],
        ['Submit News / Citizen Desk', '/submit-news'], ['Track Complaint', '/track-complaint']
      ], 4]
    ].forEach(([id, title, links, ord]) => {
      ins.run(id, title, JSON.stringify(links.map(([label, href]) => ({ label, href }))), ord)
    })
  }
}

export function genRefId(prefix, db, table) {
  const count = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get().c
  const yr = new Date().getFullYear()
  return `${prefix}-${yr}-${String(count + 1).padStart(6, '0')}`
}

export function createAdminNotification(db, title, body, link = '/admin/inbox') {
  db.prepare('INSERT INTO editorial_notifications (id, user_id, title, body, link, is_read, created_at) VALUES (?,?,?,?,?,0,?)')
    .run(randomUUID(), '', String(title).slice(0, 120), String(body).slice(0, 240), link, Date.now())
}
