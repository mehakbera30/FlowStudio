# FlowStudio

**Preview how a rule change affects individual records and totals before you apply it.**

FlowStudio is a visual data workflow editor built with React and JavaScript. Connect input files to rules, calculations and exports on a canvas. Compare two versions of a rule against the same records, inspect why a row changed branches and save the result for later review.

[Run locally](#run-locally) · [Architecture](#architecture) · [Tests and builds](#tests-and-builds)

## Try the discount example

Open **Templates → Discount impact**, select **Discount rule** and change the threshold from 5,000 to 3,000. In **Impact Preview**, compare the two outcomes for the eight sample orders.

| Metric | Amount > 5,000 | Amount > 3,000 |
|---|---:|---:|
| Eligible orders | 4 | 7 |
| Eligible order value | ₹28,600 | ₹40,000 |
| Estimated discount at 10% | ₹2,860 | ₹4,000 |

Three additional orders qualify. The estimated discount increases by **₹1,140**. Use **Why?** to inspect an affected order. Apply the change as one undoable edit or discard the draft.

## What you can build

- **Visual workflows** with branching rules, connected nodes, undo, redo and automatic layout.
- **Data preparation pipelines** that clean rows, validate fields, join files and compare snapshots by key.
- **Analytical views** with grouped totals, pivot tables, histograms and linear regression.
- **Reusable workflows** with JSON import and export, Python export and CSV, JSON or XLSX result downloads.
- **Cloud workspaces** with verified accounts, password recovery, saved workflow versions, run history and impact summaries.

## Architecture

The browser runs the workflow against the input records. The Express API handles cloud accounts, saved versions and reports.

| Layer | Technology | Responsibility |
|---|---|---|
| Editor | React, JavaScript, React Flow, Vite | Canvas interactions, node settings and preview updates |
| Data processing | Papa Parse, read-excel-file, write-excel-file | CSV and Excel import and export |
| Local storage | IndexedDB, Web Crypto | Password-protected local workspaces |
| Cloud API | Node.js, Express, MongoDB | Workflow versions, runs and reports |
| Accounts | bcryptjs, JWT cookies, Nodemailer | Password hashing, sessions and email verification |

```mermaid
flowchart TD
    A[React and React Flow editor] --> B[Browser workflow engine]
    B --> C[Impact preview and file exports]
    A --> D[Local profile in IndexedDB]
    A -->|Cloud mode| E[Express API]
    E --> F[(MongoDB)]
    E --> G[Verification and reset email]
```

The sign-in page loads first. React loads the workflow editor on demand. In the V7 production build, this reduced the initial JavaScript entry from 563.84 kB to 237.09 kB. The separate editor chunk was 325.09 kB. These figures measure bundle size. Page load time was not measured.

## Run locally

Use Node.js 24 and npm. A local profile works without Docker or a database server.

```sh
git clone https://github.com/mehakbera30/FlowStudio.git
cd FlowStudio
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) and select **Register** to create a local profile. Use a password of at least 12 characters. If you see **Cloud API offline**, you can still run the discount example locally.

### Enable cloud accounts

Keep Vite running. In a second PowerShell terminal at the project root, install the API dependencies and initialize the environment file. Existing settings are preserved.

```powershell
npm ci --prefix backend
if (!(Test-Path backend/.env)) {
  $key = node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
  (Get-Content backend/env.example) -replace '^JWT_SECRET=$', "JWT_SECRET=$key" |
    Set-Content backend/.env -Encoding ascii
}
```

Edit `backend/.env` using [the example](backend/env.example) as a reference.

| Variable | Purpose |
|---|---|
| `MONGO_URI` | Local MongoDB or an Atlas connection string including the database name |
| `JWT_SECRET` | Random signing secret kept on the server |
| `WEB_ORIGIN` | Exact frontend origin, locally `http://localhost:5173` |
| `PORT` | Express port, locally `4000` |
| `NODE_ENV` | Use `development` locally |
| `SMTP_URL`, `MAIL_FROM` | Mail transport and sender for verification and password reset |

Start the API and reload the browser.

```sh
npm run api
```

Check [API health](http://localhost:4000/api/health) for `{"ok":true}`. Vite proxies `/api` to Express. In development, leaving `SMTP_URL` empty prints account links in the API terminal. Keep those links private. They expire after 30 minutes.

## Saving and privacy

- **Local profile** encrypts the workspace in IndexedDB on the current browser origin. Export a backup before clearing site data.
- **Cloud** creates a new version each time you choose **Save cloud copy**. Node settings and entered text are included. Uploaded rows and filenames require explicit opt-in for each save. The request limit is 1.5 MB.
- **Settings-only copies** require the original files to be attached again. Completed runs store node labels and counts. **Save summary** stores aggregate impact results.

To move a local workflow to a cloud account, export JSON locally, sign in to cloud mode, import the JSON and save a cloud copy.

## Tests and builds

In the 14 December 2026 V7 build, **55 of 55 root tests passed** with no skips. The standalone frontend built successfully. The root and backend dependency audits both reported zero known vulnerabilities at that time. The separate MongoDB integration test is outside that count.

Run from the repository root.

| Command | Purpose |
|---|---|
| `npm test` | Run the root suite covering workflow logic, impact previews, file handling, local encryption and the SQLite API |
| `npm test --prefix backend` | Run the separate Express and MongoDB integration test when `TEST_MONGO_URI` is set |
| `npm run build:web` | Build the standalone frontend into `dist/` |
| `npm audit` and `npm audit --prefix backend` | Check both dependency trees |

The MongoDB integration test creates and drops a randomly named database. Use a dedicated test server. Without `TEST_MONGO_URI`, that test is skipped.

### Quick manual check

1. Run **Discount impact** with the original threshold of 5,000. Confirm four orders qualify.
2. Select **Export**, choose **XLSX** and click **Download XLSX**. The workbook should have a single data row with a **Sum** of 28,600.
3. In cloud mode, change the rule to 3,000, apply it and choose **Save cloud copy**. Sign in from a private browser window, open the saved version and confirm the threshold is 3,000.

## Deployment notes

Build the standalone frontend with `npm run build:web`. Install dependencies at the repository root and in `backend/`, then start Express with `npm run api` from the root. The API imports shared source files.

Route `/api/*` through the frontend origin and preserve cookies and the Origin header. Set the production HTTPS origin, database credentials, signing secret and mail configuration in the hosting environment. Verify outbound mail support before enabling registration. Keep secrets out of frontend variables and source control.

The separate Worker deployment uses D1 and its own identity system. Its records are independent of the standalone MongoDB deployment.

## Author

[Mehak Bera](https://github.com/mehakbera30) · [LinkedIn](https://www.linkedin.com/in/mehak-bera-203b36304/)
