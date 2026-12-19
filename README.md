# Lỗ Hoàng Tiến Đạt (David) — Portfolio

A portfolio that draws itself. The page is a **draw.io canvas**, and as you
scroll, a team of cursors drags out the shapes, types the labels and pulls the
connectors — ten pages of diagram, built live.

**Live:** https://tiendatdev94.github.io/portfolio/

---

## The idea

I spend my days in draw.io diagramming AWS landing zones, so the portfolio is
one: grid paper, the diagrams.net default fill/stroke palette, containers with
caption bars, swimlane-style cards, notes with folded corners, hexagons,
marching-ants selection outlines, and orthogonal connectors with flow
animation.

Nothing is pre-rendered. Scroll position drives a scheduler, and the scheduler
drives four concurrent "runners" — cursors named like CI matrix jobs — each
drawing its own branch of the page. Dependencies are inferred, so a connector
waits for both shapes it joins, and an independent card never waits for its
neighbour.

Two rules shape the whole interaction:

- **The ink never dries backwards.** Progress is monotonic per page. Scroll
  back up and finished work stays on the canvas; the cursors disappear because
  there is nothing left to draw.
- **One zoom for the document.** Like a real `.drawio` file, every page renders
  at the same scale — the tightest page's fit — so no page reads bigger than
  another.

## The ten pages

| # | Page | |
|---|---|---|
| 01 | Title | photo, name, role, stack |
| 02 | About me | how I work |
| 03 | Education & certs | HUST · IT2 · K66, Excellent Graduate (CPA 3.75), AWS SAP + SAA, TOEIC 920, and the paperwork |
| 04 | FPT Software | the employer, branching to four projects |
| 05 | Project A | Internal Developer Platform on Backstage (Japan) |
| 06 | Project B | Enterprise AWS Landing Zone, 1,000+ accounts (Germany) |
| 07 | Project C | CI/CD governance & DevSecOps (Singapore) |
| 08 | Project D | AI platform for M&A — Claude on Bedrock, MCP gateway (Germany) |
| 09 | Toolbox | the tools I'd defend in an interview, by domain |
| 10 | Contact | a flowchart that ends in an email address |

## Things worth clicking

- **The Shapes panel** — collapsed by default; the `Shapes` tab on the left
  edge opens it, and that choice is remembered. It is a real shape library:
  ~160 tools in
  ten shelves, with the whole AWS set on one of them. Drag one onto the canvas
  and it becomes part of that page's drawing — in canvas coordinates, so it
  scales with the document zoom and is still there when you scroll back. Drag
  it again to move it, click to select, `⌫` to delete. A reload clears the
  board, the same way it restarts the drawing. While the panel is open the
  canvas gives up that much width, so the document's single zoom is computed
  around it, exactly as the editor does.
- **Drag on empty canvas** — rubber-band select, like the editor. Click a shape
  to select it alone, `Esc` to clear.
- **Photo thumbnails** — open a preview dialog with the filename in its title
  bar. `←` / `→` to step through, `Esc` to close.
- **Dark mode** — the toggle in the top bar. Every shape has a dark-canvas
  palette, and the choice survives a reload.
- **Contact cards** — real links, keyboard reachable.
- **Replay** — at the bottom. Wipes the board and draws it all again.

## Built with

Nothing. One `index.html`, two generated data files, and the images.

No framework, no build step, no bundler, no runtime dependency, no third-party
request.

```
index.html     the page: styles, the ten pages' data, and the engine
icons.js       official brand mark path data (Simple Icons)
artwork.js     generated — which logo file belongs to which tool
logos/cncf/    project icons from the CNCF artwork set
logos/aws/     AWS Architecture Icons
logos/vendor/  the rest, mostly from the CNCF landscape
logos/         institution and employer logos
photos/        gallery images (thumbnail + full for each)
tools/         one-off generators for artwork.js — never run by the site
```

### Where the icons come from

Every tile is a real mark, not a drawing of one. In order of preference:

| Source | Used for | Licence |
|---|---|---|
| [CNCF artwork](https://github.com/cncf/artwork) | CNCF projects — Kubernetes, Istio, Argo, Flux, … | Apache-2.0 / CC-BY |
| [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/) | every AWS service | AWS asset terms |
| [CNCF landscape](https://github.com/cncf/landscape) | Calico, HAProxy, Grafana Loki/Mimir/Tempo, … | per project |
| [Simple Icons](https://simpleicons.org) | everything else with a published mark | CC0 |

All of it is normalised at render time: the artwork arrives at every ratio,
some with its own background and some without, so each tile is a square-ish
plate tinted and edged in that icon's own main colour — except the AWS icons,
which already ship as a square with their category gradient and so run
full-bleed. A tool with no mark I can source draws a `?` rather than a
lookalike.

To refresh or extend the set:

```sh
git clone https://github.com/cncf/artwork.git ../artwork
./tools/fetch-vendor-logos.sh                 # stages the non-CNCF logos
node tools/sync-cncf-icons.mjs ../artwork     # rewrites artwork.js + logos/
```

Every mark remains the trademark of its project or vendor; none of this
implies their endorsement.

## Running it

Open `index.html`. That's it — `file://` works, because there is nothing to
serve.

## Deploying

Pushing to `main` triggers `.github/workflows/deploy.yml`, which uploads the
repository root to GitHub Pages. No build. Set
**Settings → Pages → Source = "GitHub Actions"** once.

## Accessibility and fallbacks

- `prefers-reduced-motion` — pages render complete instead of animating, and
  the marching ants, flow arrows and cursor all stand still.
- **Below 820px wide** (or 560px tall) the page switches renderer: shapes leave
  absolute positioning and stack into a single column, because scaling a
  1180px canvas onto a phone would render 14px text at 4px. Cards still draw
  themselves top-down and labels still type.
- Contact cards and gallery thumbnails are focusable with visible focus rings.
