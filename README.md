# Clover Browser

A Windows-first Chromium desktop browser with a mint-green, frosted-glass visual direction.

## Current build: 0.1.1

Included:
- Electron desktop shell (Chromium engine)
- Multiple tabs and address/search bar
- Back, forward, reload and home controls
- Quick links on the new-tab page
- Persistent Chromium browsing partition
- Windows NSIS installer configuration
- GitHub Releases auto-updater

## Build with GitHub Actions

Open **Actions → Build Clover Browser for Windows → Run workflow**. Download the `clover-browser-windows-x64` artifact when the run completes. Pushing a version tag such as `v0.1.1` builds and publishes a GitHub Release.

The updater checks published GitHub Releases in packaged builds. The release must include the installer, `latest.yml`, and blockmap files. The tag must match the app version in `package.json`.

## Run locally

```powershell
npm install
npm start
```

This is an early development build. Review browser security, permissions, downloads, popups, certificate handling, and code signing before using it as a primary browser.
