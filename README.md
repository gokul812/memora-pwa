# Memora PWA

This is the hosted Progressive Web App version of Memora.

## Features

- save content links
- search
- multi-tag support
- auto-tagging
- smart notes
- detail screen
- open link
- status toggle
- delete content
- local persistence with `localStorage`
- installable on iPhone and Android home screens

## Why this version

Unlike Expo Go, this version does not need your laptop to stay on after deployment.

## Free deployment options

### Vercel

1. Upload the `memora-pwa` folder to a GitHub repo.
2. Import that repo into Vercel.
3. Framework preset: `Other`
4. Output directory: leave empty
5. Deploy

### Netlify

1. Upload the `memora-pwa` folder to a GitHub repo.
2. Import that repo into Netlify.
3. Build command: leave empty
4. Publish directory: `.`
5. Deploy

## Local preview

You can preview it locally with any static server.

Example with Python:

```powershell
cd d:\memora\memora-pwa
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Install on iPhone

1. Open the deployed URL in Safari.
2. Tap Share.
3. Tap `Add to Home Screen`.

## Notes

- Data is stored in the browser on that device.
- If you clear browser storage, saved content is removed.
