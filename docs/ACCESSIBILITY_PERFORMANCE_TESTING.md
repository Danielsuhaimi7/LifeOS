# Accessibility and performance checks

## Automated checks

From the LifeOS repository root, run

```powershell
node --test frontend/tests/*.test.mjs
npm run build
npm --prefix frontend run check:performance
```

The tests cover theme text contrast on primary surfaces, accessible names in
quick add and note forms, focus and reduced-motion styles, and existing
application regression tests. The performance check reads the production
build manifest and enforces a 225 KiB gzip budget for initial JavaScript.
It excludes deferred pages, CSS and network latency. Rebuild before checking.

## Manual review

Start the local app with `.\Start-LifeOS-Local.cmd` and open
http://127.0.0.1:5180. In Chrome or Edge, open developer tools and toggle the
device toolbar with Ctrl+Shift+M. Try widths of 320, 390 and 768 pixels.

- Check navigation, forms, finance summaries and dialogs for clipping or
  horizontal scrolling
- Use Tab and Shift+Tab to check visible focus and the skip link
- Open quick add, use Escape to close it and check focus returns to the trigger
- Switch light and dark themes and check text readability
- Enable reduced motion in the operating system and check transitions
- On an iPhone, check Safari, touch targets, safe areas and VoiceOver on the
  hosted app when a deployment is explicitly authorized

Desktop device emulation does not replace testing on a physical iPhone.
