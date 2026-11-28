# FeedForward website

Source for [feedforward.gives](https://www.feedforward.gives). Built with Astro; motion uses GSAP and Lenis.

## Run it

```
npm install
npm run dev       # local dev server
npm run build     # static site in dist/
```

Vercel builds and deploys from GitHub automatically (`vercel.json` sets the Astro framework).

## Common edits

- **Team members:** `src/data/team.js`. Put the photo in `public/img/team/` (at least 800px wide) and add `{ name, photo }` to `external` or `internal`. An empty list shows "Names and photos coming soon".
- **Text in a section:** each section is its own file in `src/components/`, in page order: Cover, Statement, Marquee, PhysicalWork, Beyond, WaysIn, Partners, Reel, Timeline, Impact, Team, Footer.
- **Photos:** `public/img/`. Use original phone files, not screenshots, so they stay sharp.

The look and motion are locked; see the Design Lock note before changing styles or animation.
