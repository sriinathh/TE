import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'

export function resolveDbPath(env = process.env) {
  const raw = env.DB_PATH
    || (env.DATABASE_URL ? env.DATABASE_URL.replace(/^(sqlite|file):\/\//i, '').replace(/^(sqlite|file):/i, '') : '')
    || 'telangana_echo.db'
  const cleaned = String(raw).trim() || 'telangana_echo.db'
  return path.isAbsolute(cleaned) ? cleaned : path.resolve(process.cwd(), cleaned)
}

export const DB_PATH = resolveDbPath()

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(String(password), salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, keyHex] = storedHash.split(':')
  const keyBuf = Buffer.from(keyHex, 'hex')
  const derived = scryptSync(String(password), salt, 64)
  if (keyBuf.length !== derived.length) return false
  return timingSafeEqual(keyBuf, derived)
}

export const ROLES = [
  'super_admin', 'managing_director', 'chief_editor', 'district_editor',
  'sub_editor', 'reporter', 'photojournalist', 'video_editor',
  'social_manager', 'ad_manager', 'moderator'
]

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  managing_director: 'Managing Director',
  chief_editor: 'Chief Editor',
  district_editor: 'District Editor',
  sub_editor: 'Sub Editor',
  editor: 'Editor',
  reporter: 'Reporter',
  photojournalist: 'Photojournalist',
  photographer: 'Photojournalist',
  video_editor: 'Video Editor',
  social_manager: 'Social Media Manager',
  ad_manager: 'Advertisement Manager',
  moderator: 'Moderator'
}

// All 39 requested news categories with EN, TE, HI labels
export const DEFAULT_CATEGORIES = [
  ['breaking-news', 'Breaking News', 'బ్రేకింగ్ న్యూస్', 'ब्रेकिंग न्यूज़', 0],
  ['latest-news', 'Latest News', 'తాజా వార్తలు', 'ताज़ा समाचार', 0],
  ['telangana', 'Telangana', 'తెలంగాణ', 'तेलंगाना', 1],
  ['hyderabad', 'Hyderabad', 'హైదరాబాద్', 'हैदराबाद', 1],
  ['district-news', 'District News', 'జిల్లా వార్తలు', 'जिला समाचार', 1],
  ['andhra-pradesh', 'Andhra Pradesh', 'ఆంధ్రప్రదేశ్', 'आंध्र प्रदेश', 0],
  ['national', 'National', 'జాతీయం', 'राष्ट्रीय', 0],
  ['international', 'International', 'అంతర్జాతీయం', 'अंतर्राष्ट्रीय', 0],
  ['politics', 'Politics', 'రాజకీయాలు', 'राजनीति', 1],
  ['elections', 'Elections', 'ఎన్నికలు', 'चुनाव', 0],
  ['government-schemes', 'Government Schemes', 'ప్రభుత్వ పథకాలు', 'सरकारी योजनाएं', 1],
  ['crime', 'Crime', 'నేరాలు', 'अपराध', 0],
  ['agriculture', 'Agriculture', 'వ్యవసాయం', 'कृषि', 1],
  ['education', 'Education', 'విద్య', 'शिक्षा', 1],
  ['government-jobs', 'Government Jobs', 'ప్రభుత్వ ఉద్యోగాలు', 'सरकारी नौकरियां', 0],
  ['business', 'Business', 'వ్యాపారం', 'व्यापार', 1],
  ['technology', 'Technology', 'సాంకేతికత', 'प्रौद्योगिकी', 0],
  ['artificial-intelligence', 'Artificial Intelligence', 'కృత్రిమ మేధస్సు', 'आर्टिफिशियल इंटेलिजेंस', 0],
  ['health', 'Health', 'ఆరోగ్యం', 'स्वास्थ्य', 1],
  ['sports', 'Sports', 'క్రీడలు', 'खेल', 1],
  ['cricket', 'Cricket', 'క్రికెట్', 'क्रिकेट', 0],
  ['cinema', 'Cinema', 'సినిమా', 'सिनेमा', 0],
  ['entertainment', 'Entertainment', 'వినోదం', 'मनोरंजन', 0],
  ['lifestyle', 'Lifestyle', 'జీవనశైలి', 'जीवनशैली', 0],
  ['weather', 'Weather', 'వాతావరణం', 'मौसम', 0],
  ['environment', 'Environment', 'పర్యావరణం', 'पर्यावरण', 0],
  ['real-estate', 'Real Estate', 'రియల్ ఎస్టేట్', 'रियल एस्टेट', 0],
  ['land-and-revenue', 'Land & Revenue', 'భూమి & రెవెన్యూ', 'भूमि एवं राजस्व', 0],
  ['public-problems', 'Public Problems', 'ప్రజా సమస్యలు', 'जन समस्याएं', 0],
  ['ground-reports', 'Ground Reports', 'గ్రౌండ్ రిపోర్ట్స్', 'ग्राउंड रिपोर्ट्स', 1],
  ['investigations', 'Investigations', 'పరిశోధనలు', 'जांच रिपोर्ट', 0],
  ['fact-check', 'Fact Check', 'ఫ్యాక్ట్ చెక్', 'फैक्ट चेक', 0],
  ['interviews', 'Interviews', 'ఇంటర్వ్యూలు', 'साक्षात्कार', 0],
  ['editorial', 'Editorial', 'సంపాదకీయం', 'संपादकीय', 0],
  ['opinion', 'Opinion', 'అభిప్రాయం', 'राय', 0],
  ['photo-gallery', 'Photo Gallery', 'ఫోటో గ్యాలరీ', 'फोटो गैलरी', 0],
  ['video-news', 'Video News', 'వీడియో వార్తలు', 'वीडियो समाचार', 0],
  ['short-videos', 'Short Videos', 'షార్ట్ వీడియోలు', 'शॉर्ट वीडियो', 0],
  ['live-updates', 'Live Updates', 'లైవ్ అప్‌డేట్స్', 'लाइव अपडेट्स', 0]
]

// Map legacy PublicLens cat index (0..9) -> new slug
const LEGACY_CAT_MAP = [
  'live-updates', 'ground-reports', 'investigations', 'politics', 'fact-check',
  'land-and-revenue', 'public-problems', 'interviews', 'business', 'short-videos'
]

export const DEFAULT_DISTRICTS = [
  ['hyderabad', 'Hyderabad', 'హైదరాబాద్', 'हैदराबाद'],
  ['rangareddy', 'Rangareddy', 'రంగారెడ్డి', 'रंगारेड्डी'],
  ['medchal-malkajgiri', 'Medchal–Malkajgiri', 'మేడ్చల్–మల్కాజ్‌గిరి', 'मेडचल–मलकाजगिरी'],
  ['sangareddy', 'Sangareddy', 'సంగారెడ్డి', 'संगारेड्डी'],
  ['warangal', 'Warangal', 'వరంగల్', 'वारंगल'],
  ['hanumakonda', 'Hanumakonda', 'హనుమకొండ', 'हनुमकोंडा'],
  ['karimnagar', 'Karimnagar', 'కరీంనగర్', 'करीमनगर'],
  ['nizamabad', 'Nizamabad', 'నిజామాబాద్', 'निजामाबाद'],
  ['khammam', 'Khammam', 'ఖమ్మం', 'खम्मम'],
  ['nalgonda', 'Nalgonda', 'నల్గొండ', 'नलगोंडा'],
  ['mahabubnagar', 'Mahabubnagar', 'మహబూబ్‌నగర్', 'महबूबनगर'],
  ['adilabad', 'Adilabad', 'ఆదిలాబాద్', 'आदिलाबाद'],
  ['siddipet', 'Siddipet', 'సిద్దిపేట', 'सिद्दिपेट'],
  ['medak', 'Medak', 'మెదక్', 'मेडक'],
  ['suryapet', 'Suryapet', 'సూర్యాపేట', 'सूर्यापेट'],
  ['yadadri-bhuvanagiri', 'Yadadri Bhuvanagiri', 'యాదాద్రి భువనగిరి', 'यादाद्रि भुवनगिरी'],
  ['bhadradri-kothagudem', 'Bhadradri Kothagudem', 'భద్రాద్రి కొత్తగూడెం', 'भद्राद्रि कोठागुडेम'],
  ['jagtial', 'Jagtial', 'జగిత్యాల', 'जगतियाल'],
  ['jangaon', 'Jangaon', 'జనగాం', 'जनगांव'],
  ['jayashankar-bhupalpally', 'Jayashankar Bhupalpally', 'జయశంకర్ భూపాలపల్లి', 'जयशंकर भूपालपल्ली'],
  ['jogulamba-gadwal', 'Jogulamba Gadwal', 'జోగులాంబ గద్వాల', 'जोगुलाम्बा गदवाल'],
  ['kamareddy', 'Kamareddy', 'కామారెడ్డి', 'कामारेड्डी'],
  ['komaram-bheem-asifabad', 'Komaram Bheem Asifabad', 'కొమరం భీమ్ ఆసిఫాబాద్', 'कोमाराम भीम आसिफाबाद'],
  ['mahabubabad', 'Mahabubabad', 'మహబూబాబాద్', 'महबूबाबाद'],
  ['mancherial', 'Mancherial', 'మంచిర్యాల', 'मंचेरियल'],
  ['mulugu', 'Mulugu', 'ములుగు', 'मुलुगु'],
  ['nagarkurnool', 'Nagarkurnool', 'నాగర్‌కర్నూల్', 'नागरकर्नूल'],
  ['narayanpet', 'Narayanpet', 'నారాయణపేట', 'नारायणपेट'],
  ['nirmal', 'Nirmal', 'నిర్మల్', 'निर्मल'],
  ['peddapalli', 'Peddapalli', 'పెద్దపల్లి', 'पेद्दापल्ली'],
  ['rajanna-sircilla', 'Rajanna Sircilla', 'రాజన్న సిరిసిల్ల', 'राजन्ना सिरसिला'],
  ['vikarabad', 'Vikarabad', 'వికారాబాద్', 'विकाराबाद'],
  ['wanaparthy', 'Wanaparthy', 'వనపర్తి', 'वनपर्थी']
]

export const DEFAULT_HOMEPAGE_SECTIONS = [
  { id: 'hero', label: 'Lead Story & Latest Timeline', enabled: true },
  { id: 'ground', label: 'Ground Reports', enabled: true },
  { id: 'live_mini', label: 'Live TV Desk', enabled: true },
  { id: 'districts', label: 'District-wise Coverage', enabled: true },
  { id: 'investigations', label: 'Exclusive Investigations', enabled: true },
  { id: 'most_read', label: 'Most Read & Trending', enabled: true },
  { id: 'epaper', label: "Today's e-Paper", enabled: true },
  { id: 'videos', label: 'Video News & Short Videos', enabled: true },
  { id: 'photos', label: 'Photo Stories', enabled: true },
  { id: 'widgets', label: 'Polls, Weather & Promise Tracker', enabled: true },
  { id: 'editors_pick', label: "Editor's Picks", enabled: true },
  { id: 'whatsapp', label: 'WhatsApp Channel Banner', enabled: true },
  { id: 'newsletter', label: 'Newsletter Subscription', enabled: true }
]

export const DEFAULT_SETTINGS = {
  siteName: 'Telangana Echo',
  newspaperName: 'తెలంగాణ ఎకో',
  companyName: 'Telangana Echo Media',
  micBrand: 'TE NEWS',
  liveBrand: 'TE LIVE',
  taglineEn: "Telangana's News. People. Progress.",
  taglineTe: 'ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని',
  taglineHi: 'जनता की आवाज़ — तेलंगाना की प्रतिध्वनि',
  primaryColor: '#071B38',
  breakingColor: '#E50914',
  bgColor: '#F5F7FA',
  textColor: '#101828',
  mutedColor: '#64748B',
  liveStatus: 'offline', // 'live' | 'scheduled' | 'offline' — NEVER fake live!
  liveTitle: 'TE LIVE Broadcast Studio',
  liveLocation: 'Hyderabad',
  liveReporter: 'Telangana Echo Desk',
  liveLowerThird: '',
  liveStreamType: 'youtube', // 'youtube' | 'hls'
  liveYoutubeEmbed: '',
  liveHlsUrl: '',
  liveTvUrl: 'https://www.youtube.com/@TelanganaEchoNews',
  youtubeUrl: 'https://www.youtube.com/@TelanganaEchoNews',
  whatsappChannelUrl: '',
  whatsappChannelName: 'Telangana Echo Updates',
  telegramUrl: '',
  telegramName: 'Telangana Echo News',
  instagramUrl: 'https://www.instagram.com/TelanganaEcho/',
  instagramHandle: '@TelanganaEcho',
  facebookUrl: 'https://www.facebook.com/TelanganaEcho/',
  xUrl: '',
  threadsUrl: '',
  contactEmail: 'contact@telanganaecho.in',
  newsEmail: 'news@telanganaecho.in',
  grievanceEmail: 'grievance@telanganaecho.in',
  grievanceOfficer: 'Grievance Officer, Telangana Echo Media',
  officeAddress: 'Hyderabad, Telangana, India',
  maintenanceMode: false,
  defaultLang: 'en',
  seoTitle: 'Telangana Echo — ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని',
  seoDescription: 'Independent trilingual Telugu, English & Hindi digital news, daily e-Paper (తెలంగాణ ఎకో), Live TV (TE LIVE), ground reports and district coverage across all 33 districts of Telangana.',
  aboutUs: 'Telangana Echo Media is an independent regional digital newsroom delivering verified journalism in Telugu, English, and Hindi across all 33 districts of Telangana. From ground reports and investigative journalism to our daily digital newspaper (తెలంగాణ ఎకో) and TE LIVE broadcasts, our mission is to amplify the voice of the people.',
  editorialPolicy: 'Telangana Echo adheres to strict accuracy, independence, and fairness standards. Every report undergoes editorial review prior to publication. Anonymous tips are protected, and sponsored content is clearly labelled.',
  factCheckPolicy: 'Claims circulating on social media and public forums are verified using official Government Orders, primary records, eyewitness corroboration, and domain experts. Verdicts are rated Verified, Misleading, or False with cited sources.',
  correctionsPolicy: 'When an error is identified, Telangana Echo promptly updates the article, adds a visible correction note with timestamp, and logs the revision history on the story page. Readers can report errors directly via the article page.',
  privacyPolicy: 'Telangana Echo respects reader privacy. Language, theme, and bookmark preferences are stored locally in your browser. Citizen journalism submissions and contact inquiries are used solely for journalistic verification and editorial communication.',
  termsPolicy: 'All content published by Telangana Echo Media is protected by copyright. Quotations and links must credit Telangana Echo with a link to the original report. User comments and submissions are moderated prior to public display.',
  homepageSections: DEFAULT_HOMEPAGE_SECTIONS,
  breakingTickerEnabled: true,
  epaperAllowDownload: true,
  liveChatEnabled: true
}

export function slugify(text, fallback = 'story') {
  const s = String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]+/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  return s || fallback
}

export function estimateReadingTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

let db

export function getDb() {
  if (!db) throw new Error('Database not initialized')
  return db
}

export function initDatabase({ adminPassword, reporterPassword } = {}) {
  if (db) return db
  const resolvedDbPath = path.resolve(DB_PATH)
  const dbDir = path.dirname(resolvedDbPath)
  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true })
    } catch (err) {
      if (err.code === 'EACCES' || err.code === 'EPERM' || err.code === 'EROFS') {
        throw new Error(
          `Database directory "${dbDir}" does not exist and cannot be created (${err.code}). ` +
          `On Render, attach a Persistent Disk mounted at "${dbDir}" (requires a paid plan) so SQLite data persists, ` +
          `or set DB_PATH=telangana_echo.db to use the writable app directory (ephemeral on free plan).`
        )
      }
      throw err
    }
  }
  try {
    fs.accessSync(dbDir, fs.constants.R_OK | fs.constants.W_OK)
  } catch (err) {
    throw new Error(
      `Database directory "${dbDir}" is not readable/writable (${err.code}). ` +
      `Verify the Render Persistent Disk mount path and permissions for DB_PATH="${DB_PATH}".`
    )
  }
  db = new DatabaseSync(resolvedDbPath)
  db.exec(`PRAGMA journal_mode = WAL;`)
  db.exec(`PRAGMA foreign_keys = ON;`)

  db.exec(`
    CREATE TABLE IF NOT EXISTS migrations (
      id TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      role TEXT NOT NULL,
      district TEXT DEFAULT 'Hyderabad',
      avatar TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_te TEXT NOT NULL,
      name_hi TEXT NOT NULL,
      parent_id TEXT,
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      show_in_nav INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS districts (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_te TEXT NOT NULL,
      name_hi TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      cat_slug TEXT NOT NULL,
      district TEXT DEFAULT 'Hyderabad',
      mandal TEXT DEFAULT '',
      village TEXT DEFAULT '',
      location TEXT DEFAULT '',
      img TEXT DEFAULT '0',
      img_credit TEXT DEFAULT '',
      gallery_json TEXT DEFAULT '[]',
      video_url TEXT DEFAULT '',
      en_title TEXT DEFAULT '',
      en_sub TEXT DEFAULT '',
      en_body TEXT DEFAULT '',
      te_title TEXT DEFAULT '',
      te_sub TEXT DEFAULT '',
      te_body TEXT DEFAULT '',
      hi_title TEXT DEFAULT '',
      hi_sub TEXT DEFAULT '',
      hi_body TEXT DEFAULT '',
      sources_json TEXT DEFAULT '[]',
      corrections_json TEXT DEFAULT '[]',
      seo_title TEXT DEFAULT '',
      seo_desc TEXT DEFAULT '',
      status TEXT DEFAULT 'published',
      featured INTEGER DEFAULT 0,
      breaking INTEGER DEFAULT 0,
      is_ground_report INTEGER DEFAULT 0,
      is_investigation INTEGER DEFAULT 0,
      is_editor_pick INTEGER DEFAULT 0,
      is_video INTEGER DEFAULT 0,
      is_short INTEGER DEFAULT 0,
      is_photo INTEGER DEFAULT 0,
      allow_comments INTEGER DEFAULT 1,
      position INTEGER DEFAULT 0,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      reactions_json TEXT DEFAULT '{"like":0,"insightful":0,"support":0,"concern":0}',
      author_id TEXT DEFAULT '',
      author_name TEXT DEFAULT 'Telangana Echo Desk',
      author_photo TEXT DEFAULT '',
      publish_at INTEGER,
      expires_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      demo INTEGER DEFAULT 0,
      revisions_json TEXT DEFAULT '[]'
    );

    CREATE INDEX IF NOT EXISTS idx_articles_status_created ON articles(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_cat ON articles(cat_slug);
    CREATE INDEX IF NOT EXISTS idx_articles_district ON articles(district);

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      name TEXT NOT NULL,
      contact TEXT DEFAULT '',
      body TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS error_reports (
      id TEXT PRIMARY KEY,
      article_id TEXT,
      reporter_name TEXT DEFAULT 'Anonymous',
      email TEXT DEFAULT '',
      reason TEXT NOT NULL,
      details TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      note TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS epapers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_te TEXT DEFAULT 'తెలంగాణ ఎకో',
      edition_no TEXT DEFAULT '1',
      vol_no TEXT DEFAULT 'Vol. 1',
      issue_label TEXT DEFAULT 'Daily Edition',
      date TEXT NOT NULL,
      district TEXT DEFAULT 'All Telangana',
      language TEXT DEFAULT 'te',
      template TEXT DEFAULT 'daily',
      paper_size TEXT DEFAULT 'A3',
      columns INTEGER DEFAULT 4,
      accent TEXT DEFAULT '#E50914',
      price TEXT DEFAULT '',
      editor TEXT DEFAULT 'Telangana Echo Editorial',
      publisher TEXT DEFAULT 'Telangana Echo Media',
      allow_download INTEGER DEFAULT 1,
      pages_json TEXT DEFAULT '[]',
      article_ids_json TEXT DEFAULT '[]',
      ads_json TEXT DEFAULT '[]',
      published INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS broadcast_programs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_te TEXT DEFAULT '',
      host TEXT DEFAULT 'TE LIVE Desk',
      description TEXT DEFAULT '',
      category TEXT DEFAULT 'bulletin',
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      day_of_week TEXT DEFAULT 'Daily',
      is_special INTEGER DEFAULT 0,
      status TEXT DEFAULT 'scheduled',
      stream_url TEXT DEFAULT '',
      thumbnail TEXT DEFAULT '0',
      sort_order INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS broadcast_updates (
      id TEXT PRIMARY KEY,
      text_en TEXT NOT NULL,
      text_te TEXT DEFAULT '',
      text_hi TEXT DEFAULT '',
      location TEXT DEFAULT 'Hyderabad',
      reporter TEXT DEFAULT 'TE NEWS',
      is_breaking INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS live_chat (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS polls (
      id TEXT PRIMARY KEY,
      question_en TEXT NOT NULL,
      question_te TEXT DEFAULT '',
      question_hi TEXT DEFAULT '',
      options_json TEXT NOT NULL,
      active INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS citizens (
      id TEXT PRIMARY KEY,
      tracking_id TEXT UNIQUE NOT NULL,
      type TEXT DEFAULT 'problem',
      category TEXT DEFAULT 'Public infrastructure',
      district TEXT DEFAULT 'Hyderabad',
      mandal TEXT DEFAULT '',
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      media_json TEXT DEFAULT '[]',
      name TEXT DEFAULT 'Anonymous Citizen',
      contact TEXT DEFAULT '',
      anonymous INTEGER DEFAULT 0,
      status TEXT DEFAULT 'Submitted',
      note TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promises (
      id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_te TEXT DEFAULT '',
      district TEXT DEFAULT 'Hyderabad',
      announced_date TEXT DEFAULT '',
      budget TEXT DEFAULT '',
      progress INTEGER DEFAULT 0,
      status TEXT DEFAULT 'In Progress',
      official_response TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS fact_checks (
      id TEXT PRIMARY KEY,
      claim_en TEXT NOT NULL,
      claim_te TEXT DEFAULT '',
      claim_hi TEXT DEFAULT '',
      verdict TEXT DEFAULT 'Misleading',
      summary_en TEXT DEFAULT '',
      summary_te TEXT DEFAULT '',
      source TEXT DEFAULT '',
      date INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ads (
      id TEXT PRIMARY KEY,
      slot TEXT DEFAULT 'banner',
      sponsor TEXT NOT NULL,
      title TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      target_url TEXT DEFAULT '',
      district TEXT DEFAULT 'All',
      active INTEGER DEFAULT 1,
      impressions INTEGER DEFAULT 0,
      clicks INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      district TEXT DEFAULT 'All',
      lang TEXT DEFAULT 'en',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      url TEXT UNIQUE NOT NULL,
      mime TEXT DEFAULT '',
      size INTEGER DEFAULT 0,
      alt_text TEXT DEFAULT '',
      uploaded_by TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT DEFAULT '',
      user_name TEXT DEFAULT 'System',
      action TEXT NOT NULL,
      detail TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS daily_stats (
      date TEXT PRIMARY KEY,
      views INTEGER DEFAULT 0,
      unique_visitors INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      topic TEXT DEFAULT '',
      district TEXT DEFAULT 'Hyderabad',
      mandal TEXT DEFAULT '',
      village TEXT DEFAULT '',
      priority TEXT DEFAULT 'normal',
      deadline TEXT DEFAULT '',
      instructions TEXT DEFAULT '',
      expected_media TEXT DEFAULT 'Photos',
      status TEXT DEFAULT 'assigned',
      assigned_to TEXT DEFAULT '',
      assigned_name TEXT DEFAULT '',
      created_by TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_usage (
      id TEXT PRIMARY KEY,
      user_id TEXT DEFAULT '',
      user_name TEXT DEFAULT '',
      task TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT DEFAULT '',
      chars_in INTEGER DEFAULT 0,
      chars_out INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS editorial_notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT DEFAULT '',
      title TEXT NOT NULL,
      body TEXT DEFAULT '',
      link TEXT DEFAULT '',
      is_read INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_edits (
      id TEXT PRIMARY KEY,
      media_id TEXT DEFAULT '',
      original_url TEXT NOT NULL,
      edited_url TEXT NOT NULL,
      ops_summary TEXT DEFAULT '',
      edited_by TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );
  `)

  ensureColumn('articles', 'img_public_id', "TEXT DEFAULT ''")
  ensureColumn('articles', 'video_public_id', "TEXT DEFAULT ''")
  ensureColumn('articles', 'editor_note', "TEXT DEFAULT ''")
  ensureColumn('articles', 'reviewed_by', "TEXT DEFAULT ''")
  ensureColumn('media', 'provider', "TEXT DEFAULT 'local'")
  ensureColumn('media', 'public_id', "TEXT DEFAULT ''")
  ensureColumn('media', 'resource_type', "TEXT DEFAULT 'image'")

  seedInitialData({ adminPassword, reporterPassword })
  migrateLegacyDataJson()
  return db
}

function ensureColumn(table, column, def) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name)
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`)
  }
}

function seedInitialData({ adminPassword, reporterPassword }) {
  const now = Date.now()

  // Seed categories if empty
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get().c
  if (catCount === 0) {
    const insCat = db.prepare(
      'INSERT OR IGNORE INTO categories (id, slug, name_en, name_te, name_hi, sort_order, active, show_in_nav) VALUES (?,?,?,?,?,?,1,?)'
    )
    DEFAULT_CATEGORIES.forEach(([slug, en, te, hi, nav], idx) => {
      insCat.run(slug, slug, en, te, hi, idx + 1, nav)
    })
  }

  // Seed districts if empty
  const distCount = db.prepare('SELECT COUNT(*) as c FROM districts').get().c
  if (distCount === 0) {
    const insDist = db.prepare(
      'INSERT OR IGNORE INTO districts (id, slug, name_en, name_te, name_hi, sort_order, active) VALUES (?,?,?,?,?,?,1)'
    )
    DEFAULT_DISTRICTS.forEach(([slug, en, te, hi], idx) => {
      insDist.run(slug, slug, en, te, hi, idx + 1)
    })
  }

  // Seed settings
  const insSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value_json, updated_at) VALUES (?,?,?)')
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    insSetting.run(k, JSON.stringify(v), now)
  }

  // Seed default Super Admin & Reporter users
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c
  if (userCount === 0) {
    const insUser = db.prepare(
      'INSERT OR IGNORE INTO users (id, username, name, email, role, district, password_hash, active, created_at) VALUES (?,?,?,?,?,?,?,1,?)'
    )
    insUser.run(
      'user-admin', 'admin', 'Chief Administrator', 'admin@telanganaecho.in',
      'super_admin', 'Hyderabad', hashPassword(adminPassword), now
    )
    insUser.run(
      'user-reporter', 'reporter', 'Field Reporter', 'news@telanganaecho.in',
      'reporter', 'Hyderabad', hashPassword(reporterPassword), now
    )
  } else {
    // Sync admin password from env if provided explicitly
    if (process.env.ADMIN_PASSWORD && process.env.SYNC_ADMIN_PASSWORD !== '0') {
      const adminRow = db.prepare('SELECT id FROM users WHERE username = ?').get('admin')
      if (adminRow && process.env.RESET_ADMIN_ON_START === '1') {
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(adminPassword), adminRow.id)
      }
    }
  }

  // Seed broadcast schedule (honest offline standby — never fake live!)
  const progCount = db.prepare('SELECT COUNT(*) as c FROM broadcast_programs').get().c
  if (progCount === 0) {
    const insProg = db.prepare(
      'INSERT INTO broadcast_programs (id, title, title_te, host, description, category, start_time, end_time, day_of_week, is_special, status, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
    )
    const schedule = [
      ['Morning Telangana Briefing', 'ఉదయం తెలంగాణ బ్రీఫింగ్', 'TE LIVE Desk', 'Key overnight updates, weather and headlines from all 33 districts.', 'bulletin', '07:00', '08:00', 'Daily', 0, 1],
      ['Hyderabad Updates', 'హైదరాబాద్ అప్‌డేట్స్', 'City Desk', 'Civic infrastructure, metro, traffic, and GHMC updates.', 'bulletin', '09:00', '10:00', 'Daily', 0, 2],
      ['Telangana Roundup', 'తెలంగాణ రౌండప్', 'State Desk', 'Governance, schemes, Assembly, and agriculture reporting.', 'bulletin', '10:00', '11:00', 'Daily', 0, 3],
      ['Political Bulletin', 'రాజకీయ బులెటిన్', 'Political Bureau', 'Policy debates and verified political developments.', 'debate', '11:00', '12:00', 'Daily', 0, 4],
      ['Districts at a Glance', 'జిల్లాల వార్తలు', 'District Network', 'Direct dispatches from district reporters across Telangana.', 'ground', '12:00', '13:00', 'Daily', 0, 5],
      ['Telangana Economy & Agri', 'తెలంగాణ ఆర్థికం & వ్యవసాయం', 'Business Desk', 'Markets, IT corridor, real estate, and farmer updates.', 'business', '13:00', '14:00', 'Daily', 0, 6],
      ['Prime Debate: People First', 'ప్రైమ్ డిబేట్: ప్రజల గొంతుక', 'Senior Editor', 'Panel discussion on public problems and civic accountability.', 'debate', '19:00', '20:00', 'Daily', 1, 7],
      ['Night News Digest', 'రాత్రి ముఖ్య వార్తలు', 'TE LIVE Desk', 'Complete summary of the day in Telugu and English.', 'bulletin', '21:00', '22:00', 'Daily', 0, 8]
    ]
    schedule.forEach(([t, te, h, d, c, st, en, dow, sp, ord]) => {
      insProg.run(randomUUID(), t, te, h, d, c, st, en, dow, sp, 'scheduled', ord, now)
    })
  }
}

function migrateLegacyDataJson() {
  const migId = 'legacy-data-json-v1'
  const done = db.prepare('SELECT id FROM migrations WHERE id = ?').get(migId)
  if (done) return

  const artCount = db.prepare('SELECT COUNT(*) as c FROM articles').get().c
  if (artCount > 0) {
    db.prepare('INSERT OR IGNORE INTO migrations (id, applied_at) VALUES (?,?)').run(migId, Date.now())
    return
  }

  let legacy = null
  if (fs.existsSync('data.json')) {
    try {
      legacy = JSON.parse(fs.readFileSync('data.json', 'utf8'))
    } catch {
      legacy = null
    }
  } else if (fs.existsSync('seed.json')) {
    try {
      legacy = { posts: JSON.parse(fs.readFileSync('seed.json', 'utf8')) }
    } catch {
      legacy = null
    }
  }

  const now = Date.now()
  if (legacy && Array.isArray(legacy.posts)) {
    const insArt = db.prepare(`
      INSERT OR IGNORE INTO articles (
        id, slug, cat_slug, district, mandal, village, location, img, gallery_json, video_url,
        en_title, en_sub, en_body, te_title, te_sub, te_body, hi_title, hi_sub, hi_body,
        seo_title, seo_desc, status, featured, breaking, is_ground_report, is_investigation,
        is_editor_pick, is_video, is_short, is_photo, allow_comments, position, views, likes,
        author_name, publish_at, expires_at, created_at, updated_at, demo, revisions_json
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `)
    legacy.posts.forEach((p, idx) => {
      const catSlug = LEGACY_CAT_MAP[Number(p.cat)] || 'telangana'
      const status = p.trashed ? 'trashed' : (p.live === false ? 'draft' : 'published')
      const baseSlug = slugify(p.slug || p.en?.[0] || p.te?.[0], `story-${idx}`)
      let uniqueSlug = baseSlug
      let n = 1
      while (db.prepare('SELECT id FROM articles WHERE slug = ?').get(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${n++}`
      }
      const id = String(p.id ?? randomUUID())
      insArt.run(
        id, uniqueSlug, catSlug, p.district || 'Hyderabad', p.mandal || '', p.village || '',
        p.district || 'Hyderabad', p.img || String(idx % 4), JSON.stringify(p.gallery || []),
        p.videoUrl || '',
        p.en?.[0] || '', '', p.en?.[1] || '',
        p.te?.[0] || '', '', p.te?.[1] || '',
        p.hi?.[0] || '', '', p.hi?.[1] || '',
        p.seoTitle || '', p.seoDescription || '', status,
        p.featured ? 1 : 0, p.breaking ? 1 : 0,
        catSlug === 'ground-reports' || idx < 3 ? 1 : 0,
        catSlug === 'investigations' ? 1 : 0,
        idx % 3 === 0 ? 1 : 0,
        p.videoUrl ? 1 : 0,
        catSlug === 'short-videos' ? 1 : 0,
        0, 1, p.position || idx + 1, Number(p.views || 0), Number(p.likes || 0),
        (p.author || 'Telangana Echo Desk').replace(/PublicLens/gi, 'Telangana Echo'),
        p.publishAt || null, p.expiresAt || null,
        Number(p.date || now - idx * 3600000), Number(p.date || now),
        p.demo ? 1 : 0, JSON.stringify(p.revisions || [])
      )
    })
  }

  // Migrate polls
  if (legacy?.polls?.length) {
    const insPoll = db.prepare('INSERT OR IGNORE INTO polls (id, question_en, question_te, options_json, active, created_at) VALUES (?,?,?,?,?,?)')
    legacy.polls.forEach(p => {
      insPoll.run(p.id || randomUUID(), p.questionEn || '', p.questionTe || '', JSON.stringify(p.options || []), p.active === false ? 0 : 1, now)
    })
  }

  // Migrate citizens
  if (legacy?.citizens?.length) {
    const insCit = db.prepare('INSERT OR IGNORE INTO citizens (id, tracking_id, type, category, district, mandal, title, description, name, contact, status, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    legacy.citizens.forEach(c => {
      const tid = String(c.id || `TE-${new Date().getFullYear()}-${randomBytes(2).toString('hex').toUpperCase()}`)
      insCit.run(tid, tid, 'problem', c.category || 'Public problem', c.district || 'Hyderabad', c.mandal || '', c.title || '', c.description || '', c.name || 'Anonymous Citizen', c.contact || '', c.status || 'Submitted', (c.note || '').replace(/PublicLens/gi, 'Telangana Echo'), c.createdAt || now)
    })
  }

  // Migrate promises
  if (legacy?.promises?.length) {
    const insPr = db.prepare('INSERT OR IGNORE INTO promises (id, title_en, title_te, district, announced_date, budget, progress, status, official_response) VALUES (?,?,?,?,?,?,?,?,?)')
    legacy.promises.forEach(p => {
      insPr.run(p.id || randomUUID(), p.titleEn || '', p.titleTe || '', p.district || 'Hyderabad', p.announcedDate || '', p.budget || '', Number(p.progress || 0), p.status || 'In Progress', p.officialResponse || '')
    })
  }

  // Migrate fact checks
  if (legacy?.factChecks?.length) {
    const insFc = db.prepare('INSERT OR IGNORE INTO fact_checks (id, claim_en, claim_te, verdict, summary_en, summary_te, source, date) VALUES (?,?,?,?,?,?,?,?)')
    legacy.factChecks.forEach(f => {
      insFc.run(f.id || randomUUID(), f.claimEn || '', f.claimTe || '', f.verdict || 'Misleading', f.summaryEn || '', f.summaryTe || '', f.source || '', f.date || now)
    })
  }

  // Migrate ads (rebrand PublicLens copy)
  if (legacy?.ads?.length) {
    const insAd = db.prepare('INSERT OR IGNORE INTO ads (id, slot, sponsor, title, target_url, district, active, impressions, clicks, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    legacy.ads.forEach(a => {
      insAd.run(
        a.id || randomUUID(), a.slot || 'banner',
        String(a.sponsor || 'Telangana Echo Partner').replace(/PublicLens/gi, 'Telangana Echo'),
        String(a.title || '').replace(/PublicLens/gi, 'Telangana Echo'),
        a.targetUrl || '/page/advertise', a.district || 'All', a.active === false ? 0 : 1,
        Number(a.impressions || 0), Number(a.clicks || 0), now
      )
    })
  }

  // Migrate existing ePapers
  if (legacy?.ePapers?.length) {
    const insEp = db.prepare('INSERT OR IGNORE INTO epapers (id, title, title_te, date, district, language, template, paper_size, columns, accent, price, editor, publisher, article_ids_json, published, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    legacy.ePapers.forEach(e => {
      insEp.run(e.id || randomUUID(), e.title || 'Telangana Echo Daily', 'తెలంగాణ ఎకో', e.date || new Date().toISOString().slice(0,10), e.district || 'All Telangana', e.language || 'en', e.template || 'daily', e.paperSize || 'A3', Number(e.columns || 4), e.accent || '#E50914', e.price || '', e.editor || 'Editorial Desk', e.publisher || 'Telangana Echo Media', JSON.stringify(e.articleIds || []), e.published ? 1 : 0, e.updatedAt || now, e.updatedAt || now)
    })
  }

  // Seed one initial broadsheet e-Paper edition using existing published articles if none exist
  const epCount = db.prepare('SELECT COUNT(*) as c FROM epapers').get().c
  if (epCount === 0) {
    const pubIds = db.prepare("SELECT id FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 8").all().map(r => r.id)
    if (pubIds.length) {
      db.prepare('INSERT INTO epapers (id, title, title_te, edition_no, vol_no, issue_label, date, district, language, template, paper_size, columns, accent, price, editor, publisher, allow_download, article_ids_json, published, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,1,?,?)')
        .run('ep-initial-1', 'Telangana Echo Daily', 'తెలంగాణ ఎకో', '1', 'Vol. 1', 'Daily Edition', new Date().toISOString().slice(0, 10), 'Hyderabad', 'en', 'daily', 'A3', 3, '#E50914', '', 'Chief Editor', 'Telangana Echo Media', JSON.stringify(pubIds), now, now)
    }
  }

  // Seed broadcast updates if empty (honest desk update, clearly labelled)
  const buCount = db.prepare('SELECT COUNT(*) as c FROM broadcast_updates').get().c
  if (buCount === 0) {
    db.prepare('INSERT INTO broadcast_updates (id, text_en, text_te, text_hi, location, reporter, is_breaking, created_at) VALUES (?,?,?,?,?,?,0,?)')
      .run(randomUUID(), 'Welcome to TE LIVE Broadcast Studio. Live streams and scheduled bulletins appear here when broadcasting begins.', 'TE LIVE ప్రసార స్టూడియోకు స్వాగతం. ప్రసారం ప్రారంభమైనప్పుడు ప్రత్యక్ష వీడియోలు మరియు షెడ్యూల్ ఇక్కడ కనిపిస్తాయి.', 'TE LIVE ब्रॉडकास्ट स्टूडियो में आपका स्वागत है। प्रसारण शुरू होने पर लाइव स्ट्रीम यहाँ दिखाई देगी।', 'Hyderabad', 'TE NEWS', now)
  }

  // Import existing uploads into media table
  if (fs.existsSync('uploads')) {
    const files = fs.readdirSync('uploads').filter(f => /\.(png|jpe?g|webp|gif)$/i.test(f))
    const insM = db.prepare('INSERT OR IGNORE INTO media (id, filename, url, mime, size, alt_text, uploaded_by, created_at) VALUES (?,?,?,?,?,?,?,?)')
    files.forEach(f => {
      const st = fs.statSync(path.join('uploads', f))
      insM.run(randomUUID(), f, `/uploads/${f}`, `image/${path.extname(f).slice(1)}`, st.size, f, 'migration', st.mtimeMs)
    })
  }

  // Migrate real daily views if present
  if (legacy?.analytics?.todayDate) {
    db.prepare('INSERT OR IGNORE INTO daily_stats (date, views, unique_visitors) VALUES (?,?,?)')
      .run(legacy.analytics.todayDate, Number(legacy.analytics.todayViews || 0), 0)
  }

  db.prepare('INSERT INTO audit_logs (id, user_name, action, detail, created_at) VALUES (?,?,?,?,?)')
    .run(randomUUID(), 'System', 'db_migration', 'Migrated legacy data.json to SQLite database', now)

  db.prepare('INSERT OR IGNORE INTO migrations (id, applied_at) VALUES (?,?)').run(migId, now)
}

// Helper formatters
export function formatArticleRow(r) {
  if (!r) return null
  const enBody = r.en_body || ''
  const teBody = r.te_body || ''
  const hiBody = r.hi_body || ''
  return {
    id: r.id,
    slug: r.slug,
    catSlug: r.cat_slug,
    district: r.district,
    mandal: r.mandal,
    village: r.village,
    location: r.location || r.district,
    img: r.img,
    imgPublicId: r.img_public_id || '',
    imgCredit: r.img_credit,
    gallery: safeParse(r.gallery_json, []),
    videoUrl: r.video_url,
    videoPublicId: r.video_public_id || '',
    editorNote: r.editor_note || '',
    reviewedBy: r.reviewed_by || '',
    en: [r.en_title || '', r.en_body || ''],
    te: [r.te_title || '', r.te_body || ''],
    hi: [r.hi_title || '', r.hi_body || ''],
    enSub: r.en_sub || '',
    teSub: r.te_sub || '',
    hiSub: r.hi_sub || '',
    sources: safeParse(r.sources_json, []),
    corrections: safeParse(r.corrections_json, []),
    seoTitle: r.seo_title || '',
    seoDescription: r.seo_desc || '',
    status: r.status,
    live: r.status === 'published',
    trashed: r.status === 'trashed',
    featured: !!r.featured,
    breaking: !!r.breaking,
    isGroundReport: !!r.is_ground_report,
    isInvestigation: !!r.is_investigation,
    isEditorPick: !!r.is_editor_pick,
    isVideo: !!r.is_video,
    isShort: !!r.is_short,
    isPhoto: !!r.is_photo,
    allowComments: r.allow_comments !== 0,
    position: r.position || 0,
    views: r.views || 0,
    likes: r.likes || 0,
    reactions: safeParse(r.reactions_json, { like: 0, insightful: 0, support: 0, concern: 0 }),
    authorId: r.author_id || '',
    author: r.author_name || 'Telangana Echo Desk',
    authorPhoto: r.author_photo || '',
    readingTime: estimateReadingTime(enBody || teBody || hiBody),
    publishAt: r.publish_at,
    expiresAt: r.expires_at,
    date: r.created_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    demo: !!r.demo,
    revisions: safeParse(r.revisions_json, [])
  }
}

export function safeParse(str, fallback) {
  try { return JSON.parse(str) } catch { return fallback }
}

export function getAllSettings() {
  const rows = db.prepare('SELECT key, value_json FROM settings').all()
  const out = { ...DEFAULT_SETTINGS }
  for (const row of rows) {
    out[row.key] = safeParse(row.value_json, out[row.key])
  }
  return out
}

export function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value_json, updated_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at')
    .run(key, JSON.stringify(value), Date.now())
}

export function logAudit(user, action, detail = '', ip = '') {
  db.prepare('INSERT INTO audit_logs (id, user_id, user_name, action, detail, ip, created_at) VALUES (?,?,?,?,?,?,?)')
    .run(randomUUID(), user?.id || '', user?.name || 'System', action, String(detail).slice(0, 500), ip, Date.now())
}

export function formatEpaperRow(r) {
  if (!r) return null
  return {
    id: r.id,
    title: r.title,
    titleTe: r.title_te || 'తెలంగాణ ఎకో',
    editionNo: r.edition_no || '1',
    volNo: r.vol_no || 'Vol. 1',
    issue: r.issue_label || 'Daily Edition',
    date: r.date,
    district: r.district,
    language: r.language || 'te',
    template: r.template || 'daily',
    paperSize: r.paper_size || 'A3',
    columns: r.columns || 4,
    accent: r.accent || '#E50914',
    price: r.price || '',
    editor: r.editor || '',
    publisher: r.publisher || 'Telangana Echo Media',
    allowDownload: r.allow_download !== 0,
    pages: safeParse(r.pages_json, []),
    articleIds: safeParse(r.article_ids_json, []),
    ads: safeParse(r.ads_json, []),
    published: !!r.published,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }
}

export function exportFullJsonBackup() {
  return {
    exportedAt: new Date().toISOString(),
    version: '8.0.0',
    settings: getAllSettings(),
    categories: db.prepare('SELECT * FROM categories ORDER BY sort_order').all(),
    districts: db.prepare('SELECT * FROM districts ORDER BY sort_order').all(),
    articles: db.prepare('SELECT * FROM articles ORDER BY created_at DESC').all().map(formatArticleRow),
    epapers: db.prepare('SELECT * FROM epapers ORDER BY date DESC').all().map(formatEpaperRow),
    broadcastPrograms: db.prepare('SELECT * FROM broadcast_programs ORDER BY sort_order').all(),
    broadcastUpdates: db.prepare('SELECT * FROM broadcast_updates ORDER BY created_at DESC').all(),
    polls: db.prepare('SELECT * FROM polls').all().map(p => ({ ...p, options: safeParse(p.options_json, []), active: !!p.active })),
    citizens: db.prepare('SELECT * FROM citizens ORDER BY created_at DESC').all(),
    comments: db.prepare('SELECT * FROM comments ORDER BY created_at DESC').all(),
    errorReports: db.prepare('SELECT * FROM error_reports ORDER BY created_at DESC').all(),
    promises: db.prepare('SELECT * FROM promises').all(),
    factChecks: db.prepare('SELECT * FROM fact_checks ORDER BY date DESC').all(),
    ads: db.prepare('SELECT * FROM ads ORDER BY created_at DESC').all(),
    subscribers: db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC').all(),
    media: db.prepare('SELECT * FROM media ORDER BY created_at DESC').all(),
    dailyStats: db.prepare('SELECT * FROM daily_stats ORDER BY date DESC').all(),
    users: db.prepare('SELECT id, username, name, email, role, district, active, created_at FROM users').all(),
    auditLogs: db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500').all()
  }
}
