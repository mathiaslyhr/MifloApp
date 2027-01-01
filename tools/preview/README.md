# Preview in the browser

Draws the app's own code in a browser, to check a page where there is no Mac.
To see the app on your phone, use `npm run phone` instead.

```bash
cd tools/preview && npm install && npm run build
```

The result is one file, `tools/preview/out/index.html`. It has no account and no
server: pages that need friends or a room must be tried in the real app.

Matches work between tabs, kept in the browser and never on the server. Serve `out`
(they need the same origin), then open `/?me=Mathias` and `/?me=Jonas` side by side.
