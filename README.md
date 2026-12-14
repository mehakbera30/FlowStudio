

# FlowStudio

### Visual Data Workflow Builder & Impact Analysis Platform

Build visual workflows, transform datasets, automate calculations and preview the impact of business rules before applying them.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-FlowStudio-84CC16?style=for-the-badge&logo=vercel&logoColor=white)](https://flow-studio-data.vercel.app/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

[Live Demo](https://flow-studio-data.vercel.app/) • [Features](#features) • [Screenshots](#screenshots) • [Architecture](#architecture) • [Installation](#installation) • [Testing](#testing)

</div>

---

## Overview

FlowStudio is a full-stack visual data workflow platform built with React, JavaScript, Node.js, Express and MongoDB.

It enables users to create interactive, node-based workflows through a drag-and-drop interface, process structured datasets, perform mathematical calculations and evaluate the impact of changing business rules.

Users can compare two versions of a rule against the same dataset, investigate individual record-level changes and make informed decisions before applying modifications.

The platform supports browser-based data processing, encrypted local workspaces, cloud workflow storage, analytical operations and reusable workflow templates.

![FlowStudio Dashboard](docs/screenshots/editor.png)

---

## Live Application

| Service | Platform | Link |
|---------|----------|------|
| Frontend | Vercel | [Launch FlowStudio](https://flow-studio-data.vercel.app/) |
| Backend | Render | [API Health](https://flowstudio-uuws.onrender.com/api/health) |
| Database | MongoDB Atlas | Cloud Database |
| API Proxy | Vercel Rewrites | [Check Connectivity](https://flow-studio-data.vercel.app/api/health) |

> The backend is hosted on Render's free tier. The initial request may take longer when the service wakes up after inactivity.

---

## Features

### Visual Workflow Builder

- Interactive drag-and-drop canvas
- Node-based workflow creation
- Dynamic node connections
- Conditional branching
- Automatic workflow layout
- Undo and redo functionality
- Canvas zoom and navigation
- Reusable workflow templates

### Data Processing

- CSV and Excel file imports
- Data cleaning and normalization
- Missing value validation
- Duplicate record handling
- Dataset comparison
- Multiple dataset joins
- Record-level inspection
- Data transformation and filtering

### Mathematical Operations

- Sum
- Count
- Average
- Minimum
- Maximum
- Custom formulas
- Conditional calculations
- Aggregated mathematical analysis

### Advanced Analytics

- Grouped calculations
- Pivot tables
- Histograms
- Linear regression
- Statistical summaries
- Dataset exploration
- Business rule evaluation

### Impact Preview

- Compare existing and proposed business rules
- Preview changes before applying them
- Identify affected records
- Calculate changes in aggregated values
- Explain individual record decisions
- Estimate financial impact
- Apply or discard proposed changes

### Workflow Management

- Local workflow persistence
- Cloud workflow storage
- Workflow version management
- Execution history
- Saved impact summaries
- JSON workflow import and export
- Python code export
- CSV, JSON and XLSX result downloads

### Authentication and Security

- Account registration and login
- JWT-based authentication
- Password hashing using bcryptjs
- Email verification support
- Password recovery support
- Encrypted local storage
- User-specific cloud workspaces

---

## Screenshots

### 01. Visual Workflow Editor

Create workflows by connecting input datasets, mathematical operations, conditional rules and output nodes through an interactive canvas.

![Visual Workflow Editor](docs/screenshots/editor.png)

---

### 02. Workflow Templates

Choose from predefined templates to explore common data processing, business analysis and automation scenarios.

![Workflow Templates](docs/screenshots/templates.png)

---

### 03. Impact Preview

Evaluate how a proposed rule modification affects eligible records, calculated totals and estimated costs before committing the change.

![Impact Preview](docs/screenshots/impact.png)

---

### 04. Record-Level Explainability

Investigate why an individual record follows a different execution branch after a business rule is modified.

![Record Level Explainability](docs/screenshots/trace.png)

---

### 05. Workflow Execution

Monitor workflow execution, inspect intermediate results and track the number of records processed by each node.

![Workflow Execution](docs/screenshots/run.png)

> Screenshots were captured using sample datasets in a local workspace. External integration actions are simulated.

---

## Use Case — Discount Impact Analysis

Consider an e-commerce business planning to lower its minimum order value for a 10% discount from ₹5,000 to ₹3,000.

FlowStudio allows the user to evaluate the financial impact of this decision before applying the updated rule.

### Workflow

```mermaid
flowchart TD
    A[Import Order Dataset] --> B[Evaluate Discount Rule]
    B --> C{Order Amount Above Threshold?}
    C -->|Yes| D[Eligible Orders]
    C -->|No| E[Non-Eligible Orders]
    D --> F[Calculate Total Eligible Value]
    F --> G[Estimate Discount Cost]
    E --> H[Inspect Excluded Records]
    G --> I[Compare Impact]
    H --> I
    I --> J[Apply or Discard Changes]
```

### Comparative Results

| Metric | Original Rule | Proposed Rule | Difference |
|--------|--------------:|--------------:|-----------:|
| Minimum Order Value | ₹5,000 | ₹3,000 | −₹2,000 |
| Total Orders | 8 | 8 | 0 |
| Eligible Orders | 4 | 7 | +3 |
| Non-Eligible Orders | 4 | 1 | −3 |
| Eligible Order Value | ₹28,600 | ₹40,000 | +₹11,400 |
| Estimated Discount | ₹2,860 | ₹4,000 | +₹1,140 |

### Insights

- Three additional orders become eligible.
- Eligible order value increases by approximately 39.86%.
- Estimated discount expenditure increases by ₹1,140.
- Users can inspect every affected record before applying the change.

### Try It Yourself

1. Open FlowStudio.
2. Navigate to **Templates**.
3. Select **Discount impact**.
4. Select the **Discount rule** node.
5. Change the threshold from `5000` to `3000`.
6. Review the **Impact Preview**.
7. Select **Why?** to inspect an affected record.
8. Apply or discard the proposed changes.

---

## Tech Stack

| Category | Technologies |
|----------|-------------|
| Frontend | React, JavaScript, HTML5, CSS3 |
| Build Tool | Vite |
| Workflow Visualization | React Flow |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Authentication | JWT, bcryptjs |
| Email Service | Nodemailer |
| CSV Processing | Papa Parse |
| Excel Processing | read-excel-file, write-excel-file |
| Local Database | IndexedDB |
| Encryption | Web Crypto API |
| Testing | Node.js Test Runner |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |

---

## Architecture

FlowStudio separates browser-based workflow execution from cloud account management and persistent storage.

The browser handles workflow calculations and dataset processing, while the backend manages authentication, saved workflows, execution history and impact reports.

```mermaid
flowchart TD
    A[User] --> B[React Frontend]

    B --> C[Visual Workflow Editor]
    B --> D[Authentication Interface]

    C --> E[Workflow Execution Engine]
    E --> F[Data Processing]
    E --> G[Mathematical Operations]
    E --> H[Impact Analysis]

    F --> I[Results and Export]
    G --> I
    H --> I

    C --> J[Encrypted IndexedDB Storage]

    B --> K[Vercel API Proxy]
    K --> L[Node.js and Express API]

    D --> K

    L --> M[(MongoDB Atlas)]
    L --> N[Email Service]
    L --> O[JWT Authentication]
```

### Architectural Responsibilities

| Layer | Responsibility |
|-------|----------------|
| Presentation Layer | User interface and workflow interactions |
| Workflow Engine | Node execution and dependency processing |
| Processing Layer | Data transformation and mathematical operations |
| Impact Analysis Layer | Rule comparison and record-level explanations |
| Local Storage Layer | Encrypted browser persistence |
| API Layer | Authentication and cloud workspace management |
| Database Layer | Persistent user and workflow storage |

---

## Project Structure

```text
FlowStudio/
│
├── backend/
│   ├── app.js
│   ├── server.js
│   ├── items.js
│   ├── api.test.js
│   ├── env.example
│   └── package.json
│
├── docs/
│   └── screenshots/
│       ├── editor.png
│       ├── templates.png
│       ├── impact.png
│       ├── trace.png
│       └── run.png
│
├── examples/
├── public/
├── scripts/
│
├── src/
│   ├── components/
│   │   ├── Access.jsx
│   │   ├── Header.jsx
│   │   ├── WorkflowEditor.jsx
│   │   ├── Inspector.jsx
│   │   └── Impact.jsx
│   │
│   ├── utils/
│   │   ├── analytics.js
│   │   ├── cloud.js
│   │   ├── download.js
│   │   ├── impact.js
│   │   ├── layout.js
│   │   ├── pipeline.js
│   │   ├── prep.js
│   │   ├── python.js
│   │   ├── records.js
│   │   ├── simulate.js
│   │   ├── vault.js
│   │   └── workflow.js
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
│
├── tests/
├── worker/
├── .gitignore
├── index.html
├── package.json
├── vercel.json
├── vite.config.js
└── README.md
```

---

## Installation

### Prerequisites

- Node.js 24
- npm
- Git
- MongoDB or MongoDB Atlas for cloud functionality

### 1. Clone the Repository

```bash
git clone https://github.com/mehakbera30/FlowStudio.git
```

### 2. Navigate to the Project

```bash
cd FlowStudio
```

### 3. Install Dependencies

```bash
npm ci
```

### 4. Start the Frontend

```bash
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

Local profiles can be created without running a database server or backend.

---

## Backend Configuration

### 1. Install Backend Dependencies

Run from the project root.

```bash
npm ci --prefix backend
```

### 2. Configure Environment Variables

Create a `.env` file inside the `backend` directory using `backend/env.example` as a reference.

```env
PORT=4000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
WEB_ORIGIN=http://localhost:5173
SMTP_URL=
MAIL_FROM=
```

### 3. Generate a JWT Secret

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copy the generated value into `JWT_SECRET`.

### 4. Start the Backend

```bash
npm run api
```

### 5. Verify Backend Connectivity

```text
http://localhost:4000/api/health
```

Expected response:

```json
{
  "ok": true
}
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Backend server port |
| `NODE_ENV` | Application environment |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used for signing authentication tokens |
| `WEB_ORIGIN` | Allowed frontend origin |
| `SMTP_URL` | SMTP server connection configuration |
| `MAIL_FROM` | Sender email address |

> Never commit environment files, database credentials or authentication secrets to GitHub.

In development, leaving `SMTP_URL` empty prints verification and password recovery links in the API terminal. These links expire after 30 minutes and should remain private.

---

## Performance Optimization

FlowStudio uses React lazy loading and dynamic imports to separate the authentication interface from the workflow editor.

The workflow editor is loaded on demand, reducing the amount of JavaScript required during the initial application load.

### Bundle Size Improvements

| Metric | Before Optimization | After Optimization |
|--------|--------------------:|-------------------:|
| Initial JavaScript Bundle | 563.84 kB | 237.09 kB |
| Separate Editor Bundle | — | 325.09 kB |
| Initial Bundle Reduction | — | 57.95% |

### Optimization Techniques

- React lazy loading
- Dynamic module imports
- Component-level code splitting
- On-demand workflow editor loading
- Browser-side data processing
- Separate modules for spreadsheet processing

These measurements represent uncompressed JavaScript bundle sizes from the V7 build. Actual page loading time was not measured.

---

## Testing

FlowStudio includes automated tests covering workflow execution, calculations, data processing, impact analysis and local storage encryption.

### Test Results

| Test Category | Result |
|---------------|--------|
| Root Automated Tests | 55 |
| Passed | 55 |
| Failed | 0 |
| Skipped | 0 |
| Test Pass Rate | 100% |
| Frontend Production Build | Successful |
| Root Dependency Audit | 0 known vulnerabilities |
| Backend Dependency Audit | 0 known vulnerabilities |

Results recorded on 14 December 2026. The separate MongoDB integration test is excluded from the root test count.

### Run Automated Tests

```bash
npm test
```

### Run Backend Integration Tests

```bash
npm test --prefix backend
```

The integration test requires `TEST_MONGO_URI` and creates a temporary database. Use a dedicated testing environment.

### Build for Production

```bash
npm run build:web
```

### Check Dependencies

```bash
npm audit
npm audit --prefix backend
```

---

## Data Storage and Privacy

### Local Workspace

- Stores workflow data using IndexedDB.
- Encrypts workspace content using the Web Crypto API.
- Uses password-derived encryption keys.
- Supports local execution without a database server.

### Cloud Workspace

- Stores workflow versions in MongoDB.
- Maintains execution history.
- Supports saved impact summaries.
- Creates a new version when a cloud copy is saved.
- Requires explicit permission to include uploaded rows and filenames in saved copies.

### Data Portability

Users can export workflows as JSON files and import them into another workspace.

Settings-only workflow copies require the original datasets to be attached again.

The cloud API limits request payloads to 1.5 MB.

---

## Deployment

### Frontend — Vercel

| Configuration | Value |
|---------------|-------|
| Framework | Vite |
| Root Directory | `./` |
| Build Command | `npm run build:web` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### Backend — Render

| Configuration | Value |
|---------------|-------|
| Runtime | Node.js |
| Node Version | 24 |
| Branch | `main` |
| Root Directory | Repository root |
| Build Command | `npm ci && npm ci --prefix backend` |
| Start Command | `npm run api` |
| Health Check | `/api/health` |

### Database — MongoDB Atlas

MongoDB Atlas provides persistent cloud storage for user accounts, saved workflows, execution history and impact reports.

### Frontend and Backend Integration

Vercel rewrites forward API requests to the Render backend.

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://flowstudio-uuws.onrender.com/api/:path*"
    }
  ]
}
```

Production deployments require a valid HTTPS frontend origin, database connection, signing secret and working email configuration.

---

## Current Limitations

- External integration nodes simulate actions during workflow execution.
- Large datasets are constrained by available browser memory.
- Local workspaces are specific to the current browser and origin.
- Production email delivery and password recovery require further verification.
- Free-tier backend hosting can introduce cold-start delays.

---

## Future Enhancements

- [ ] Real-time collaborative workflow editing
- [ ] AI-assisted workflow generation
- [ ] Natural language to workflow conversion
- [ ] Scheduled workflow execution
- [ ] Real third-party API integrations
- [ ] Advanced interactive data visualizations
- [ ] Team-based workspaces
- [ ] Role-based access control
- [ ] Workflow version comparison and rollback
- [ ] Background processing for large datasets
- [ ] Continuous integration and automated deployment testing
- [ ] Expanded end-to-end test coverage

---

## Author

### Mehak Bera

B.Tech Computer Science and Engineering  
ABES Engineering College

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mehakbera30)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mehak-bera-203b36304/)
[![Email](https://img.shields.io/badge/Email-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:beramehak0@gmail.com)

---

<div align="center">

**Built with React, JavaScript and a passion for solving real-world data problems.**

⭐ If you find FlowStudio useful, consider starring the repository.

[Back to Top](#flowstudio)

</div>