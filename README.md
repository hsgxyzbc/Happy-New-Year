# A Letter Wrapped in Fireworks

The app lives in [`animated-envelope-with-fireworks/`](animated-envelope-with-fireworks/).

## GitHub Pages

GitHub Pages is configured to deploy from `main` at the repository root (`/`), and
[`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) also deploys
the built app via GitHub Actions.

`index.html` at the root is the self-contained production build (generated with
`vite-plugin-singlefile`), so both the root Pages build and the Actions deployment serve
the working site.

After making changes to the app, refresh the root file from
`animated-envelope-with-fireworks/`:

```bash
npm run build:root
```
