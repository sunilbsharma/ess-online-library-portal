# Online Library Portal

Responsive React/Vite preview for the online library portal.

## Local development

```powershell
cd services/online-library-portal
npm ci
npm run dev
```

Create a production build with `npm run build`.

## GitHub Pages preview

The `Deploy to GitHub Pages` workflow builds the portal and publishes the generated site to the `gh-pages` branch. After the first successful workflow run, open **Settings → Pages**, choose **Deploy from a branch**, then select `gh-pages` and `/(root)`.

The expected site URL is <https://sunilbsharma.github.io/ess-online-library-portal/>.

This deployment is a preview only: authentication and library operations use mock data. It is not suitable for real member or staff use.