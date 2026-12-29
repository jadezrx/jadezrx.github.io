# Jade Zhang's portfolio

Five data and AI projects, told as a night-time animated film: every piece of the landscape is a project.

**[jadezrx.github.io](https://jadezrx.github.io)**

![The night landscape: a lake, a field, lanterns, stars and a house](public/preview.png)

## Built with

- [Astro](https://astro.build), as a static site
- SVG and CSS for the drawings, [GSAP](https://gsap.com) for the motion linked to scrolling
- [Playwright](https://playwright.dev) to test the built site in a real browser, on computer and phone screens

The site works with a keyboard, without scripts, and with reduced motion.

## Run it

Needs Node 22.23.4 or later.

```sh
npm install
npm run dev
```

To run the tests:

```sh
npx playwright install chromium
npm test
```

Every push to `main` is checked, tested and published to GitHub Pages.
