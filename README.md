<div align="center">

<img src="readme-images/hero-rounded.svg" alt="Vivid Flow creative workspace" width="100%">

# Vivid Flow

**Where ideas connect and creativity takes shape.**

A visual workspace for AI ideation, moodboards and connected creative workflows.

[**Download for Mac · v0.1.2**](https://github.com/hellojulian/vivid-flow/releases/download/v0.1.2/vivid-flow-0.1.2-universal.dmg) · [Explore the website](https://hellojulian.github.io/vivid-flow/) · [All releases](https://github.com/hellojulian/vivid-flow/releases)

Apple Silicon & Intel · macOS 13+

</div>

---

## A canvas for creative possibilities

Vivid Flow brings visual exploration and reusable AI workflows together in a single desktop environment. Move from a loose creative direction to a connected sequence of generative tools without losing sight of the bigger picture.

- **Ideate** — explore images and videos on a flexible visual canvas.
- **Node editor** — connect image, video and 3D generation stages into reusable workflows.
- **Moodboards** — bring visual references together to explore an aesthetic.
- **Prompt library** — curate and reuse creative prompts.
- **Media and 3D previews** — inspect generated assets within the workspace.
- **Saved workflows** — return to creative experiments and build on them.

## Design and development

An independent Studio Hola product by Jules Conway. I designed and built the creative workspace around two complementary interaction models: a free-form canvas for visual exploration and a node editor for repeatable generative workflows. The design challenge is making powerful model chaining approachable without sacrificing the flexibility of an exploratory creative process.

## Download Vivid Flow

| | Current release |
| :--- | :--- |
| Version | **0.1.2** |
| Architecture | Universal: Apple Silicon & Intel |
| System requirements | macOS 13 or later |
| Distribution | Developer ID signed and Apple-notarised |
| Installer | [Download DMG](https://github.com/hellojulian/vivid-flow/releases/download/v0.1.2/vivid-flow-0.1.2-universal.dmg) · [ZIP](https://github.com/hellojulian/vivid-flow/releases/download/v0.1.2/vivid-flow-0.1.2-universal.zip) |
| Verification | [SHA-256 checksums](https://github.com/hellojulian/vivid-flow/releases/download/v0.1.2/sha256sums.txt) |

Open the DMG and drag Vivid Flow into Applications. Quit the app before replacing an earlier installation; existing work remains in its application-data folder.

To use generation, add your own fal API key in Settings. Generation uses your provider account and credits. Content is stored locally; prompts and reference media used for generation are sent to fal.

## What's new

The notarised 7 December 2026 rebuild introduces refined workspace interfaces, improved onboarding, safer workspace saves and recovery, and security improvements.

[Read full release notes and verification limitations](https://github.com/hellojulian/vivid-flow/releases/tag/v0.1.2)

## About this repository

This public repository hosts the Vivid Flow marketing website and release downloads. Application files, runtime data and API keys are not part of the website repository or deployment.

<details>
<summary>Website maintenance and deployment</summary>

`site/` contains the static website, local images, fonts and published runtime assets. GitHub Pages deploys it via `.github/workflows/pages.yml`. The export preserves responsive layout, interactions and the privacy page at `/terms/`. Host-only badge, analytics and editor bootstrap are excluded. `site/hosting.css` fixes small-screen navigation clipping; export provenance and page hashes are recorded in `reports/export.json`.

### Local preview

```sh
node scripts/preview.mjs
```

Open `http://127.0.0.1:3320/vivid-flow/`.

Download URLs are configured in `scripts/release-config.mjs` and applied to both static buttons and hydrated desktop/mobile navigation. Update that file when changing the release version or build.

### Refresh from Framer

After publishing changes in Framer:

```sh
npm ci
npm run export
npm run check
```

Review desktop/mobile layout and interactions before committing. The exporter mirrors assets into `site/`; GitHub Pages does not depend on the original asset CDN at runtime. Routes are discovered from the source sitemap and rewritten using the `/vivid-flow/` project base path.

Push reviewed changes to `main` to deploy, or run **Deploy Vivid Flow website** from Actions.

</details>

---

<div align="center">

**Designed and developed by Studio Hola**

[Project case study](https://studiohola.au/work/vivid-flow) · [Studio Hola](https://studiohola.au/)

</div>
