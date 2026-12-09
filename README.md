# Company Brain – Ember Island IT Services

Cloud Computing course project (VAMK), **Group 5**.

Company Brain is an internal app for the support technicians of Ember Island IT Services (a fictional company).
A technician can look up a laptop, find its customer and the support agreement in force, review past tickets,
open the agreement PDF and search the current support guides – all in one place.

**Live system:** http://vamk.net:33013 (web) · [Windows desktop app](https://github.com/gauravjsh8/company-brain/releases/tag/desktop-v1.0.0)

---

## Contents

1. [Architecture](#architecture)
2. [Technologies](#technologies)
3. [Project status](#project-status)
4. [Using the app](#using-the-app)
5. [Demo scenarios](#demo-scenarios)
6. [Folder structure](#folder-structure)
7. [API documentation](#api-documentation)
8. [Database](#database)
9. [Deployment](#deployment)
10. [Local development](#local-development)
11. [Team workflow](#team-workflow)
12. [Security](#security)
13. [Design decisions](#design-decisions)
14. [Common problems](#common-problems)
15. [Limitations and future work](#limitations-and-future-work)

---

## Architecture

The system has three layers on three Proxmox LXC containers, plus two clients that use the same frontend.

```
 Web browser                 Electron desktop app (Windows)
      │                              │  loads http://vamk.net:33013
      └──────────────┬───────────────┘
                     │  HTTP  vamk.net:33013  (school router → container 13, port 80)
                     ▼
 LXC 13 – Nginx           10.0.3.113   serves the web frontend, forwards /api/ to the API
                     │  HTTP  /api/ → 10.0.3.114:3000   (internal network)
                     ▼
 LXC 14 – Express API     10.0.3.114   Node.js, business rules, systemd service, port 3000
                     │  SQL   10.0.3.115:3306            (internal network)
                     ▼
 LXC 15 – MariaDB         10.0.3.115   customers, laptops, tickets, agreements (PDF), guides (Markdown)
```

| Container | SSH | Web | Internal IP | Runs |
|---|---|---|---|---|
| LXC 13 | `ssh root@vamk.net -p 23013` | http://vamk.net:33013 | 10.0.3.113 | Nginx + web frontend |
| LXC 14 | `ssh root@vamk.net -p 23014` | – | 10.0.3.114 | Express API (`company-brain-api` service) |
| LXC 15 | `ssh root@vamk.net -p 23015` | http://vamk.net:33015/phpmyadmin | 10.0.3.115 | MariaDB + phpMyAdmin |

Port rule: `230xx` = SSH (port 22 inside the container), `330xx` = web (port 80 inside). The last two digits are the container number.

Only ports 22 and 80 are reachable from the internet. The API (3000) and the database (3306) are only reachable
inside the internal `10.0.3.x` network.

Passwords are **not** in this repo. Ask in the team chat.

### How one request flows

Example: the technician opens laptop `LT-1042`.

1. Browser / desktop app: `GET http://vamk.net:33013/api/devices/LT-1042`
2. School router: port 33013 → container 13, port 80
3. Nginx: the path starts with `/api/` → forward to `http://10.0.3.114:3000/api/devices/LT-1042`
4. Express: `routes/devices.js` runs 4 SQL queries (laptop, customer, tickets, agreement in force)
5. MariaDB on 10.0.3.115 returns the rows
6. Express returns one JSON answer → Nginx → the client draws the device page

---

## Technologies

| Layer | Technology | Purpose |
|---|---|---|
| Web frontend | HTML, CSS, plain JavaScript | Single-page app with hash routing (`#/device/LT-1042`) |
| | marked + DOMPurify | Markdown guides → safe HTML |
| Desktop client | Electron, electron-builder, NSIS | Windows app that loads the hosted frontend; Windows installer |
| Reverse proxy | Nginx | Serves the frontend, forwards `/api/` to the API |
| Backend | Node.js 20, Express 5 | REST API |
| | mysql2 | MariaDB connection pool |
| | dotenv | Settings from `.env` |
| | csv-parse, gray-matter | Sample data import (CSV, Markdown front matter) |
| Database | MariaDB 11 | Relational data with foreign keys |
| Hosting | Proxmox LXC (Debian 13) | Three containers |
| Process manager | systemd | Keeps the API running |
| Version control | Git + GitHub, GitHub Projects | Code, pull requests, task board |

---

## Project status

| Part | Status |
|---|---|
| Database schema + sample data import | ✅ Done |
| Backend API | ✅ Done, deployed on LXC 14 (systemd) |
| Nginx reverse proxy | ✅ Done, LXC 13 |
| Web frontend | ✅ Done, live at http://vamk.net:33013 |
| Windows desktop app (Electron) | ✅ Released: [desktop-v1.0.0](https://github.com/gauravjsh8/company-brain/releases/tag/desktop-v1.0.0) |
| Documentation | ✅ This README + `desktop/README.md` |
| Task board | GitHub Projects: *Company-Brain* |

---

## Using the app

### Web

Open **http://vamk.net:33013**. Nothing needs to be installed.

### Desktop (Windows)

1. Download `Company.Brain.Setup.1.0.0.exe` from the [release page](https://github.com/gauravjsh8/company-brain/releases/tag/desktop-v1.0.0).
2. Run it. The installer is unsigned, so Windows may show "Windows protected your PC" → **More info** → **Run anyway**.
3. Start **Company Brain** from the desktop shortcut or the Start menu.

The desktop app shows the hosted frontend, so frontend updates on the server appear in the desktop app automatically.
If the server can't be reached, it shows an offline page with a **Retry** button.

To run the desktop app from source, see [`desktop/README.md`](desktop/README.md):

```powershell
cd desktop
npm.cmd ci        # first time only
npm.cmd start
```

### What a technician can do

- Search customers by organisation name or customer ID
- Search laptops by device ID (also serial number or model)
- Open a customer: laptops, support agreements (current / expired) with PDFs, tickets
- Open a laptop: owner, the agreement in force, the laptop's tickets
- Search support guides and read the current version as formatted Markdown, with links between guides and a version selector

---

## Demo scenarios

These come from the sample data README. All can be shown in the app or with the API links.

| # | Scenario | How to show it |
|---|---|---|
| 1 | Friday 20 Nov 2026, 17:30: laptop **LT-1042** won't start | Search `LT-1042` → owner West Quay Accounting, **Premium** agreement (PDF), previous incident **HD-218**, open ticket **HD-230**. Then guides: *Loan device policy* → *After-hours support*. Still to confirm: loan unit availability and pickup (duty technician) |
| 2 | Compare loan eligibility for **CUST-001** and **CUST-002** | Open both customers and their agreement PDFs (Standard vs Premium) |
| 3 | Pickup location on **12 Nov 2026** vs today | Guide *Loan device policy*: version 1.0 = Office A; current 2.0 = Office B. API: `/api/guides/GUIDE-101?date=2026-11-12`. The v3 draft (Office C) is not shown because drafts are not published |
| 4 | Ticket **HD-210** with a customer but no laptop | Open customer **CUST-003** → ticket HD-210 has no device. API: `/api/tickets/HD-210` |
| 5 | Can a specific unit / Friday pickup be confirmed for **HD-230**? | No. The inventory snapshot (15:45) and the handover note only show that the duty technician still has to confirm a unit and pickup |

---

## Folder structure

```
company-brain/
├── api/                        Express backend API (runs on LXC 14)
│   ├── src/
│   │   ├── server.js           starts the API, registers routes, error handling
│   │   ├── db.js               MariaDB connection pool (settings from .env)
│   │   ├── dates.js            Helsinki date helpers, agreement status
│   │   └── routes/
│   │       ├── customers.js    search + customer details
│   │       ├── devices.js      search + device details (agreement in force)
│   │       ├── tickets.js      one ticket
│   │       ├── agreements.js   agreement PDF
│   │       └── guides.js       guide search, versions, version by date
│   ├── scripts/
│   │   ├── create-schema.js    creates the tables from database/schema.sql
│   │   └── import.js           imports the sample data
│   ├── package.json
│   └── .env.example            copy to .env and fill in (never commit .env)
├── frontend/                   web frontend (served by Nginx on LXC 13)
│   ├── index.html              page frame: top bar, menu, empty <main id="app">
│   ├── style.css
│   └── app.js                  views, router, API calls
├── desktop/                    Electron Windows client (see desktop/README.md)
│   ├── main.cjs, preload.cjs, config.json, offline.html
│   ├── electron-builder.yml
│   └── assets/icon.ico
├── database/
│   └── schema.sql              all tables, keys and indexes
├── deploy/
│   ├── company-brain-api.service   systemd service (LXC 14)
│   └── nginx-company-brain.conf    Nginx site config (LXC 13)
└── sample-data/                course sample data (CSV, JSON, PDF, Markdown)
```

---

## API documentation

Base URL: **http://vamk.net:33013** (locally: http://localhost:3000).
All endpoints are `GET`. Responses are JSON, except the PDF endpoint.

Add `?date=YYYY-MM-DD` to customer and device details to see which agreement was in force on that day
(default: today in Europe/Helsinki).

| Endpoint | Input | Returns | Try it |
|---|---|---|---|
| `/api/health` | – | `{"status":"ok","database":"ok"}` | [link](http://vamk.net:33013/api/health) |
| `/api/customers?q=` | `q`: part of name or customer ID (empty = all) | List of customers | [link](http://vamk.net:33013/api/customers?q=west) |
| `/api/customers/:id` | `id`, optional `date` | Customer + `laptops`, `agreements` (with `status` and `pdf_url`), `tickets` | [link](http://vamk.net:33013/api/customers/CUST-002) |
| `/api/devices?q=` | `q`: part of device ID, serial number or model | List of laptops with `organisation_name` | [link](http://vamk.net:33013/api/devices?q=1042) |
| `/api/devices/:id` | `id`, optional `date` | Laptop + `customer`, `current_agreement` (or `null`), `tickets` | [link](http://vamk.net:33013/api/devices/LT-1042?date=2026-11-20) |
| `/api/tickets/:id` | `id` | Ticket + customer name and laptop model (laptop can be `null`) | [link](http://vamk.net:33013/api/tickets/HD-210) |
| `/api/agreements/:id/pdf` | `id` | The PDF (`Content-Type: application/pdf`, opens inline) | [link](http://vamk.net:33013/api/agreements/AGR-002-2026B/pdf) |
| `/api/guides?q=` | `q`: keyword; `status=all` includes drafts and archived | List of guides (published only by default) | [link](http://vamk.net:33013/api/guides?q=loan) |
| `/api/guides/:id` | `id` | Current published version with `content_md` | [link](http://vamk.net:33013/api/guides/GUIDE-101) |
| `/api/guides/:id?version=` | `version`, e.g. `1.0` | That version | [link](http://vamk.net:33013/api/guides/GUIDE-101?version=1.0) |
| `/api/guides/:id?date=` | `date` | The version in force on that date (drafts excluded) | [link](http://vamk.net:33013/api/guides/GUIDE-101?date=2026-11-12) |
| `/api/guides/:id/versions` | `id` | All versions of a guide | [link](http://vamk.net:33013/api/guides/GUIDE-101/versions) |

### Example response

`GET /api/devices/LT-1042?date=2026-11-20` (shortened)

```json
{
  "device_id": "LT-1042",
  "customer_id": "CUST-002",
  "manufacturer": "Dell",
  "model": "Latitude 5450",
  "status": "in_repair",
  "date": "2026-11-20",
  "customer": { "customer_id": "CUST-002", "organisation_name": "West Quay Accounting" },
  "current_agreement": {
    "agreement_id": "AGR-002-2026B",
    "title": "Premium IT support",
    "valid_from": "2026-10-01",
    "valid_until": "2027-09-30",
    "status": "current",
    "pdf_url": "/api/agreements/AGR-002-2026B/pdf"
  },
  "tickets": [
    { "ticket_id": "HD-230", "title": "Laptop fails on Friday evening", "status": "open" },
    { "ticket_id": "HD-218", "title": "Laptop will not start", "status": "resolved" }
  ]
}
```

### Errors

| Status | When | Body |
|---|---|---|
| `404` | The ID doesn't exist | `{"error": "Device LT-9999 not found"}` |
| `500` | Server or database problem | `{"error": "Server error"}` |

A search with no matches returns `200` and `[]`.

---

## Database

MariaDB database `company_brain` on LXC 15. Schema: [`database/schema.sql`](database/schema.sql).

| Table | Primary key | Links to | Notes |
|---|---|---|---|
| `customers` | `customer_id` | – | Organisation, support email, site |
| `laptops` | `device_id` | `customers` | `serial_number` is unique; status `active` / `in_repair` / `retired` |
| `tickets` | `ticket_id` | `customers`, `laptops` | `device_id` and `resolution` can be `NULL` |
| `agreements` | `agreement_id` | `customers` | `valid_from` / `valid_until` (end date inclusive); the PDF is stored in `pdf_data` (LONGBLOB) |
| `guides` | `guide_id` + `version` | – | One row per version; status `published` / `draft` / `archived`; Markdown in `content_md` |

- Foreign keys guarantee that every laptop, ticket and agreement belongs to an existing customer.
- Ticket times are stored in UTC and shown in Helsinki time.
- During import, links between guides (`loan-device-policy-v2.md`) are rewritten to `guide:GUIDE-101`; the frontend turns them into app links.

### Accessing the database

You need the **root password** (SSH) and the **database password** (`companybrain` user). Ask in the team chat.

1. **phpMyAdmin:** http://vamk.net:33015/phpmyadmin, user `companybrain`.
2. **Command line on LXC 15:**
   ```bash
   ssh root@vamk.net -p 23015
   mysql -u companybrain -p company_brain
   ```
3. **From your laptop through an SSH tunnel** (for the import scripts or a local API):
   ```powershell
   ssh -p 23015 -L 3307:127.0.0.1:3306 root@vamk.net
   ```

The `companybrain` user can only log in from `localhost` and `10.0.3.114` (the API container).

### Re-creating the data

> **We all share one database.** These commands delete all data and import it again for everyone.
> Tell the team before running them.

```powershell
cd api
npm run db:schema    # needs the SSH tunnel open
npm run db:import
```

---

## Deployment

The servers always deploy from GitHub (`main`). Each of LXC 13 and LXC 14 has its own clone in `/opt/company-brain`.

### LXC 15 – MariaDB (one time)

```bash
mysql -u root -p
#   CREATE DATABASE company_brain CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
#   CREATE USER 'companybrain'@'localhost'  IDENTIFIED BY '<password>';
#   CREATE USER 'companybrain'@'10.0.3.114' IDENTIFIED BY '<password>';
#   GRANT ALL ON company_brain.* TO 'companybrain'@'localhost';
#   GRANT ALL ON company_brain.* TO 'companybrain'@'10.0.3.114';
#   FLUSH PRIVILEGES;
sed -i 's/^bind-address.*/bind-address = 0.0.0.0/' /etc/mysql/mariadb.conf.d/50-server.cnf
systemctl restart mariadb
```

Then create the tables and import the data from a laptop (see [Re-creating the data](#re-creating-the-data)).

### LXC 14 – API (one time)

```bash
systemctl disable --now apache2 mariadb
apt update && apt install -y nodejs npm git curl
useradd --system --no-create-home --shell /usr/sbin/nologin companybrain
git clone https://github.com/gauravjsh8/company-brain.git /opt/company-brain
cd /opt/company-brain/api
npm install --omit=dev
nano .env      # DB_HOST=10.0.3.115, DB_PORT=3306, DB_USER, DB_PASSWORD, DB_NAME, PORT=3000
chown companybrain .env && chmod 600 .env
cp /opt/company-brain/deploy/company-brain-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now company-brain-api
curl http://localhost:3000/api/health
```

### LXC 13 – Nginx + frontend (one time)

```bash
systemctl disable --now apache2 mariadb
apt update && apt install -y nginx git curl
git clone https://github.com/gauravjsh8/company-brain.git /opt/company-brain
cp /opt/company-brain/deploy/nginx-company-brain.conf /etc/nginx/sites-available/company-brain
ln -s /etc/nginx/sites-available/company-brain /etc/nginx/sites-enabled/company-brain
rm /etc/nginx/sites-enabled/default
mkdir -p /var/www/company-brain
cp /opt/company-brain/frontend/{index.html,style.css,app.js} /var/www/company-brain/
nginx -t && systemctl reload nginx
```

`/opt/company-brain` is the repo copy; `/var/www/company-brain` holds only the published frontend files that Nginx serves.

### Updating after a push to `main`

| What changed | Where | Commands |
|---|---|---|
| API code | LXC 14 | `cd /opt/company-brain && git pull && cd api && npm install --omit=dev && systemctl restart company-brain-api` |
| Frontend | LXC 13 | `cd /opt/company-brain && git pull && cp frontend/index.html frontend/style.css frontend/app.js /var/www/company-brain/` |
| Nginx config | LXC 13 | `git pull`, copy `deploy/nginx-company-brain.conf` to `/etc/nginx/sites-available/company-brain`, `nginx -t && systemctl reload nginx` |
| Desktop app | GitHub | Build with `npm.cmd run dist` in `desktop/`, attach the `.exe` to a new GitHub release |

After a frontend update, press **Ctrl + F5** in the browser.

### Useful server commands

| Command | Where | Purpose |
|---|---|---|
| `systemctl status company-brain-api --no-pager` | LXC 14 | Is the API running? |
| `journalctl -u company-brain-api -n 50 --no-pager` | LXC 14 | API logs and errors |
| `systemctl restart company-brain-api` | LXC 14 | Restart the API |
| `nginx -t` / `systemctl reload nginx` | LXC 13 | Check / load the Nginx config |
| `curl http://10.0.3.114:3000/api/health` | LXC 13 | Can Nginx's container reach the API? |
| `ss -tnp \| grep 3306` | LXC 15 | Live connections from the API |

---

## Local development

Only needed when you change the **API**. The frontend and desktop app can use the deployed API directly.

1. Install [Node.js](https://nodejs.org) 20+ and Git.
2. Clone and install:
   ```powershell
   git clone https://github.com/gauravjsh8/company-brain.git
   cd company-brain\api
   npm install
   copy .env.example .env
   ```
3. In `.env`: `DB_HOST=127.0.0.1`, `DB_PORT=3307`, and the database password.
4. Open the SSH tunnel in a separate window and keep it open:
   ```powershell
   ssh -p 23015 -L 3307:127.0.0.1:3306 root@vamk.net
   ```
5. Start the API and test http://localhost:3000/api/health:
   ```powershell
   npm start
   ```

---

## Team workflow

- **Board:** GitHub Projects *Company-Brain* (Todo / In Progress / Done), one issue per task with an owner and a label (`database`, `backend`, `frontend`, `deployment`, `docs`).
- **Branches:** each change on its own branch → pull request → merge into `main` → deploy from `main`.
  ```powershell
  git checkout main && git pull
  git checkout -b fix-something
  git add . && git commit -m "Describe the change"
  git push -u origin fix-something
  # GitHub: open a pull request, merge, delete the branch
  ```
- Write `Closes #<issue number>` in a pull request to close the issue automatically.
- **Never commit** `.env`, `node_modules/`, `dist/` or `release/` (see `.gitignore`).

---

## Security

- Only Nginx (port 80 on LXC 13) is reachable from the internet; the API and database stay on the internal network.
- The database user may only connect from `localhost` and the API container (`10.0.3.114`).
- The API runs as a separate system user without login rights, not as root; `.env` is readable only by that user.
- All SQL uses `?` placeholders (no SQL injection).
- The frontend escapes all data before showing it (`esc()`), and guide Markdown is cleaned with DOMPurify (no XSS).
- Electron: no Node.js in the page, context isolation and sandbox on, navigation limited to the configured server.
- Passwords are kept out of Git and shared only in private team chat.

---

## Design decisions

| Decision | Reason |
|---|---|
| **MariaDB** instead of PostgreSQL / MongoDB | The data is relational; foreign keys guarantee every record belongs to a customer. MariaDB and phpMyAdmin were already on the containers |
| **PDFs stored in the database** | All data lives in the data container, as in the architecture; the API needs no file storage |
| **One row per guide version** | Keeps history; normal search shows only `published`, so a draft never takes effect by mistake; `?date=` answers "which version applied then" |
| **Agreement status worked out in the API** | One business rule (`BETWEEN valid_from AND valid_until`, end inclusive) shared by all clients |
| **Times in UTC, shown in Helsinki time** | No confusion with summer / winter time |
| **Nginx as the only entry point** | One address for page and API, no CORS problems, internal services hidden |
| **systemd for the API** | Starts at boot, restarts after a crash, logs in the journal |
| **Plain JavaScript frontend** | No build step; easy for the whole team to read and explain |
| **Electron loads the hosted frontend** | One frontend for both clients; server updates reach the desktop app automatically |




