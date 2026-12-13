# FlowStudio

A visual, browser-based workflow editor by Mehak Bera. Build a graph of triggers, logic and actions, then preview the path taken by a sample event. Written in **React, Vite and JavaScript** with React Flow, Lucide and plain CSS.

## Run locally

Install Node.js 22.12+ or 24 LTS. After extracting the ZIP, open the folder containing `package.json` in VS Code. In its terminal, run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. The default is usually `http://localhost:5173`. The app requires no API keys, database or environment variables. Use a local development server instead of opening index.html directly.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests with Node's built-in test runner |
| `npm run build` | Creates a static production build in `dist/` |
| `npm run preview` | Serves the most recent production build locally |

## A 60-second demo

1. Open **Templates** and pick **Lead Qualification**. Click **Run workflow**. The sample score of 85 matches the threshold of 70. The log shows Slack and Google Sheets, with email skipped.
2. Click the Webhook card. Change **Sample lead score** to 50 and save. Run again to see the email path.
3. Drag **Delay** from the library. Drag from the Google Sheets output dot to the Delay input dot. Move Delay and try Undo and Redo. Run again to see a simulated wait.
4. Click the workflow name to export JSON. Try another template, then import the saved file. You can also import `examples/lead-score-50.json` or paste JSON into the dialog.

## Editing tips

- Pick **Start from scratch** in Templates for a blank canvas. Start with Webhook or Schedule.
- Tap a library item to add it, or drag it to a specific position. On smaller screens, open the library from the canvas. Tap an output dot and then an input dot to connect them.
- Click a node to change its settings. Open its three-dot menu to duplicate or delete it. Select a line to remove it.
- Use the bottom toolbar to select, pan, zoom, fit the workflow or lay it out automatically. Drag empty canvas space to pan.
- Press `/` for node search, `F` to fit, `V` to select, `H` to pan and `?` for help. Undo and redo use Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.
- Every edit saves **one current workflow** in localStorage for this browser and origin. Export JSON before clearing site data, switching devices or starting a second project. Undo keeps up to 50 previous edits in memory until reload.

## How to read the code

Begin with `src/App.jsx`. Follow the `add` function from a library button to a new node, then follow `commit` into `useWorkflow`.

| File under src | Responsibility |
| --- | --- |
| `main.jsx` | Mounts React and provides the React Flow context |
| `App.jsx` | Coordinates edits, canvas selection, dialogs, keyboard shortcuts and runs |
| `data/catalog.js` | Defines the nine node kinds, form fields, defaults, colors and card text |
| `data/templates.js` | Builds three starter graphs and the blank workflow |
| `components/Header.jsx`, `Library.jsx` | Workflow menu, file actions, search and drag sources |
| `components/Canvas.jsx`, `CanvasTools.jsx` | Converts workflow data into a React Flow canvas and controls the viewport |
| `components/FlowNode.jsx`, `FlowEdge.jsx`, `Icons.jsx` | Draws cards, ports, branches and icons |
| `components/Dialogs.jsx`, `ExecutionLog.jsx` | Renders edit forms, templates, import and step-by-step feedback |
| `hooks/useWorkflow.js` | Manages undo, redo and saving in the current browser |
| `hooks/useSimulation.js` | Reveals one result at a time and supports stopping the run |
| `utils/workflow.js` | Checks connections and imports, sorts nodes and performs auto layout |
| `utils/simulate.js` | Calculates which steps execute and what each one reports |
| `utils/layout.js` | Converts between horizontal and vertical layouts and fits the graph to the screen |
| `styles.css` | Defines the dark theme, component styles and responsive breakpoints |

### Graph model

A workflow has a name, nodes and edges. Each node has an ID, a kind, a position and a configuration object. An edge connects a source ID to a target ID using an output named `out`, `true` or `false`. Coordinates are stored in one system even when the screen rotates.

The simulator uses a topological sort to visit dependencies first. It starts every trigger and only follows active outputs. A Condition reads the incoming score. A Transform changes it and keeps it between 0 and 100. A merge runs once, reading the first active incoming connection in creation order. Disconnected actions are skipped. Cycles and duplicate connections are rejected.

### Add your own node

For a simple action such as a simulated calendar reminder, add a catalog entry with a name, color, group, help text, fields and summary. Assign a Lucide icon in `components/Icons.jsx` and add a message to the switch in `utils/simulate.js`. The library, property form, import validation and canvas share the catalog. Add a test in `tests/workflow.test.js` to check the new behavior.

## Prototype scope

Runs use sample data. Email, Slack, Google Sheets, schedules, HTTP and webhook steps have no real external effects. The simulation fast-forwards delays. Avoid storing passwords or private records in localStorage or exported files. For predictable performance, the editor supports 100 nodes and 250 connections per workflow and file imports up to 1 MB. It has no account system or cloud synchronization.

## Credits

The canvas uses [React Flow](https://reactflow.dev/). Icons use [Lucide](https://lucide.dev/). Inter and Caveat are bundled locally with Fontsource. Slack and Google Sheets marks identify the simulated services. No affiliation is implied.

## Filter real data

Open **Lead Qualification** and click **Filter data** (the table icon on small screens). The eight sample rows are processed immediately. Add **City = Delhi** to **Score ≥ 70**. All rules matches two rows and Any rule matches five. Click **Send email** to preview a personalized message. The preview uses Name and Email columns when available.

Try **Upload file** with either orders file in the examples folder. Set **Amount ≥ 5000** and **Status = Paid** with AND. Two orders match, two fail and one needs review. Select a group and download its CSV. You can also paste a JSON object or a list of flat objects.

- The data panel works locally with CSV, first-sheet XLSX and JSON up to 5 MB, 10,000 records and 100 columns. Use unique headings. Reloading or loading a new template clears the session data and batch rules. Workflow exports exclude these records and rules.
- Each connected Condition has its own live rule group. Text comparisons ignore case. Use inequalities for numbers. Missing or invalid values go to Review when the other rules cannot decide the outcome. Transforms adjust the Score column if present.
- Select a step to inspect its incoming records. The editor's Run workflow button is still the separate single-event simulator. External actions remain previews.
- Read src/components/DataStudio.jsx for the interface and src/utils/records.js for parsing, rule evaluation, routing and CSV generation. Papa Parse handles CSV and read-excel-file reads XLSX. The automated examples are in tests/records.test.js.
