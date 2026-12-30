# Telangana Echo Media 5.0 — CRUD Status Matrix

All listed resources persist inside `telangana_echo.db` (SQLite WAL mode) and survive server restarts.

| Resource | Create | Read | Update | Delete / Archive | Search / Filter | Persistence Tested |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Articles (`articles`) | Yes | Yes | Yes | Yes (`trash`, `restore`, `purge`) | Yes | **PASS (across restart)** |
| Categories (`categories`) | Yes | Yes | Yes | Toggle active/nav | Yes | PASS |
| Districts (`districts`) | Seeded (33) | Yes | Via DB | — | Yes | PASS |
| Hyperlocal Locations (`locations`) | Yes | Yes | Yes | Via DB | Level/District | **PASS** |
| Staff ID Cards (`id_cards`) | Yes | Yes | Yes | Yes + Status (`active`, `suspended`, `revoked`, etc.) | Yes | **PASS** |
| Assignments (`assignments`) | Yes | Yes | Yes | Yes | District/Status | **PASS** |
| e-Papers (`epapers`) | Yes | Yes | Yes | Draft/Publish | Date/District | **PASS** |
| Broadcast Programs (`broadcast_programs`) | Yes | Yes | Yes | Yes | Status | PASS |
| Polls (`polls`) | Yes | Yes | Vote | Yes | Active | PASS |
| Dynamic Org Pages & Policies | Yes | Yes | Versioned | — | Slug | PASS |
| Job Vacancies (`job_vacancies`) | Yes | Yes | Yes | Yes | Dept/Location | PASS |
| Central Inbox (8 ticket types) | Yes (Public) | Yes (Admin) | Status + Note | — | Type/Ref | **PASS** |
| HR Employees, Attendance, Leave, Expenses, Equipment | Yes | Yes | Yes | — | Staff ID | **PASS** |
| CRM Clients, Invoices, Expenses | Yes | Yes | Status + Ref | — | Status | **PASS** |
| Teleprompter Scripts (`teleprompter_scripts`) | Yes | Yes | Yes | Yes | — | **PASS** |
| Automations (`automations`, `automation_logs`) | Yes | Yes | Toggle + Test Run | — | — | **PASS** |
| Reader Prefs (`reader_prefs`) | Yes | Yes | Upsert | — | Reader ID | **PASS** |
| Users & RBAC (`users`) | Yes | Yes | Role/Active | Yes | Role | PASS |
| Media & Edited Derivatives (`media`, `media_edits`) | Yes | Yes | Derivative copy | Yes | Filename | PASS |
