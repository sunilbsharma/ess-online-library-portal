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

The `Deploy to GitHub Pages` workflow builds the portal and publishes it from the `main` branch. After the first push, enable GitHub Pages for this repository and select **GitHub Actions** as the build and deployment source if it is not already enabled.

The expected site URL is <https://sunilbsharma.github.io/ess-online-library-portal/>.

This deployment is a preview only: authentication and library operations use mock data. It is not suitable for real member or staff use.