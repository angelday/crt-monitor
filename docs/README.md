# CRT Monitor Website

A small static page describing the web component, the Aseprite extension and its native mode, the browser extension, and CRTDisplayKit. It uses only HTML and CSS, with no build step.

To preview, serve the repository root over HTTP and open `http://127.0.0.1:8765/docs/`:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

To publish after committing and pushing, choose **Settings → Pages → Build and deployment → Deploy from a branch**, select `main` and `/docs`, and save. The default project URL is `https://angelday.github.io/crt-monitor/`. See [GitHub's publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
