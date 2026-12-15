function s(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function u(e){const t=String(e),n=t.trimStart();if(n==="")return t;const r=n[0];return r==="="||r==="+"||r==="-"||r==="@"?`'${t}`:t}function o(e){return s(u(e))}function i(e){const t=e.trim();return t?t.toLowerCase().endsWith(".xls")?t:`${t}.xls`:"导出.xls"}function p(e){const t=e.columns.map(l=>`<th>${o(l.header)}</th>`).join(""),n=e.rows.map(l=>`<tr>${e.columns.map(m=>`<td>${o(m.value(l))}</td>`).join("")}</tr>`).join(""),r=`\uFEFF<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${s(e.sheetName)}</title>
</head>
<body>
  <table>
    <thead><tr>${t}</tr></thead>
    <tbody>${n}</tbody>
  </table>
</body>
</html>`,d=new Blob([r],{type:"application/vnd.ms-excel;charset=utf-8"}),c=URL.createObjectURL(d),a=document.createElement("a");a.href=c,a.download=i(e.fileName),document.body.appendChild(a),a.click(),a.remove(),URL.revokeObjectURL(c)}export{p as e};
