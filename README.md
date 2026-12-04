# Fortnite Countdown Widget

The End has never sounded this good.

To build the Windows x64 installer, run `npm install` and `npm run dist:win`.
Open the setup executable in `installer-output/` and use the startup checkbox
to choose whether the widget opens when you sign in to Windows. The checkbox
starts unchecked on a fresh install.

```sh
npm install
npm start
```

Drag the artwork or countdown to move the transparent widget. Use its system tray menu to show, hide, or quit it. Hiding the widget keeps it running and refreshing in the background.

The widget checks the GitHub Pages assets at launch and every five minutes. `endstamp.txt` contains Unix seconds. `currentevent.txt` names a file in `assets/img/`, with `.webp` assumed when the extension is omitted.

The app stores the last successful download of both text files and the artwork together in Electron’s user data directory under `event-cache/snapshot.json`. It uses the bundled assets when it first starts without a saved download. The countdown stops at zero until the feed supplies a new deadline.
