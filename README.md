# Dr. Elham Tahsin Yasin – academic website

A personal academic website with publications, projects, teaching, experience and certificates, in English, Turkish and Kurdish (Sorani). New achievements, certificates and papers are added from the **admin page**, without editing any code.

## Put the site online (one time, about 10 minutes)

1. Create a free account at <https://github.com> (if you don't have one). Pick your username carefully, because it becomes part of your web address (for example `elhamyasin`).
2. Click **+ → New repository**.
   - Repository name: **`<your-username>.github.io`** (for example `elhamyasin.github.io`).
   - Choose **Public** and click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Unzip `academic-website.zip` on your computer. Open the unzipped folder, select **everything inside it** (the `index.html`, `admin.html`, `assets`, `data`, `files` and `img` folders and the other files) and drag it into the browser window. Wait until all files are listed, then click **Commit changes**.
5. Go to **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, branch **main**, folder **/(root)**, and click **Save**.
6. After 1–2 minutes your site is live at **`https://<your-username>.github.io`**.

## Add new achievements, certificates and papers

1. Create an access token (one time per computer):
   GitHub → your photo → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
   - *Repository access*: **Only select repositories** → choose your `.github.io` repository.
   - *Permissions → Repository permissions → Contents*: **Read and write**.
   - Choose an expiry date, click **Generate token** and copy it.
2. Open **`https://<your-username>.github.io/admin.html`**, fill in your username, the repository name and the token, and click **Connect**.
3. Choose a section on the left (Latest achievements, Certificates & awards, Publications, Teaching, Projects …), click **Add new**, fill in the form, attach the file if there is one, and click **Save**. The public site updates in about a minute.

The token is stored only in your own browser. Don't share it. If it is ever exposed, delete it on GitHub and create a new one.

## Newer features

- **Course materials**: in admin, open *Course materials*, pick the course and upload slides, notes or assignments (or paste a Drive link). They appear under *Courses taught*; files go to `files/materials/<course>/`.
- **Student supervision** and **Datasets**: these sections show on the site once they have at least one item.
- **Charts**: *Publications per year* is counted automatically. *Citations per year* uses the values under *Citations per year (chart)*; its source is set under *Profile*.
- **CV**: the *Download CV* button opens `cv.html`, a printable CV built from the site content in the chosen language (use *Print / Save as PDF*). If you upload a CV PDF under *Profile*, the button links to that file instead.
- **QR code**: `img/qr.png` and `img/qr.svg` open https://elhamty.github.io/.
- **Google**: `sitemap.xml` is listed in `robots.txt`. Add the site to Google Search Console to speed up indexing.

## About the PDFs on this site

- **Journal articles**: only open-access papers (Creative Commons licence) have a PDF here. Subscription papers (Springer “exclusive licence”, Elsevier, Wiley, Taylor & Francis, IEEE) link to the publisher through their DOI only. The admin page asks you to confirm this before it allows a PDF upload.
- **Ph.D. thesis**: listed without a PDF, so that it does not conflict with papers still under review. Add the PDF (or a YÖK Tez link) later from the admin page if you want.
- **Certificates**: the PDFs and images are shown publicly. Check that a new certificate has no ID or passport number on it before you upload it.

## Folder structure

| Path | What it holds |
|---|---|
| `index.html` | the public page |
| `admin.html` | the page for adding and editing content |
| `data/content.json` | all text on the site (edited by the admin page) |
| `files/papers/` | open-access article PDFs |
| `files/certificates/` | certificate PDFs and images |
| `files/thesis/` | M.Sc. thesis |
| `img/` | profile photo and icon |
| `assets/` | design, scripts, fonts and icons |
