# iamdustin.com — Stoic Obsidian Glass Portal

A multi-layered glass, chiaroscuro-inspired personal portal for **iamdustin.com**, blending pre-1920 discipline, classical masterworks, and modern engineering.

---

## 🏛️ Ecosystem Overview

1. **Fuck What They Told You** (`fuckwhattheytoldyou.com`): Unfiltered philosophy, mental sovereignty, counter-culture manifesto.
2. **The Plant Shop**: Rare architectural botanicals, tropical cultivars, living sculptures.
3. **The Brain Garden Piano Studio**: Pre-1920 classical piano pedagogy, polyphony, touch, and acoustic depth.
4. **Engineering & GitHub Labs** (`github.com/iamdustins`): Autonomous agents, Hermes integration, open-source code.
5. **Interactive Suno Music Player**: Custom vinyl turntable aesthetic with Web Audio API waveform visualizer and direct Suno track connector.
6. **Hermes Agent Autonomous Daemon**: JSON-driven configuration allowing your Hermes agent to live-update status, content, and links.

---

## 📬 Step-by-Step Guide: Free Zoho Mail Setup for `iamdustin.com`

Zoho offers a **Forever Free Plan** (up to 5 mailboxes, 5GB storage per user) using your custom domain.

### 1. Register for Zoho Mail Free Tier
1. Go to [zoho.com/mail](https://www.zoho.com/mail/) and scroll to the **Forever Free Plan** (or search "Zoho Mail Forever Free").
2. Select **Sign Up Now** with your existing domain: `iamdustin.com`.
3. Create your primary administrator account (e.g. `dustin@iamdustin.com` or `contact@iamdustin.com`).

### 2. Configure DNS Records in Your Domain Registrar (Namecheap, GoDaddy, Cloudflare, Google Domains, etc.)

Add the following records in your DNS Management console:

| Type | Name / Host | Value / Target | Priority | TTL | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TXT** | `@` (or blank) | `zoho-verification=zbXXXXXXXX.zoho.com` *(provided in Zoho setup)* | — | Auto / 3600 | Domain ownership verification |
| **MX** | `@` (or blank) | `mx.zoho.com` | `10` | Auto / 3600 | Primary inbound mail server |
| **MX** | `@` (or blank) | `mx2.zoho.com` | `20` | Auto / 3600 | Secondary inbound mail server |
| **MX** | `@` (or blank) | `mx3.zoho.com` | `50` | Auto / 3600 | Tertiary backup mail server |
| **TXT** | `@` (or blank) | `v=spf1 include:zoho.com ~all` | — | Auto / 3600 | SPF (Prevents your emails from landing in spam) |
| **TXT** | `zoho._domainkey` | *Paste generated DKIM public key from Zoho Admin Console* | — | Auto / 3600 | DKIM signature verification |
| **TXT** | `_dmarc` | `v=DMARC1; p=none; sp=none;` | — | Auto / 3600 | DMARC policy |

> 💡 **Important**: MX and TXT records will **NOT** conflict with your website's GitHub Pages records! You can host your site on GitHub Pages and use Zoho Mail simultaneously on the exact same domain.

---

## 🚀 Step-by-Step Guide: GitHub Pages Deployment

### 1. Initialize Git & Push to GitHub
In terminal inside this directory (`iamdustin-website`):
```bash
git init
git add .
git commit -m "Initial launch of iamdustin.com with stoic glass portal, Suno player, and Hermes daemon"
git branch -M main
git remote add origin https://github.com/iamdustins/iamdustin.com.git  # or your preferred repo name
git push -u origin main
```

### 2. Enable GitHub Pages
1. Go to repository **Settings** -> **Pages**.
2. Under **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: `main` / `(root)` -> Click **Save**.
3. Under **Custom domain**:
   - Enter `iamdustin.com`
   - Ensure the `CNAME` file in the repo root remains in place.
   - Check **Enforce HTTPS** (once certificates issue, ~15 minutes).

### 3. DNS Records for GitHub Pages (Apex Domain & WWW)
In your domain registrar DNS settings alongside Zoho:

| Type | Name / Host | Value | Purpose |
| :--- | :--- | :--- | :--- |
| **A** | `@` | `185.199.108.153` | GitHub Pages Server 1 |
| **A** | `@` | `185.199.109.153` | GitHub Pages Server 2 |
| **A** | `@` | `185.199.110.153` | GitHub Pages Server 3 |
| **A** | `@` | `185.199.111.153` | GitHub Pages Server 4 |
| **CNAME** | `www` | `iamdustins.github.io` | Points www to GitHub Pages |

---

## 🤖 Hermes Agent Integration & Live Content Updates

All website content (phone numbers, email addresses, portal links, bio, stoic quotes, and Suno tracks) is cleanly isolated in:
`data/site-content.json`

### How Hermes Can Update the Site:
1. **Direct File Commit**: Hermes can inspect and patch `data/site-content.json` directly.
2. **Push to Main**: Whenever a commit is pushed to `main`, GitHub Pages automatically redeploys in under 60 seconds.
3. **Built-in Studio Modal**: In the browser, press `Ctrl + E` (or click "Studio" in the header) to live-edit your phone number, email, or bio, and export the file with one click.
