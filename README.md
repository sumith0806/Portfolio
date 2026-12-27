# Sumith Chowdary — 3D Portfolio

Static 3D portfolio site for Maddipudi Sumith Chowdary built with vanilla HTML, CSS, JavaScript, and Three.js.

## Features

- Interactive WebGL hero sculpture, 3D lung scan illustration, and 3D candlestick chart with scroll-linked transitions.
- Detailed Projects section with workflow steps, metadata, expandable native `<details>` breakdowns, and a link to the Hotel Management System project.
- Interactive skill console covering IT and Non-IT domains.
- Light, dark, and system theme switching (`theme.js`).
- Contact form powered by EmailJS public keys with a `mailto:` fallback (`contact.js`).

## Local Preview

No build step or package installation is required.

```bash
cd Sumith_Portfolio_3D
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser.

## Deployment

### GitHub Pages (Free)

1. Push this repository (`main` branch) to a public GitHub repo.
2. In GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
4. Your site will be published at `https://sumith0806.github.io/Portfolio/`.

### Contact Form Note

`contact.js` uses public EmailJS configuration (no server secrets). If domain restrictions are enabled in the EmailJS dashboard, add your deployed domain (e.g. `https://sumith0806.github.io`).
