# findmecbr-abs

ABS figures for every ACT suburb, for the Find Me CBR site.

- `data/act-suburbs.json`: one entry per suburb, keyed by ABS Suburbs and Localities (SAL) code (ACT codes start with 8). Each has `name`, `G01` (Census 2021 selected person characteristics), `G02` (Census 2021 medians and averages) and `SEIFA` (2021 socio-economic indexes, keyed `<index> <measure>`).
- `fetch.mjs`: pulls the data from the [ABS Data API](https://www.abs.gov.au/about/data-services/application-programming-interfaces-apis/data-api-user-guide) (free, no key). It checks the result before writing, so a bad pull fails instead of replacing good data. Run with `node fetch.mjs` (Node 22+).
- A GitHub Action runs it on the 1st of each month and commits only if the figures changed. Run it by hand from the Actions tab.

Census figures change only when a new census is released (2026 Census results are due from mid-2027, as new `C26_` tables; add them to `TABLES` in `fetch.mjs` then).

## Licence

The data is © Commonwealth of Australia (Australian Bureau of Statistics), used under [CC BY 4.0](https://www.abs.gov.au/website-privacy-copyright-and-disclaimer). Anywhere it is shown, credit it as "Source: Australian Bureau of Statistics" (or "Based on ABS data" if changed). The ABS doesn't endorse Find Me CBR.
