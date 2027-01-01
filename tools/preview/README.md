# Preview in the browser

Draws the app's own code in a browser, so a change can be seen on any phone
without Xcode. Full screen on a phone, in an iPhone frame on a computer.

```bash
cd tools/preview && npm install && npm run build
```

The result is one file, `tools/preview/out/index.html`. It has no account and no
server: pages that need friends or a room must be tried in the real app.
