# Practice — landing site

Static HTML export of the "Practice — CA Platform Landing Page" artifact: the home page plus 19 sub-pages (product, solutions, resources) sharing `styles.css`. No build step.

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
- **Sign in** (`docs/login.html`): all "Sign in" links land here. Set `LOGIN_ENDPOINT` and `APP_URL` near the bottom of the file to make it live; until then it shows a "not live yet" notice.
- `#demo` and `#contact` still have no target — point them at a booking link or form.
