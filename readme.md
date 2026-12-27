# Poke Timer

A spooky, Gengar-themed browser extension that tracks time spent on the active
website, lets you save quick notes, and reminds you to take a break.

Poke Timer uses Manifest V3 and currently targets Chromium-based browsers:
Google Chrome and Microsoft Edge.

## Features

- See today's time on the active website, tracked by hostname.
- Enable website tracking only when you choose to grant the optional browser
  permission.
- Save, review, and remove timestamped notes in the Trainer Log.
- Set a break reminder from 1 minute to 24 hours; the browser displays a
  notification when it is due.
- Enjoy the Gengar-themed popup, atmospheric effects, and reduced-motion
  support.

## Install from source

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Microsoft
   Edge.
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose the project folder containing
   `manifest.json`.
5. Pin Poke Timer from the browser's Extensions menu for quick access.

Keep the selected folder in place while the extension is installed. To update
it after changing the source, reload Poke Timer from the browser's extensions
page.

## Create a ZIP package

On Windows, run this from the repository folder in PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\package.ps1
```

The script creates `dist\PokeTimer.zip`. Extract that ZIP to a permanent
folder, then use **Load unpacked** and select the extracted folder containing
`manifest.json`.

The ZIP is not a one-click installer. Browsers require users to approve
unpacked extensions. For store-based installation and automatic updates,
Poke Timer would need to be published separately to the Chrome Web Store and,
optionally, Microsoft Edge Add-ons.

## Permissions and privacy

- **Optional `tabs` permission:** used to read the active tab's hostname for
  website-time tracking. It is requested only when you select **Enable website
  tracking**. Tracking does not read page contents or URL paths.
- **`storage` permission:** stores website usage data in the browser.
- **`alarms` and `notifications` permissions:** keep usage tracking and break
  reminders working in the background.

Usage data is stored locally in the browser; historical entries older than
30 days are pruned while tracking runs. Saved timestamp notes are also stored
locally and remain until you remove them. Poke Timer does not send this data
to a server.

## Compatibility

The current Manifest V3 setup is for Chrome and Microsoft Edge. Firefox and
other browsers are not currently supported or tested.

## License

No license has been specified yet. Add a `LICENSE` file before granting
permission for others to reuse or redistribute this project.
