# Company Brain – Ember Island IT Services

Cloud Computing course project (VAMK), **Group 5**.

Company Brain is an internal app for support technicians. A technician can look up a laptop, find its customer and support agreement, see past tickets, and search support guides.

## Architecture

```
Client (Electron desktop / web browser)
        │  HTTP  (http://vamk.net:33013)
        ▼
LXC 1 – Nginx        10.0.3.113   reverse proxy, serves the web frontend
        │  HTTP  (/api → 10.0.3.114:3000)
        ▼
LXC 2 – Express API  10.0.3.114   Node.js, business logic, port 3000
        │  SQL   (10.0.3.115:3306)
        ▼
LXC 3 – MariaDB      10.0.3.115   customers, laptops, tickets, agreements (PDF), guides (Markdown)
```

| Container | SSH | Web | Runs |
|---|---|---|---|
| LXC 1 | `ssh root@vamk.net -p 23013` | http://vamk.net:33013 | Nginx |
| LXC 2 | `ssh root@vamk.net -p 23014` | – | Node.js API |
| LXC 3 | `ssh root@vamk.net -p 23015` | http://vamk.net:33015/phpmyadmin | MariaDB + phpMyAdmin |

Passwords are **not** in this repo. Ask in the team chat.

 
## Folder structure

```
company-brain/
├── api/                  Express backend API
│   ├── src/
│   │   ├── server.js     starts the API, registers routes
│   │   ├── db.js         MariaDB connection pool
│   │   ├── dates.js      date helpers (Helsinki time, agreement status)
│   │   └── routes/       customers, devices, tickets, agreements, guides
│   ├── scripts/
│   │   ├── create-schema.js   creates the tables
│   │   └── import.js          imports the sample data
│   └── .env.example      copy to .env and fill in
├── database/
│   └── schema.sql        all tables
└── sample-data/          sample data from the course (CSV, JSON, PDF, Markdown)
```

## How to run the backend on your own laptop

The database is already running in LXC 3 with all sample data. You only need to run the API.

### 1. Install

You need [Node.js](https://nodejs.org) (version 20 or newer) and Git.

```powershell
git clone https://github.com/YOUR-USERNAME/company-brain.git
cd company-brain\api
npm install
```

### 2. Create the `.env` file

```powershell
copy .env.example .env
```

Open `.env` and set `DB_PASSWORD` to the database password (ask in the team chat). The file should look like this:

```
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=companybrain
DB_PASSWORD=<ask the team>
DB_NAME=company_brain
PORT=3000
```

Never commit `.env`. It is in `.gitignore`.

### 3. Open the SSH tunnel to the database

The database port is not open to the internet. An SSH tunnel connects your laptop's port 3307 to MariaDB in LXC 3.

Open a **separate** PowerShell window and keep it open:

```powershell
ssh -p 23015 -L 3307:127.0.0.1:3306 root@vamk.net
```

### 4. Start the API

In the first window (inside the `api` folder):

```powershell
npm start
```

You should see `Company Brain API listening on port 3000`. Stop it with `Ctrl + C`.

### 5. Test in the browser

Open http://localhost:3000/api/health. It should show `{"status":"ok","database":"ok"}`.

## API endpoints

All responses are JSON, except the PDF endpoint. Add `?date=YYYY-MM-DD` to see which agreement was in force on a certain day (default is today in Helsinki).

| Method | Endpoint | Description | Try it |
|---|---|---|---|
| GET | `/api/health` | API and database check | [link](http://localhost:3000/api/health) |
| GET | `/api/customers?q=` | Search customers by name or ID | [link](http://localhost:3000/api/customers?q=west) |
| GET | `/api/customers/:id` | Customer with laptops, agreements and tickets | [link](http://localhost:3000/api/customers/CUST-002) |
| GET | `/api/devices?q=` | Search laptops by device ID, serial or model | [link](http://localhost:3000/api/devices?q=1042) |
| GET | `/api/devices/:id` | Laptop with customer, current agreement and tickets | [link](http://localhost:3000/api/devices/LT-1042?date=2026-11-20) |
| GET | `/api/tickets/:id` | One ticket (device can be empty) | [link](http://localhost:3000/api/tickets/HD-210) |
| GET | `/api/agreements/:id/pdf` | Opens the agreement PDF | [link](http://localhost:3000/api/agreements/AGR-002-2026B/pdf) |
| GET | `/api/guides?q=` | Search published guides (`&status=all` includes drafts and archived) | [link](http://localhost:3000/api/guides?q=loan) |
| GET | `/api/guides/:id` | Current published version of a guide | [link](http://localhost:3000/api/guides/GUIDE-101) |
| GET | `/api/guides/:id?version=1.0` | A specific version | [link](http://localhost:3000/api/guides/GUIDE-101?version=1.0) |
| GET | `/api/guides/:id?date=YYYY-MM-DD` | The version in force on that date | [link](http://localhost:3000/api/guides/GUIDE-101?date=2026-11-12) |
| GET | `/api/guides/:id/versions` | All versions of a guide | [link](http://localhost:3000/api/guides/GUIDE-101/versions) |

Example: `GET /api/devices/LT-1042?date=2026-11-20`

```json
{
  "device_id": "LT-1042",
  "customer_id": "CUST-002",
  "manufacturer": "Dell",
  "model": "Latitude 5450",
  "status": "in_repair",
  "customer": { "customer_id": "CUST-002", "organisation_name": "West Quay Accounting" },
  "current_agreement": {
    "agreement_id": "AGR-002-2026B",
    "title": "Premium IT support",
    "valid_from": "2026-10-01",
    "valid_until": "2027-09-30",
    "status": "current",
    "pdf_url": "/api/agreements/AGR-002-2026B/pdf"
  },
  "tickets": [ { "ticket_id": "HD-230", "status": "open" }, { "ticket_id": "HD-218", "status": "resolved" } ]
}
```

If something is not found, the API returns status `404` and `{"error": "..."}`.

## Database

Tables: `customers`, `laptops`, `tickets`, `agreements`, `guides`. See `database/schema.sql`.

- Laptops, tickets and agreements are linked to a customer with `customer_id`.
- A ticket can be linked to a laptop with `device_id`, or have no laptop (`NULL`).
- Agreement PDFs are stored in the database (`pdf_data`, LONGBLOB).
- Each guide version is one row (`guide_id` + `version`) with status `published`, `draft` or `archived`. Normal search shows only published guides.

### How to access the database

The database is **MariaDB** in LXC 3 (`10.0.3.115`). Database name: `company_brain`, user: `companybrain`.
You need two passwords. Ask for them in the team chat (they are not in this repo):

- the **root password** for SSH into the containers
- the **database password** for the `companybrain` user

There are 3 ways to access it:

**1. phpMyAdmin in the browser (easiest, to look at the data)**

Open http://vamk.net:33015/phpmyadmin and log in with user `companybrain` and the database password.
Click `company_brain` on the left to see the tables. Nothing needs to be installed.

**2. Through the API on your laptop (for development)**

Open an SSH tunnel and keep the window open (see "How to run the backend" above):

```powershell
ssh -p 23015 -L 3307:127.0.0.1:3306 root@vamk.net
```

The tunnel connects your laptop's port `3307` to MariaDB in LXC 3. The API uses it through `.env` (`DB_HOST=127.0.0.1`, `DB_PORT=3307`).

**3. Command line inside the container (for admin work)**

```powershell
ssh root@vamk.net -p 23015
mysql -u companybrain -p company_brain
```

Then you can run SQL, for example `SELECT * FROM laptops;`. Type `exit` to leave.

> **We all share one database.** The commands below **delete all data and import it again** for everyone.
> Tell the team in the chat before you run them.

```powershell
npm run db:schema
npm run db:import
```

## Common problems

| Problem | Fix |
|---|---|
| `{"error":"Server error"}` and `ECONNREFUSED` in the API window | The SSH tunnel is closed. Open it again (step 3). |
| `Access denied for user 'companybrain'` | Check `DB_PASSWORD` and `DB_PORT=3307` in `.env`. |
| `Missing script: "start"` | Run `npm install` in the `api` folder and check `package.json`. |
| Port 3307 already in use | Another tunnel is already open. Close it or use it. |
