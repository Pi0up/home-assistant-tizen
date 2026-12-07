# Home Assistant for Samsung Tizen TV

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

An open-source **Samsung Smart TV (Tizen ≥ 6.0)** client for your existing **Home Assistant Lovelace** dashboards — with **zero configuration required on Home Assistant**.

## Features

- **Zero Home Assistant setup (Native `.tpk` WebView)**: Embeds the remote-control bridge (`ha-tizen-bridge.js`) and injects it automatically on every Home Assistant page (including `/auth/authorize` login and Lovelace dashboards).
- **Smooth TV Login & Lovelace Navigation**: Shadow DOM-aware **spatial D-pad navigation** (including Samsung TV virtual keyboard `Done` key to jump from Username → Password → Log in) + toggleable **virtual mouse cursor** for complex custom cards.
- **Automatic Local Network Discovery**: Probes `homeassistant.local:8123`, `homeassistant:8123`, and scans your local `/24` LAN on port `8123` automatically.
- **Dark & Light Mode**: Dark mode by default, switchable to Light mode from the TV setup screen.
- **Clean TV Mode**: Optionally hides the Home Assistant sidebar on TV.
- **2-Second Splash Screen**: Auto-connects on launch, press **Back / Return** during the countdown to return to Settings.
- **Bilingual UI**: English (default) & French based on TV language.
- **100% Docker Build & Deploy**: No Tizen Studio GUI installation required (works on macOS Apple Silicon, Linux, and Windows).

## Remote Control Shortcuts

| Samsung Remote Key | Desktop Test Key | Action |
| --- | --- | --- |
| Arrows (`↑ ↓ ← →`) | Arrow keys | Move D-pad focus or virtual cursor |
| `OK` / `Enter` | `Enter` | Click focused card / element under cursor |
| `Done` (TV keyboard) | — | Jump to next input field (e.g. Login → Password) |
| `Back` / `Return` | `Escape` | Blur input / close dialog / go back |
| `Ch+` / `Ch−` | `PageUp` / `PageDown` | Next / Previous Lovelace view |
| **Red** (`ColorF0Red`) | `F1` | Reload dashboard |
| **Green** (`ColorF1Green`) | `F2` | Toggle sidebar visibility |
| **Yellow** (`ColorF2Yellow`) | `F3` | Toggle on-screen help legend |
| **Blue** (`ColorF3Blue`) | `F4` | Toggle **D-pad ↔ Virtual Cursor** |

---

## Build & Deploy to Samsung TV (100% Docker)

### 1. Enable Developer Mode on your Samsung TV
1. Open the **Apps** screen on your Samsung TV.
2. Press **`1 2 3 4 5`** on the remote.
3. Turn **Developer Mode** to **ON** and enter your computer's local IP address.
4. Perform a full reboot of your TV (hold the Power button until the Samsung logo appears).

### 2. Samsung Developer Certificates (Required on Tizen ≥ 7.0)
Modern Samsung TVs require packages to be signed with a Samsung certificate bound to your TV's DUID:
1. Generate `author.p12` and `distributor.p12` for your TV's DUID (using e.g. [tizencertificates](https://github.com/sreyemnayr/tizencertificates) or Tizen Studio Certificate Manager).
2. Place both files in `./certs/` (this directory is git-ignored and never committed).

### 3. Build, Sign & Deploy the Native `.tpk` App (Recommended)
```bash
npm install
./scripts/package-tpk.sh
./scripts/deploy-tpk.sh <YOUR_TV_IP>
```

*(If your `.p12` certificates use a non-empty password, prefix with `TIZEN_CERT_PASSWORD="<password>" ./scripts/package-tpk.sh`.)*

### Alternative: Lightweight Web App (`.wgt`) + Optional HACS Companion
If you prefer a pure Tizen Web App (`.wgt`) paired with the companion resource in Home Assistant:
```bash
./scripts/package-wgt.sh
./scripts/deploy-tv.sh <YOUR_TV_IP>
```
Then add `dist/ha-tizen-bridge.js` to Home Assistant (via HACS custom frontend repository or `/config/www/ha-tizen-bridge.js`).

---

## Development & Testing

```bash
npm install
npm run dev:tizen      # Preview the TV setup UI in your browser (http://localhost:5173)
npm run typecheck      # Strict TypeScript check
npm test               # Run Vitest unit test suite
npm run build          # Build dist/tizen-app/ and dist/ha-tizen-bridge.js
```

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0-only)** — see [LICENSE](LICENSE) for details.
