Safety Engineering Trainer

An independent study app for system safety engineering, defence first. It covers terms, UK and international safety law, accident theory and 50 case studies, with a 550 question bank, flashcards and a scrolling timeline from the Industrial Revolution to today.

It is a static web app. There is no server, no login and no tracking. Progress is kept on the device in the browser, and the app works offline once it has been opened.

This is not official MOD, DE&S or regulator guidance. Check the live issue of any standard or law before relying on it.


PUTTING IT ONLINE WITH GITHUB PAGES

1. Sign in at github.com, or create a free account.

2. Create a new repository. Click the plus sign at the top right, then New repository. Give it a name such as safety-trainer, set it to Public, and click Create repository.

3. On the new repository page, click "uploading an existing file". Unzip this package on your computer and drag everything inside the folder into the upload area, including the data, fonts and icons folders. Click Commit changes.

4. Go to Settings, then Pages. Under Build and deployment, set Source to "Deploy from a branch", choose the main branch and the root folder, and click Save.

5. After a minute or two the page shows your address, usually https://YOUR-USERNAME.github.io/safety-trainer/

6. Open that address on your phone. In Chrome on Android use the Install app button in the header, or the browser menu and Add to home screen. On iPhone use Share, then Add to Home Screen.


UPDATING THE CONTENT

Upload the changed files over the old ones in the repository. Then open sw.js and change the VERSION line, for example from st-2026-12-11a to st-2026-12-11b, so phones pick up the new content rather than the cached copy.


FILES

index.html            the app
data/                 terms, theories, cases, questions, timeline and eras
fonts/                Geist font, SIL Open Font License (see fonts/OFL.txt)
icons/                app icons
manifest.webmanifest  install details for phones
sw.js                 offline cache
.nojekyll             tells GitHub Pages to serve the files as they are


WORKING ON THE APP

See docs/ARCHITECTURE.md for how the files fit together, docs/HANDOFF.md for the latest status and how Gemini and Claude share work, and docs/CASE-TEMPLATE.md for the case brief format.

After any change run:
  python3 tools/build.py      (checks content, builds bundles, refreshes the offline cache list)
  python3 tests/smoke.py      (browser test, needs Python Playwright and Chrome)

The build step replaces the manual sw.js version change described above.
