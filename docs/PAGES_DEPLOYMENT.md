# GitHub Pages deployment

Public URL is [Catholic Bible Study](https://deanp-r.github.io/Bible-Study/).

## Diagnosis and workflow

The repository root HTML is a Vite source entry with a module URL of `/src/main.tsx`. It requires a Vite build. Branch-root Pages publication would deliver that entry without the browser-ready bundle or generated data. The root entry is present on GitHub and the custom Pages workflow was absent. The public URL and repository Pages settings could not be read directly from the development environment, so the selected remote source remains to be confirmed in Settings.

The [Pages workflow](../.github/workflows/pages.yml) uses the tracked snapshots, validates their pins, builds Bible and cross-reference data, runs the integrity and application tests and uploads `dist/` as the Pages artifact. The deployed HTML refers to relative bundled JavaScript and CSS, and the reader loads chapter JSON under the same project path. The GitHub-hosted build uses standard public-repository Actions and Pages. There are no private credentials, servers or external dataset downloads in the workflow.

The post-deploy job checks that the actual public URL serves a build stamped with the workflow's commit SHA. It opens the public site in desktop and mobile Chromium to check compiled HTML, readable Genesis text, CSS, the 73-book and 1,328-chapter manifest, working chapter and book navigation, refresh of a direct passage URL, and reference study. It fails on relevant asset HTTP errors and saves the screenshots as the `pages-live-browser` artifact. [GitHub custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Publish from Ubuntu

1. Open [repository Settings → Pages](https://github.com/DeanP-R/Bible-Study/settings/pages). Under **Build and deployment → Source**, select **GitHub Actions**. No template is required.
2. Run `git push origin main` in the checkout containing the deployment fix. The push starts **Publish Bible Study to Pages**. If the commit was pushed before changing the setting, go to [Actions](https://github.com/DeanP-R/Bible-Study/actions), select **Publish Bible Study to Pages**, and choose **Run workflow** on `main`.
3. Wait for the build, deployment and public verification jobs to pass. Open the resulting website and the [direct John 3:14–15 link](https://deanp-r.github.io/Bible-Study/#/read/eng-web-c/JHN/3/14-15). The successful run exposes the desktop and mobile screenshots under **Artifacts → pages-live-browser**.

For a direct public-site check from Ubuntu with Node and Chrome installed, run the following in the deployment checkout. This test targets the public domain and does not need the generated local site.

```sh
npm ci
PAGES_URL=https://deanp-r.github.io/Bible-Study/ \
EXPECTED_PAGES_COMMIT="$(git rev-parse HEAD)" npm run test:browser
```

Milestone 4 work remains paused until a successful public verification run confirms the shipped reader.
