# Jonom Digital Royalty Report Analyzer
Static site. Reports are processed in the browser and never uploaded or saved. Internet is needed to load the libraries from their CDNs.

## Replace the logo
Overwrite `assets/images/jdlogo.png` with the official file (same name, lowercase). The included image is a placeholder.

## Upload to GitHub
1. Create a repository, for example `royalty-analyzer` (public on the free plan).
2. Unzip. Choose **Add file > Upload files**, drag in `index.html`, `README.md` and the `assets` folder, then **Commit changes**.

## Deploy with GitHub Pages
1. **Settings > Pages**.
2. Source: **Deploy from a branch**; branch `main`, folder `/ (root)`; **Save**.
3. After a few minutes open `https://USERNAME.github.io/royalty-analyzer/`.

## Test
Local: run `python -m http.server` in the project folder and open http://localhost:8000.
Save this as `test.csv` and upload it:

    Sl NO,ISRC,Song Name,Artist,Label,Album,Platform,Country,Month/Year,Streams,Revenue (INR),Wallet Status,Months Covered
    1,INAAA2600001,Song A,Artist 1,Label X,Album 1,Spotify,India,Jan-2026,1000,120.50,Paid,1
    2,INAAA2600002,Song B,Artist 2,Label X,Album 1,YouTube,Nepal,2026-02,500,40,Pending,1
    3,INAAA2600001,Song A,Artist 1,Label X,Album 1,JioSaavn,India,02/2026,250,19.50,Processing,1
    4,INAAA2600003,Song C,Artist 2,Label Y,Album 2,Spotify,India,bad,10,1,Paid,1

Expected: 3 valid rows, row 5 rejected, revenue INR 180.00, streams 1,750; paid 120.50, pending 40, processing 19.50.
Then check each filter, Reset, PDF, Excel, CSV, Print and Clear data, and a missing-column file.

## Notes
- Only the first sheet is read. Numeric dates like 05/02/2026 are read as day/month/year.
- A collaboration such as "A, B" counts as one artist.
- The table search box only searches the table; use the dropdown filters to change totals and exports.
- PDF uses a Latin font, so Hindi or Bengali text will not render there (Excel and CSV keep it).
- PDF holds summaries and charts; Print shows the current table page.
