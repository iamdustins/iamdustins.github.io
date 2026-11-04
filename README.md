# iamdustin.com

One static page that links to everything. No build step.

## Editing content

Everything on the page comes from `data/site-content.json`. Edit it by hand or with an agent, commit, and the site updates.

- `ecosystem` / `elsewhere`: each item has `status`. `"live"` with a `url` shows a link. `"soon"` shows dimmed, not clickable.
- To publish an item: set its `url` and change `status` to `"live"`.
- `profile.email` / `profile.phone`: leave empty to hide the contact section. Fill in to show it with copy buttons.
- `tape.tracks`: `{ "title": "", "artist": "", "url": "https://.../song.mp3" }`. Empty means the player shows "no tape loaded".

## Preview

```powershell
python -m http.server 8000
```

## Deploy (GitHub Pages)

1. Push this repo to GitHub.
2. Settings, Pages: deploy from branch `main`, root. Custom domain `iamdustin.com` (the `CNAME` file is already here).
3. DNS at your registrar: four `A` records for `@` pointing at `185.199.108.153`, `.109.153`, `.110.153`, `.111.153`, and a `CNAME` for `www` pointing at `<your-github-username>.github.io`.

## Subdomains

Subdomains cost nothing, but they are not automatic. A GitHub Pages repo serves only one custom domain, so each subdomain such as `braingarden.iamdustin.com` needs one of:

- its own repo with its own `CNAME` file, plus a DNS `CNAME` record for that subdomain pointing at `<your-github-username>.github.io`, or
- a DNS-level redirect to wherever that project is already hosted (Etsy, Vercel, etc.).

## Email

Zoho Mail free plan uses `MX` and `TXT` records, which do not conflict with the website records above. Zoho gives you the exact values (including the verification and DKIM keys) during setup, so copy those from Zoho rather than from here.
