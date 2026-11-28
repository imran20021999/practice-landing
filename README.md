# Docker CA — landing site

Static HTML export of the "Docker CA — CA Platform Landing Page" artifact: the home page plus 19 sub-pages (product, solutions, resources) sharing `styles.css`. No build step.

## Deploy to GitHub Pages
1. Push this repo to GitHub (this `docs/` folder at the repo root).
2. Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, Folder: `/docs` → Save.
3. Site goes live at `https://<user>.github.io/<repo>/` within a minute or two.

All links are relative, so the site works on a project sub-path or a custom domain (add a `CNAME` file here with your domain).

## Preview locally
```bash
python3 -m http.server 8000 --directory docs
```

## Placeholders to wire up
- **Signup** (`docs/signup.html`): all "Start free" buttons land here (pricing buttons add `?plan=starter|growth`). It runs in the browser only — set `SIGNUP_ENDPOINT` near the bottom of the file to your backend to create real accounts. Google/Microsoft buttons show a "coming soon" message.
- **Sign in** (`docs/login.html`): all "Sign in" links land here and sign in to the demo workspace below.
- `#demo` and `#contact` still have no target — point them at a booking link or form.

## Demo workspace (signed-in app)
Logins for both demo accounts are in `DEMO_ACCOUNTS.md`, which is git-ignored so it stays on your machine.

- **CA firm** — `docs/app/`: Dashboard, Clients, Client detail (overview · kanban · documents · filings · messages), Compliance Calendar, Engagements board, Document Vault, Billing, Team & Roles, Audit Logs, Settings.
- **Client portal** — `docs/portal/`: OTP or email sign-in, Dashboard, Documents (upload), Deadlines, Filings, Invoices (simulated payment), Messages.
- Shared code: `docs/assets/app.js` (demo auth, sample data, shell) and `docs/assets/app.css`.

Everything runs in the browser: sample data is fictional, and actions (uploads, messages, payments, board moves) are saved in that browser's localStorage, shared between the two accounts so you can see one side react to the other. **This is not real authentication** — page HTML is public, and sign-in only checks SHA-256 hashes in the browser. Replace `Practice.auth` with calls to a real backend before handling real client data.
