# FlowStudio

A visual workflow editor built with React, JavaScript, Vite and React Flow. Drag a node to the canvas or click it in the library. Connect output handles to the next step, then click a card to edit its settings. Undo and redo are available in the toolbar.

## Run locally

Use Node.js 22.12+ or Node 24. Open a terminal in the folder containing package.json.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm test` for the test suite and `npm run build` for a production build.

## Mathematics shortcuts

Drag Sum, Count, Average, Maximum, Minimum or Calculate All from Mathematics. Connect the output of Data input or a Condition to the new card. Click the card to select a column. Search supports avg, min, max and total. The original Calculate node remains under Logic.

## Two-minute demo

1. Open Templates → Order Analytics. Export your existing workflow JSON first if you need to keep it.
2. Click Paid orders. The Status = Paid rule matches five of eight sample orders. Click True or False, then Explain on a row to see the actual values and rule outcomes. Review holds unresolved rows such as missing numeric values.
3. Open Revenue and choose All five in Function. For Amount the results are Sum 28,200, Count 5, Average 5,640, Maximum 9,100 and Minimum 2,600. Save changes.
4. Change Paid to Pending and save. The true branch now carries three orders with a total of 14,400. Rename the cards if you want their labels to match the new rule.
5. Open the export after Revenue, choose the columns, file name and format, then download. Connect an Export directly to a filter branch to download individual orders instead of one summary row.
6. Run workflow to replay the steps. Data processing happens locally as you edit. External services, timers, messages and webhooks are simulated.

## Bring your own records

Click Data input and upload a CSV, XLSX (first sheet) or JSON array of flat objects, or paste JSON. Use unique, nonempty headers. Limits are 5 MB, 10,000 records and 100 columns. Try examples/orders.csv or examples/orders.xlsx with the original Paid filter. Four rows match and three have numeric amounts, totaling 15,600.

Choose fields in each Condition and combine rules with AND or OR. Click a node's row count to inspect incoming records. Connection counts show outgoing rows. Calculate sends one summary record to the next step. Count includes every incoming record. Sum, Average, Maximum and Minimum use finite numeric cells and ignore blanks and text. With no incoming records, sum and count are zero and the remaining metrics are empty. A nonempty column with no numbers shows an error for numeric calculations. Results use JavaScript numbers rounded to 15 significant digits.

Save stores the current workflow in this browser. Export workflow JSON for reusable copies and import it to restore the graph, filters, calculations and export settings. Uploaded data stays in memory. Reattach the file after reloading or switching workflows. Workflow JSON includes any text you type into settings, so review it before sharing.

## Source guide

- src/App.jsx coordinates the editor, settings drafts and live previews.
- src/data/catalog.js and templates.js define node types and starter workflows.
- src/components/Canvas.jsx, FlowNode.jsx and FlowEdge.jsx render the visual editor.
- src/components/Inspector.jsx and DataStudio.jsx contain controls, previews and explanations.
- src/utils/records.js parses input and evaluates rules.
- src/utils/pipeline.js processes nodes in dependency order, routes records and computes statistics.
- src/utils/workflow.js validates workflow files and connections.
- src/utils/download.js writes CSV, JSON and Excel downloads.
- tests/pipeline.test.js demonstrates the data flow with small examples.

## Advanced Analytics

Open Templates → Sales Analytics → Revenue insights, or connect Advanced Analytics directly to a Data input or Condition branch. A Calculate node collapses rows to one summary, so place analytics before it for record-level exploration.

- Explore compares grouped metrics. Try Line with Date, Month and Label sorting for a monthly trend. Click a group to see its records. Export a chart as SVG or its table as CSV.
- Pivot compares two fields, with totals computed from original rows. Click a cell to inspect records. Limit of 500 groups by 40 columns.
- Relationships fits a simple linear model with an intercept on finite pairs. The Pearson matrix uses up to eight columns. The scatter plot displays the first 1,000 valid points. Regression uses all valid pairs. This is descriptive analysis.
- Data quality shows missing cells, distinct values, sample standard deviation, interpolated quartiles and 1.5 IQR outliers. Inspect flagged rows before drawing conclusions.
- Save changes preserves the chart type, grouping, sort, aggregation and field choices. Tabs, drill-downs and histogram bin counts are temporary. The downstream workflow receives the original records.

Sales data is synthetic. Numeric aggregates skip nonnumeric values. Use ISO dates for time grouping. Pie and donut show up to 12 categories, bar up to 30, and line or area up to 120. Export table includes all plotted and overflow groups.
