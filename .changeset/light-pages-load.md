---
'poweruptime': patch
---

Improvements

- Pages load faster, above all public status pages, because the browser downloads about a third less code for them.
- The web server starts without internet access. The font for preview images is included instead of being downloaded at every start.
- Preview images of status pages and monitors always show the current status. They were cached for a year, so a copy that a browser or chat app has already stored can stay outdated.
- Preview images of status pages without a logo no longer show the word "null".
