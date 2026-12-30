Telangana Echo News 6.0 | Telangana Echo Media Network
Install Node.js 24 LTS. Extract the entire zip. On Windows double-click Start.bat or run node server.mjs in this folder. Keep the terminal open. Visit http://127.0.0.1:3000 and use Admin in the footer. Copy the temporary password printed in the terminal. It changes on restart. For a fixed password set ADMIN_PASSWORD (12+ characters) in your server environment. One editor session at a time.

Click a headline in Newsroom to edit. The most recently published story leads. Saving a published article as draft removes it from the reader site. Delete all ten samples before launch. Sample covers are AI illustrations. Use your own licensed HTTPS photo URLs for reporting. Back up data.json after edits. Do not expose this folder through a static server.

The reader interface uses browser language on first visit and remembers manual selection. Both article versions are stored locally. For automatic article translation enable Google Cloud Translation Basic v2 with billing and a restricted API key. In Windows PowerShell before starting:
$env:TRANSLATE_KEY = 'your-key'
node server.mjs
Use Translate in the editor after entering the headline and text. This sends those fields to Google and can incur charges. Review before publishing. Manual bilingual entry works offline.

Local prototype. For public hosting use persistent storage and a TLS reverse proxy to localhost:3000, set SECURE_COOKIE=1 and ADMIN_PASSWORD, limit login attempts at the proxy and test backups. Connect your own domain and verify the email accounts and social handles. Watch Live opens YouTube. No stream, domain, mailboxes or accounts are provisioned.

Telangana Echo E-Paper Studio (upgrade)
Open Admin Studio ? E-Paper Studio to build a newspaper edition from current articles. The studio stores draft and published editions in data.json, with language, district, template, paper size, column count, branding colour, editor, publisher, date, and selected story IDs. Published editions appear in the reader E-Paper button and are preserved in the edition archive. Print / Save PDF uses the browser print dialog; select a PDF printer there. Print output follows the selected paper size where the browser supports it. The current studio provides a structured newspaper layout and print flow; it does not yet provide freeform drag-and-drop block editing or server-rendered PDFs.

Article sharing
Published article slugs are available at /news/{slug}, /te/news/{slug}, and /hi/news/{slug}. Shared article pages include Open Graph title, description, image, and canonical URL metadata, then open the article in the reader. Article actions include WhatsApp, Telegram, Facebook, X, native device sharing when available, Copy link, email, and print. Social network publishing and OAuth account connections require separate official platform credentials and are not configured by this local project.

New API additions
GET /api/bootstrap now includes published ePapers. POST /api/admin/epaper/save saves or publishes an edition and requires an administrator session. POST /api/admin/epaper/delete removes a saved edition and requires an administrator session. Article permalink routes return the application shell with article-specific social metadata.


Telangana Echo rebrand notes
The public reader and Echo Studio use the Telangana Echo identity and custom TE echo mark. Existing data.json article IDs and records are retained. On startup, legacy default brand settings are upgraded in memory and remain available to the normal store save flow. Social handles and email addresses are proposed defaults and should be replaced in Website Customization with accounts that have been provisioned.
