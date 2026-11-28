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
Buttons pointing at `#signup`, `#login`, `#demo`, `#contact` have no target yet — point them at your app or a form.
