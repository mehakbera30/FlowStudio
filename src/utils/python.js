import {getLayers} from './workflow.js'

// Serialize configuration as data only. Never interpolate user expressions into code.
export function pythonScript(flow){
  const nodes=getLayers(flow).flat()
  if(!nodes.some(n=>n.kind==='input')) throw Error('Python export needs a Data input.')
  const plan=nodes.map(n=>{
    const parents=flow.edges.filter(e=>e.target===n.id)
    if(!['input','condition','calculate','preview','analytics','export','formula','clean','check','join'].includes(n.kind))
      throw Error('Python export does not support '+n.kind+' yet.')
    if(n.kind==='condition'&&!n.config.group)throw Error('Save your condition before exporting.')
    if(parents.length!==(n.kind==='join'?2:n.kind==='input'?0:1))throw Error('Check the connections for '+n.config.label)
    return {id:n.id,kind:n.kind,c:n.config,parents:parents.map(e=>[e.source,e.sourceHandle])}
  })
  return `# FlowStudio • Python 3.10+ and pandas 2.x
# python workflow.py first.csv [second.csv ...]
# Inputs in order: ${JSON.stringify(plan.filter(n=>n.kind==='input').map(n=>n.c.label))}
# Output tables are CSV. Charts and previews pass rows through.
import json, sys, re
from pathlib import Path
import pandas as pd

plan = json.loads(${JSON.stringify(JSON.stringify(plan))})
files = iter(sys.argv[1:])
outputs = {}
folder = Path("flowstudio-results")
folder.mkdir(exist_ok=False)

def numeric(s):
    t = s.astype("string").str.strip().str.replace(r"^[₹$€£]\\s*", "", regex=True)
    return pd.to_numeric(t.where(t.str.fullmatch(r"[+-]?(?:\\d+|\\d{1,3}(?:,\\d{3})+)(?:\\.\\d+)?")).str.replace(",", "", regex=False), errors="coerce")

def test(df, rule):
    x = df[rule["field"]].astype("string").fillna("").str.strip().str.lower()
    op, v = rule["op"], rule["value"].strip().lower()
    if op == "is empty": return x == ""
    if op == "is filled": return x != ""
    if op in ("≥", ">", "≤", "<"):
        a, b = numeric(x), numeric(pd.Series([v])).iloc[0]
        return {"≥":a>=b, ">":a>b, "≤":a<=b, "<":a<b}[op].astype("boolean").mask(a.isna())
    answer = {"=":x==v, "≠":x!=v, "contains":x.str.contains(v,regex=False), "starts with":x.str.startswith(v)}[op]
    return answer.astype("boolean").mask(x=="")

def column(df, name):
    return df.columns[0] if name=="Auto" else name

for step in plan:
    i, kind, c = step["id"], step["kind"], step["c"]
    tables = [outputs[tuple(edge)].copy() for edge in step["parents"]]
    if kind == "input":
        df = pd.read_csv(next(files),dtype=str,keep_default_na=False)
        df.columns = df.columns.str.strip()
    else:
        df = tables[0]
    if kind == "condition":
        rules = iter(c["group"]["rules"])
        mask = test(df, next(rules))
        for rule in rules:
            match = test(df,rule)
            mask = mask & match if c["group"]["mode"]=="AND" else mask | match
        outputs[i,"true"],outputs[i,"false"] = df[mask],df[~mask]
        df[mask.isna()].to_csv(folder/(i+"-review.csv"),index=False)
        continue
    if kind == "clean":
        for f in df.columns if c["target"]=="All" else [c["target"]]:
            s = df[f].astype("string").fillna("")
            if c["trim"]=="Yes": s=s.str.strip()
            if c["date"]!="Off":
                fmt="%d/%m/%Y" if c["date"]=="DD/MM/YYYY" else "%m/%d/%Y"
                s=pd.to_datetime(s.str.replace(r"[.-]","/",regex=True),format=fmt,errors="coerce").dt.strftime("%Y-%m-%d").fillna(s)
            df[f]=s if c["fill"]=="Keep blank" else s.mask(s.str.strip()=="",c["fill"])
        if c["dedupe"]=="Entire row": df=df.drop_duplicates()
        if c["dedupe"]=="Key":
            key=df[column(df,c["key"])].astype("string").str.strip()
            df=df[(key=="")|~key.duplicated()]
    if kind=="check":
        s=df[column(df,c["key"])].astype("string").fillna("").str.strip()
        bad=s==""
        if c["rule"]=="Unique": bad |= s.duplicated(False)
        if c["rule"]=="Numeric": bad |= numeric(s).isna()
        df[bad].to_csv(folder/(i+"-issues.csv"),index=False)
    if kind=="join":
        a,b=tables if c["order"]=="Original" else tables[::-1]
        x=a[column(a,c["key"])].astype("string").str.strip()
        y=b[column(b,c["right"])].astype("string").str.strip()
        if x[x!=""].duplicated().any() or y[y!=""].duplicated().any(): raise ValueError("Duplicate key")
        names=list(a.columns)
        for f in b.columns:
            while f in names: f="Right."+f
            names.append(f)
        b.columns=names[len(a.columns):]
        b.index=y
        keep=(x!="") & x.isin(y)
        df=pd.concat([a.reset_index(drop=True),b[y.to_numpy()!=""].reindex(x).reset_index(drop=True)],axis=1).fillna("")
        if c["mode"]=="Inner": df=df[keep.to_numpy()]
    if kind in ("calculate","formula"):
        f=c["column"]
        if f=="Auto": f=next((v for v in df if numeric(df[v]).notna().any()),df.columns[0])
        v=numeric(df[f]) if f in df else pd.Series(dtype=float)
        op=c["operation"]
        if kind=="formula":
            b=c["factor"]
            df[c["result"]]={"Percent":v*b/100,"Add":v+b,"Subtract":v-b,"Multiply":v*b}[op]
        else:
            stats={"Count":len(df),"Sum":v.sum(),"Average":v.mean(),"Maximum":v.max(),"Minimum":v.min()}
            df=pd.DataFrame([stats if op=="All five" else {op:stats[op]}])
    if kind=="export" and c.get("columns"): df=df[c["columns"]]
    outputs[i,"out"]=df
for (name,port),table in outputs.items():
    table.to_csv(folder/(name+"-"+port+".csv"),index=False)
print("Tables written to", folder)
`
}

export function exportPython(flow){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([pythonScript(flow)],{type:'text/plain;charset=utf-8'}))
  a.download='workflow.py'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
