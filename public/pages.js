// =====================================================================
// Telangana Echo — Dynamic Organization, Policies, Tracker & Mega Footer
// Loads live data from /api/org/bootstrap (ZERO fake stats or contacts)
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const ms = n => `<span class="ms" aria-hidden="true">${n}</span>`

  let orgCache = null
  async function loadOrg(force = false) {
    if (orgCache && !force) return orgCache
    const r = await fetch('/api/org/bootstrap')
    if (r.ok) orgCache = await r.json()
    return orgCache
  }

  function renderMarkdownLite(txt) {
    return String(txt || '').split(/\n\n+/).map(blk => {
      const b = blk.trim()
      if (b.startsWith('## ')) return `<h2 id="${esc(b.slice(3).toLowerCase().replace(/[^a-z0-9]+/g, '-'))}" style="font-family:var(--font-serif);margin:20px 0 8px">${esc(b.slice(3))}</h2>`
      if (b.startsWith('- ')) return `<ul style="margin:6px 0 12px;padding-left:20px">${b.split('\n').map(l => `<li>${esc(l.replace(/^- /, '').replace(/\*\*/g, ''))}</li>`).join('')}</ul>`
      return `<p style="line-height:1.72;margin:0 0 12px">${esc(b)}</p>`
    }).join('')
  }

  function policyHeadings(txt) {
    return String(txt || '').split('\n').filter(l => l.startsWith('## ')).map(l => {
      const title = l.slice(3).trim()
      return { title, id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
    })
  }

  function heroBanner(icon, title, subtitle, badge = 'TELANGANA ECHO') {
    return `
      <section class="dyn-hero">
        <div class="dyn-hero-inner">
          <span class="badge">${esc(badge)}</span>
          <h1>${ms(icon)} ${esc(title)}</h1>
          <p>${esc(subtitle)}</p>
        </div>
      </section>`
  }

  function breadcrumb(label) {
    return `<nav class="dyn-crumb" aria-label="Breadcrumb"><a href="/" data-nav="/">Home</a> <span>/</span> <strong>${esc(label)}</strong></nav>`
  }

  function renderAbout(org) {
    const s = org.settings
    const st = org.stats
    const page = (org.pages || []).find(p => p.slug === 'about')
    const sections = page?.sections || []
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('About Us')}
        ${heroBanner('business', page?.title_en || 'About Telangana Echo Media', page?.subtitle_en || s.taglineTe, 'ABOUT US')}
        <div class="dyn-stats-grid">
          <div class="dyn-stat"><strong>${st.articles}</strong><span>Published Articles</span></div>
          <div class="dyn-stat"><strong>${st.reporters}</strong><span>Active Staff</span></div>
          <div class="dyn-stat"><strong>${st.districtsCovered} / ${st.districtsTotal}</strong><span>Districts Covered</span></div>
          <div class="dyn-stat"><strong>${st.epapers}</strong><span>Published e-Papers</span></div>
          <div class="dyn-stat"><strong>${st.videos}</strong><span>Video Reports</span></div>
        </div>
        <div class="panel" style="margin:20px 0">
          <h2 style="font-family:var(--font-serif);margin-top:0">Our Brand Story</h2>
          <p style="line-height:1.78;font-size:16px">${esc(page?.content_en || s.aboutUs)}</p>
          <div class="row wrap" style="margin-top:16px;gap:10px">
            <a href="/page/contact" data-nav="/page/contact" class="btn btn-primary">${ms('contact_support')} Contact Newsroom</a>
            <a href="/page/team" data-nav="/page/team" class="btn btn-navy">${ms('groups')} Meet Our Team</a>
            <a href="/page/careers" data-nav="/page/careers" class="btn btn-outline">${ms('work')} Join Our Organization</a>
          </div>
        </div>
        <div class="news-grid-2">
          ${sections.map(sec => `<div class="panel"><h3 style="margin-top:0;font-family:var(--font-serif)">${esc(sec.heading)}</h3><p class="muted" style="line-height:1.68;margin:0">${esc(sec.body)}</p></div>`).join('')}
        </div>
        <section class="ed-section">
          <div class="ed-section-head"><h2 class="ed-section-title">Leadership &amp; Newsroom Team</h2><span class="ed-section-rule"></span><a href="/page/team" data-nav="/page/team" class="ed-section-link">View All</a></div>
          <div class="news-grid-4">
            ${org.team.slice(0, 4).map(u => `
              <a href="/author/${esc(u.slug)}" data-nav="/author/${esc(u.slug)}" class="panel" style="text-align:center">
                <div class="team-avatar">${esc((u.name || 'T')[0].toUpperCase())}</div>
                <strong style="display:block;margin-top:8px">${esc(u.name)}</strong>
                <div class="kicker">${esc(u.roleLabel)}</div>
                <small class="muted">${esc(u.district)} • ${u.articleCount} stories</small>
              </a>`).join('')}
          </div>
        </section>
      </main>`
  }

  function renderContact(org) {
    const depts = org.departments || []
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Contact Us')}
        ${heroBanner('contact_support', 'Contact Telangana Echo', 'Reach the right department directly or track an existing enquiry reference ID.', 'CONTACT CENTRE')}
        <div class="news-grid-3" style="margin-bottom:22px">
          ${depts.map(d => `
            <div class="panel">
              <strong style="font-size:15px;display:block">${esc(d.name)}</strong>
              <p class="muted" style="font-size:12.5px;margin:4px 0 8px">${esc(d.description)}</p>
              ${d.email ? `<div style="font-size:13px"><a href="mailto:${esc(d.email)}" style="color:var(--accent);font-weight:600">${esc(d.email)}</a></div>` : ''}
              ${d.phone ? `<div style="font-size:13px">${esc(d.phone)}</div>` : ''}
              ${d.hours ? `<small class="muted" style="display:block;margin-top:4px">${esc(d.hours)}</small>` : ''}
            </div>`).join('')}
        </div>
        <div class="article-page">
          <form id="dyn-contact-form" class="article-main">
            <h2 style="margin-top:0;font-family:var(--font-serif)">Send an Enquiry</h2>
            <div class="news-grid-2">
              <div><label class="field-label">Full Name *</label><input name="name" required></div>
              <div><label class="field-label">Email Address *</label><input name="email" type="email" required></div>
              <div><label class="field-label">Mobile Number</label><input name="phone"></div>
              <div><label class="field-label">Department *</label><select name="department">${depts.map(d => `<option>${esc(d.name)}</option>`).join('')}</select></div>
            </div>
            <label class="field-label">Subject *</label><input name="subject" required>
            <label class="field-label">Message *</label><textarea name="message" rows="5" required></textarea>
            <label class="field-label">Attachment (PDF/Image, max 6 MB)</label><input type="file" id="cnt-file" accept=".pdf,image/*">
            <div id="cnt-file-st" class="muted" style="font-size:12px"></div>
            <button type="submit" class="btn btn-primary btn-lg" style="margin-top:12px">${ms('send')} Submit Enquiry</button>
            <div id="dyn-contact-out" style="margin-top:12px"></div>
          </form>
          <aside class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">Track Enquiry Status</h3>
            <form id="dyn-track-form" style="display:grid;gap:8px">
              <input name="ref" placeholder="TE-MSG-2026-000001" required>
              <input name="verify" placeholder="Matching email address" required>
              <button type="submit" class="btn btn-navy">${ms('search')} Track Status</button>
            </form>
            <div id="dyn-track-out" style="margin-top:12px"></div>
            <hr style="border:0;border-top:1px solid var(--border);margin:16px 0">
            <strong style="font-size:13px">Office Location</strong>
            <p class="muted" style="font-size:13px;margin:4px 0">${esc(org.settings.officeAddress || 'Hyderabad, Telangana, India')}</p>
          </aside>
        </div>
      </main>`
  }

  function renderTeam(org, districts) {
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Our Team')}
        ${heroBanner('groups', 'Our Newsroom Team', 'Meet the verified editors, reporters, and journalists covering all 33 districts of Telangana.', 'NEWSROOM DIRECTORY')}
        <div class="panel" style="margin-bottom:18px">
          <div class="news-grid-2">
            <input id="team-q" placeholder="Search by name, role, or district...">
            <select id="team-dist"><option value="">All Districts</option>${districts.map(d => `<option>${esc(d.name_en)}</option>`).join('')}</select>
          </div>
        </div>
        <div id="team-grid" class="news-grid-3">
          ${org.team.map(u => `
            <div class="panel team-card" data-search="${esc((u.name + ' ' + u.roleLabel + ' ' + u.district).toLowerCase())}" data-dist="${esc(u.district)}">
              <div class="row" style="gap:12px">
                <div class="team-avatar">${esc((u.name || 'T')[0].toUpperCase())}</div>
                <div>
                  <strong style="font-size:16px;display:block">${esc(u.name)}</strong>
                  <span class="kicker">${esc(u.roleLabel)}</span>
                  <div class="muted" style="font-size:12px">${esc(u.district)}</div>
                </div>
              </div>
              <p class="muted" style="font-size:13px;margin:10px 0">${esc(u.bio || 'Verified Telangana Echo newsroom contributor.')}</p>
              <div class="row spread">
                <small class="muted">${u.articleCount} published articles</small>
                <a href="/author/${esc(u.slug)}" data-nav="/author/${esc(u.slug)}" class="btn btn-outline btn-sm">View Profile</a>
              </div>
            </div>`).join('')}
        </div>
      </main>`
  }

  function renderAdvertise(org) {
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Advertise With Us')}
        ${heroBanner('campaign', 'Advertise With Telangana Echo', 'Reach Telangana readers across digital web, broadsheet e-Paper (తెలంగాణ ఎకో), TE LIVE broadcasts, and social channels.', 'ADVERTISING PORTAL')}
        <div class="news-grid-3" style="margin-bottom:22px">
          ${org.adPackages.map(pkg => `
            <div class="panel" style="display:flex;flex-direction:column;gap:8px">
              <span class="badge badge-navy" style="align-self:start">${esc(pkg.category)}</span>
              <h3 style="margin:0;font-family:var(--font-serif)">${esc(pkg.name)}</h3>
              <div class="muted" style="font-size:12.5px">${esc(pkg.placement)} • ${esc(pkg.duration)}</div>
              <p style="font-size:13.5px;margin:0">${esc(pkg.description)}</p>
              <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
                <strong style="color:var(--red)">${esc(pkg.price_note)}</strong>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('ad-type-sel').value='${esc(pkg.name)}';document.getElementById('dyn-ad-form').scrollIntoView({behavior:'smooth'})">Book</button>
              </div>
            </div>`).join('')}
        </div>
        <form id="dyn-ad-form" class="panel">
          <div class="row spread wrap"><h2 style="margin-top:0;font-family:var(--font-serif)">Request Campaign Quotation</h2><button type="button" class="btn btn-outline btn-sm" onclick="window.print()">${ms('download')} Print Media Kit</button></div>
          <div class="news-grid-3">
            <div><label class="field-label">Business Name *</label><input name="business_name" required></div>
            <div><label class="field-label">Contact Person *</label><input name="contact_person" required></div>
            <div><label class="field-label">Email *</label><input name="email" type="email" required></div>
            <div><label class="field-label">Phone</label><input name="phone"></div>
            <div><label class="field-label">Advertising Package</label><select name="ad_type" id="ad-type-sel">${org.adPackages.map(p => `<option>${esc(p.name)}</option>`).join('')}</select></div>
            <div><label class="field-label">Target Locations</label><input name="locations" value="Hyderabad / Telangana"></div>
            <div><label class="field-label">Start Date</label><input name="start_date" type="date"></div>
            <div><label class="field-label">End Date</label><input name="end_date" type="date"></div>
            <div><label class="field-label">Estimated Budget</label><input name="budget" placeholder="Optional"></div>
          </div>
          <label class="field-label">Additional Details</label><textarea name="notes" rows="3"></textarea>
          <button type="submit" class="btn btn-primary btn-lg" style="margin-top:10px">${ms('campaign')} Submit Advertising Enquiry</button>
          <div id="dyn-ad-out" style="margin-top:12px"></div>
        </form>
      </main>`
  }

  function renderCareers(org, districts) {
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Careers')}
        ${heroBanner('work', 'Careers at Telangana Echo', 'Join our journalists, editors, video producers, and digital builders across Telangana.', 'RECRUITMENT')}
        <div class="news-grid-2" style="margin-bottom:24px">
          ${org.jobs.map(j => `
            <div class="panel" style="display:flex;flex-direction:column;gap:6px">
              <div class="row spread"><span class="badge badge-navy">${esc(j.department)}</span><span class="badge badge-green">${esc(j.employment_type)}</span></div>
              <h3 style="margin:4px 0;font-family:var(--font-serif)">${esc(j.title)}</h3>
              <div class="muted" style="font-size:12.5px">${esc(j.location)} • Exp: ${esc(j.experience || 'Any')}</div>
              <p style="font-size:13.5px;margin:4px 0">${esc(j.responsibilities)}</p>
              <small class="muted">${esc(j.salary_range)}</small>
              <div class="row wrap" style="margin-top:8px">
                <a href="/careers/${esc(j.slug)}" data-nav="/careers/${esc(j.slug)}" class="btn btn-outline btn-sm">Job Details</a>
                <button type="button" class="btn btn-primary btn-sm" onclick="document.getElementById('job-sel-title').value='${esc(j.title)}';document.getElementById('dyn-job-form').scrollIntoView({behavior:'smooth'})">Apply Now</button>
              </div>
            </div>`).join('') || '<div class="empty-state">No open vacancies right now. You may submit a general application below.</div>'}
        </div>
        <div class="article-page">
          <form id="dyn-job-form" class="article-main">
            <h2 style="margin-top:0;font-family:var(--font-serif)">Submit Job Application</h2>
            <div class="news-grid-2">
              <div><label class="field-label">Position</label><input name="job_title" id="job-sel-title" value="${esc(org.jobs[0]?.title || 'General Application')}"></div>
              <div><label class="field-label">Full Name *</label><input name="name" required></div>
              <div><label class="field-label">Email *</label><input name="email" type="email" required></div>
              <div><label class="field-label">Mobile</label><input name="mobile"></div>
              <div><label class="field-label">District</label><select name="district">${districts.map(d => `<option>${esc(d.name_en)}</option>`).join('')}</select></div>
              <div><label class="field-label">Languages Known</label><input name="languages" value="Telugu, English"></div>
            </div>
            <label class="field-label">Education &amp; Experience</label><input name="education" placeholder="Degree, college, years of experience">
            <label class="field-label">Portfolio / Sample Articles URL</label><input name="portfolio_url" placeholder="https://...">
            <label class="field-label">Resume Upload (PDF/Image, max 6 MB)</label><input type="file" id="job-resume" accept=".pdf,image/*">
            <div id="job-resume-st" class="muted" style="font-size:12px"></div>
            <label class="field-label">Cover Letter</label><textarea name="cover_letter" rows="4"></textarea>
            <button type="submit" class="btn btn-primary btn-lg" style="margin-top:10px">${ms('upload_file')} Submit Application</button>
            <div id="dyn-job-out" style="margin-top:12px"></div>
          </form>
          <aside class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">Track Application</h3>
            <form id="dyn-track-form" style="display:grid;gap:8px">
              <input name="ref" placeholder="TE-JOB-2026-000001" required>
              <input name="verify" placeholder="Applicant email" required>
              <button type="submit" class="btn btn-navy">Check Status</button>
            </form>
            <div id="dyn-track-out" style="margin-top:12px"></div>
          </aside>
        </div>
      </main>`
  }

  function renderSocial(org) {
    const s = org.settings
    const channels = [
      ['YouTube', s.youtubeUrl, 'Telangana Echo News', '#FF0000', 'live_tv'],
      ['WhatsApp Channel', s.whatsappChannelUrl, s.whatsappChannelName || 'Telangana Echo Updates', '#16A34A', 'chat'],
      ['Telegram', s.telegramUrl, s.telegramName || 'Telangana Echo News', '#0088CC', 'send'],
      ['Instagram', s.instagramUrl, s.instagramHandle || '@TelanganaEcho', '#E1306C', 'photo_camera'],
      ['Facebook', s.facebookUrl, 'Telangana Echo', '#1877F2', 'public'],
      ['X (Twitter)', s.xUrl, 'Telangana Echo', '#0F172A', 'tag'],
      ['Threads', s.threadsUrl, '@TelanganaEcho', '#111827', 'alternate_email'],
      ['RSS Feed', '/page/rss', 'XML Category & District Feeds', '#EA580C', 'rss_feed']
    ]
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Social Channels')}
        ${heroBanner('hub', 'Social & Broadcasting Hub', 'Follow official Telangana Echo channels. Only verified, configured links are active — no fake follower counts.', 'TE CONNECT')}
        <div class="news-grid-4">
          ${channels.map(([name, url, handle, color, icon]) => `
            <div class="panel" style="display:flex;flex-direction:column;gap:8px;border-top:4px solid ${color}">
              <div class="row">${ms(icon)}<strong>${esc(name)}</strong></div>
              <div class="muted" style="font-size:13px">${esc(handle)}</div>
              ${url
                ? (url.startsWith('/')
                  ? `<a href="${esc(url)}" data-nav="${esc(url)}" class="btn btn-navy btn-sm" style="margin-top:auto">Open Hub →</a>`
                  : `<a href="${esc(url)}" target="_blank" rel="noopener" class="btn btn-sm" style="background:${color};color:#fff;margin-top:auto">Follow / Subscribe ↗</a>`)
                : `<span class="badge badge-muted" style="margin-top:auto;align-self:start">Link Pending in Admin</span>`}
            </div>`).join('')}
        </div>
      </main>`
  }

  function renderRssPage(categories, districts) {
    const origin = location.origin
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('RSS Feeds')}
        ${heroBanner('rss_feed', 'RSS Feed Subscription Centre', 'Automatic XML news feeds updated immediately when stories are published.', 'RSS 2.0')}
        <div class="panel" style="margin-bottom:18px">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Main Language Feeds</h3>
          <div class="news-grid-3">
            ${[['English RSS', '/rss.xml?lang=en'], ['Telugu RSS (తెలుగు)', '/rss.xml?lang=te'], ['Hindi RSS (हिन्दी)', '/rss.xml?lang=hi']].map(([lbl, u]) => `
              <div class="panel" style="background:var(--surface-2)">
                <strong>${lbl}</strong>
                <input readonly value="${esc(origin + u)}" style="font-size:12px;margin:6px 0">
                <div class="row-tight">
                  <button type="button" class="btn btn-navy btn-sm" onclick="navigator.clipboard?.writeText('${esc(origin + u)}')">Copy URL</button>
                  <a href="${esc(u)}" target="_blank" class="btn btn-outline btn-sm">Open XML</a>
                </div>
              </div>`).join('')}
          </div>
        </div>
        <div class="news-grid-2">
          <div class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">Category Feeds</h3>
            ${categories.slice(0, 12).map(c => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><span>${esc(c.name_en)}</span><a href="/rss/${esc(c.slug)}.xml" target="_blank" class="kicker">/rss/${esc(c.slug)}.xml</a></div>`).join('')}
          </div>
          <div class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">District Feeds</h3>
            ${districts.slice(0, 12).map(d => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><span>${esc(d.name_en)}</span><a href="/rss/district/${esc(d.slug)}.xml" target="_blank" class="kicker">/rss/district/${esc(d.slug)}.xml</a></div>`).join('')}
          </div>
        </div>
      </main>`
  }

  function renderPolicyPage(org, slug) {
    const pol = (org.policies || []).find(p => p.slug === slug)
    const body = pol?.body_en || 'Policy document pending editorial update.'
    const toc = policyHeadings(body)
    const versions = (org.policyVersions || []).filter(v => v.policy_slug === slug)

    let interactiveExtra = ''
    if (slug === 'fact-check-policy') {
      interactiveExtra = `
        <section class="panel" style="margin-top:20px">
          <h2 style="font-family:var(--font-serif);margin-top:0">Submit a Claim for Verification</h2>
          <form id="dyn-fc-form" style="display:grid;gap:8px">
            <textarea name="claim" rows="3" placeholder="Paste the viral claim, forward, or headline..." required></textarea>
            <div class="news-grid-2">
              <input name="source_url" placeholder="Source URL (optional)">
              <input name="contact" placeholder="Your email (optional)">
            </div>
            <button type="submit" class="btn btn-primary" style="justify-self:start">${ms('fact_check')} Submit Claim</button>
          </form>
          <div id="dyn-fc-out" style="margin-top:10px"></div>
        </section>
        <section class="ed-section">
          <h2 class="ed-section-title" style="margin-bottom:12px">Published Fact Checks</h2>
          <div class="news-grid-2">${org.factChecks.map(f => `<div class="panel"><span class="badge">${esc(f.verdict)}</span><h4 style="margin:6px 0">${esc(f.claim_en)}</h4><p class="muted" style="font-size:13px">${esc(f.summary_en)}</p><small class="muted">Source: ${esc(f.source)}</small></div>`).join('')}</div>
        </section>`
    }
    if (slug === 'corrections-policy') {
      interactiveExtra = `
        <section class="panel" style="margin-top:20px">
          <h2 style="font-family:var(--font-serif);margin-top:0">Report a Mistake / Request Correction</h2>
          <form id="dyn-cor-form" style="display:grid;gap:8px">
            <div class="news-grid-2">
              <input name="article_url" placeholder="Article URL">
              <select name="category"><option>Incorrect information</option><option>Incorrect name</option><option>Incorrect date</option><option>Misleading headline</option><option>Translation mistake</option><option>Broken link</option></select>
            </div>
            <textarea name="description" rows="3" placeholder="Describe the error..." required></textarea>
            <input name="suggested" placeholder="Suggested correction (optional)">
            <input name="contact" placeholder="Your email (optional)">
            <button type="submit" class="btn btn-primary" style="justify-self:start">${ms('edit_note')} Submit Correction Request</button>
          </form>
          <div id="dyn-cor-out" style="margin-top:10px"></div>
        </section>
        <section class="panel" style="margin-top:18px">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Public Corrections History</h3>
          ${org.corrections.length ? org.corrections.map(c => `<div style="padding:10px 0;border-bottom:1px solid var(--border)"><span class="badge badge-green">Corrected</span> <strong>${esc(c.category)}</strong><p style="margin:4px 0;font-size:13.5px">${esc(c.resolution_note || c.description)}</p></div>`).join('') : '<p class="muted">No published corrections recorded yet.</p>'}
        </section>`
    }
    if (slug === 'privacy') {
      const prefs = JSON.parse(localStorage.teCookiePrefs || '{"analytics":true,"notifications":true}')
      interactiveExtra = `
        <div class="news-grid-2" style="margin-top:20px">
          <div class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">Cookie &amp; Preference Manager</h3>
            <label class="row" style="margin:8px 0"><input type="checkbox" checked disabled style="width:auto"> Essential Preferences (Always On)</label>
            <label class="row" style="margin:8px 0"><input type="checkbox" id="ck-an" ${prefs.analytics ? 'checked' : ''} style="width:auto"> Basic Anonymous View Analytics</label>
            <label class="row" style="margin:8px 0"><input type="checkbox" id="ck-nt" ${prefs.notifications ? 'checked' : ''} style="width:auto"> Breaking Alert Indicators</label>
            <button type="button" class="btn btn-navy btn-sm" id="ck-save" style="margin-top:8px">Save Preferences</button>
          </div>
          <form id="dyn-prv-form" class="panel" style="display:grid;gap:8px">
            <h3 style="margin:0;font-family:var(--font-serif)">Personal Data Request</h3>
            <select name="type"><option value="data_access">Request Data Access</option><option value="data_delete">Request Data Deletion</option><option value="enquiry">Privacy Enquiry</option></select>
            <input name="email" type="email" placeholder="Your email *" required>
            <textarea name="details" rows="2" placeholder="Details..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Submit Request</button>
            <div id="dyn-prv-out"></div>
          </form>
        </div>`
    }
    if (slug === 'grievance') {
      interactiveExtra = `
        <div class="article-page" style="margin-top:20px">
          <form id="dyn-grv-form" class="article-main">
            <h2 style="margin-top:0;font-family:var(--font-serif)">File a Formal Grievance</h2>
            <div class="news-grid-2">
              <div><label class="field-label">Full Name *</label><input name="name" required></div>
              <div><label class="field-label">Email *</label><input name="email" type="email" required></div>
              <div><label class="field-label">Mobile Number</label><input name="mobile"></div>
              <div><label class="field-label">Category</label><select name="category"><option>Published news complaint</option><option>Privacy complaint</option><option>Incorrect information</option><option>Photograph complaint</option><option>Copyright concern</option><option>Advertising complaint</option><option>Staff conduct</option></select></div>
            </div>
            <label class="field-label">Related Article URL</label><input name="article_url" placeholder="https://...">
            <label class="field-label">Subject *</label><input name="subject" required>
            <label class="field-label">Detailed Complaint *</label><textarea name="description" rows="4" required></textarea>
            <label class="field-label">Supporting Document (PDF/Image, max 6 MB)</label><input type="file" id="grv-file" accept=".pdf,image/*">
            <div id="grv-file-st" class="muted" style="font-size:12px"></div>
            <button type="submit" class="btn btn-primary btn-lg" style="margin-top:10px">${ms('support_agent')} File Grievance &amp; Get Reference ID</button>
            <div id="dyn-grv-out" style="margin-top:12px"></div>
          </form>
          <aside class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">Track Grievance</h3>
            <p class="muted" style="font-size:12.5px">Requires both your reference ID and matching email/mobile.</p>
            <form id="dyn-track-form" style="display:grid;gap:8px">
              <input name="ref" placeholder="TE-GRV-2026-000001" required>
              <input name="verify" placeholder="Email or mobile used" required>
              <button type="submit" class="btn btn-navy">Track Complaint</button>
            </form>
            <div id="dyn-track-out" style="margin-top:12px"></div>
          </aside>
        </div>`
    }

    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb(pol?.title_en || slug)}
        ${heroBanner('policy', pol?.title_en || slug, `Version ${pol?.version || '1.0'} • Effective: ${pol?.effective_date || 'Current'}`, 'POLICIES & ETHICS')}
        <div class="article-page">
          <article class="article-main">
            <div class="row wrap spread no-print" style="margin-bottom:14px">
              <input id="pol-search" placeholder="Search within this policy..." style="max-width:280px;margin:0">
              <div class="row-tight">
                <button type="button" class="btn btn-outline btn-sm" onclick="window.print()">${ms('print')} Print / PDF</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="navigator.clipboard?.writeText(location.href)">${ms('share')} Copy Link</button>
              </div>
            </div>
            <div id="pol-body">${renderMarkdownLite(body)}</div>
          </article>
          <aside class="panel no-print">
            <strong style="font-size:12px;text-transform:uppercase;color:var(--muted)">Table of Contents</strong>
            <div style="display:grid;gap:6px;margin:10px 0 18px">
              ${toc.map(h => `<a href="#${esc(h.id)}" style="font-size:13px;color:var(--accent);font-weight:600">→ ${esc(h.title)}</a>`).join('')}
            </div>
            <strong style="font-size:12px;text-transform:uppercase;color:var(--muted)">Version History</strong>
            <div style="font-size:12px;margin-top:6px">
              <div><strong>v${esc(pol?.version || '1.0')}</strong> (Current)</div>
              ${versions.slice(0, 6).map(v => `<div class="muted">v${esc(v.version)} — ${esc(v.updated_by)}</div>`).join('')}
            </div>
          </aside>
        </div>
        ${interactiveExtra}
      </main>`
  }

  function renderAuthorProfile(data) {
    const a = data.author
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb(a.name)}
        <section class="dyn-hero">
          <div class="dyn-hero-inner" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
            <div class="team-avatar" style="width:72px;height:72px;font-size:28px;border:3px solid rgba(255,255,255,.3)">${esc((a.name || 'T')[0].toUpperCase())}</div>
            <div>
              <span class="badge badge-green">VERIFIED STAFF</span>
              <h1 style="margin:6px 0 4px">${esc(a.name)}</h1>
              <p style="margin:0">${esc(a.roleLabel)} • ${esc(a.district)} • ${data.articles.length} published stories</p>
            </div>
          </div>
        </section>
        <div class="panel" style="margin:18px 0"><p style="margin:0">${esc(a.bio || 'Verified Telangana Echo newsroom journalist.')}</p></div>
        <div class="news-grid-3">
          ${data.articles.map(p => `<a href="/news/${esc(p.slug)}" data-nav="/news/${esc(p.slug)}" class="article-card"><div class="article-card-body"><span class="kicker">${esc(p.catSlug)}</span><h3 class="article-card-title">${esc(p.en[0] || p.te[0])}</h3><small class="muted">${esc(p.district)}</small></div></a>`).join('') || '<p class="muted">No published articles yet.</p>'}
        </div>
      </main>`
  }

  function renderJobDetail(job, districts) {
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb(job.title)}
        ${heroBanner('work', job.title, `${job.department} • ${job.location} • ${job.employment_type}`, 'VACANCY')}
        <div class="article-page">
          <article class="article-main">
            <h3>Responsibilities</h3><p>${esc(job.responsibilities)}</p>
            <h3>Qualifications</h3><p>${esc(job.qualifications)}</p>
            <h3>Skills</h3><p>${esc(job.skills)}</p>
            <h3>Compensation</h3><p>${esc(job.salary_range)}</p>
          </article>
          <aside class="panel">
            <h3 style="margin-top:0">Apply for this role</h3>
            <a href="/page/careers" data-nav="/page/careers" class="btn btn-primary" style="width:100%">Go to Application Form</a>
          </aside>
        </div>
      </main>`
  }

  function renderTrackPage() {
    return `
      <main id="main-content" class="container main-content" style="padding-top:16px">
        ${breadcrumb('Track Complaint / Request')}
        ${heroBanner('support_agent', 'Secure Status Tracker', 'Enter your reference number and matching email/mobile to verify ownership before viewing details.', 'VERIFIED TRACKER')}
        <div class="panel" style="max-width:560px;margin:20px auto">
          <form id="dyn-track-form" style="display:grid;gap:10px">
            <label class="field-label">Reference ID *</label>
            <input name="ref" placeholder="TE-GRV-2026-000001 / TE-MSG- / TE-JOB- / TE-ADV-" required>
            <label class="field-label">Email or Mobile Used *</label>
            <input name="verify" placeholder="Matching email or phone number" required>
            <button type="submit" class="btn btn-primary btn-lg">${ms('search')} Verify &amp; Track</button>
          </form>
          <div id="dyn-track-out" style="margin-top:16px"></div>
        </div>
      </main>`
  }

  async function uploadAttachment(inputEl, statusEl) {
    const f = inputEl?.files?.[0]
    if (!f) return ''
    return new Promise(resolve => {
      const r = new FileReader()
      r.onload = async () => {
        const res = await fetch('/api/upload-doc', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl: r.result }) })
        const j = await res.json()
        if (res.ok) { if (statusEl) statusEl.textContent = 'Attached: ' + j.filename; resolve(j.url) }
        else { if (statusEl) statusEl.textContent = j.error || 'Upload failed'; resolve('') }
      }
      r.readAsDataURL(f)
    })
  }

  function bindDynamicEvents() {
    const showRef = (elId, refId, extra = '') => {
      const el = document.getElementById(elId)
      if (el) el.innerHTML = `<div class="panel" style="border-color:var(--success);background:rgba(5,150,105,.08)"><strong>Submitted! Reference ID: ${esc(refId)}</strong><p style="margin:4px 0 0;font-size:13px">${extra || 'Save this reference ID to track status securely at /track-complaint.'}</p></div>`
    }
    const postForm = (formId, endpoint, outId, fileStateFn) => {
      const f = document.getElementById(formId)
      if (!f) return
      f.onsubmit = async e => {
        e.preventDefault()
        const payload = Object.fromEntries(new FormData(f).entries())
        if (fileStateFn) Object.assign(payload, fileStateFn())
        const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        const j = await res.json()
        if (res.ok) { showRef(outId, j.ref_id); f.reset() }
        else { const el = document.getElementById(outId); if (el) el.innerHTML = `<span class="text-red">${esc(j.error || 'Submission failed')}</span>` }
      }
    }

    let cntAtt = '', jobRes = '', grvAtt = ''
    document.getElementById('cnt-file')?.addEventListener('change', async e => { cntAtt = await uploadAttachment(e.target, document.getElementById('cnt-file-st')) })
    document.getElementById('job-resume')?.addEventListener('change', async e => { jobRes = await uploadAttachment(e.target, document.getElementById('job-resume-st')) })
    document.getElementById('grv-file')?.addEventListener('change', async e => { grvAtt = await uploadAttachment(e.target, document.getElementById('grv-file-st')) })

    postForm('dyn-contact-form', '/api/contact/submit', 'dyn-contact-out', () => ({ attachment_url: cntAtt }))
    postForm('dyn-ad-form', '/api/advertise/enquire', 'dyn-ad-out')
    postForm('dyn-job-form', '/api/careers/apply', 'dyn-job-out', () => ({ resume_url: jobRes }))
    postForm('dyn-fc-form', '/api/fact-check/submit', 'dyn-fc-out')
    postForm('dyn-cor-form', '/api/corrections/submit', 'dyn-cor-out')
    postForm('dyn-grv-form', '/api/grievance/submit', 'dyn-grv-out', () => ({ attachment_url: grvAtt }))
    postForm('dyn-prv-form', '/api/privacy/request', 'dyn-prv-out')

    document.getElementById('ck-save')?.addEventListener('click', () => {
      localStorage.teCookiePrefs = JSON.stringify({ analytics: !!document.getElementById('ck-an')?.checked, notifications: !!document.getElementById('ck-nt')?.checked })
      alert('Privacy preferences saved locally.')
    })

    document.getElementById('pol-search')?.addEventListener('input', e => {
      const q = e.target.value.toLowerCase().trim()
      document.querySelectorAll('#pol-body p, #pol-body li, #pol-body h2').forEach(el => {
        el.style.display = (!q || el.textContent.toLowerCase().includes(q)) ? '' : 'none'
      })
    })

    const filterTeam = () => {
      const q = (document.getElementById('team-q')?.value || '').toLowerCase()
      const d = document.getElementById('team-dist')?.value || ''
      document.querySelectorAll('.team-card').forEach(c => {
        c.style.display = ((!q || c.dataset.search.includes(q)) && (!d || c.dataset.dist === d)) ? '' : 'none'
      })
    }
    document.getElementById('team-q')?.addEventListener('input', filterTeam)
    document.getElementById('team-dist')?.addEventListener('change', filterTeam)

    document.getElementById('dyn-track-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const r = await fetch(`/api/track?ref=${encodeURIComponent(fd.get('ref'))}&verify=${encodeURIComponent(fd.get('verify'))}`)
      const j = await r.json()
      const out = document.getElementById('dyn-track-out')
      if (!out) return
      out.innerHTML = r.ok
        ? `<div class="panel" style="background:var(--surface-2)"><span class="badge badge-navy">${esc(j.type)}</span> <span class="badge badge-green">${esc(j.status)}</span><h4 style="margin:6px 0">${esc(j.title)}</h4><small class="muted">Ref: ${esc(j.ref_id)}</small>${j.note ? `<p style="font-size:13px;margin:6px 0 0">${esc(j.note)}</p>` : ''}</div>`
        : `<p class="text-red" style="font-size:13px">${esc(j.error)}</p>`
    })
  }

  window.TE_PAGES = {
    loadOrg, renderAbout, renderContact, renderTeam, renderAdvertise,
    renderCareers, renderSocial, renderRssPage, renderPolicyPage,
    renderAuthorProfile, renderJobDetail, renderTrackPage, bindDynamicEvents
  }
})()
