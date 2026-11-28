import { createServer } from "node:http";
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>TraceFold controlled workspace incident</title><style>body{font:17px/1.7 system-ui;max-width:750px;margin:70px auto;padding:20px;background:#f5f7fa;color:#172b40}button{padding:12px 18px;border:0;border-radius:6px;background:#183448;color:white;font:inherit}pre{white-space:pre-wrap;background:white;border:1px solid #dce4ed;padding:20px}small{color:#7d8c9f}</style><small>OWNED TEST ENVIRONMENT · SYNTHETIC DATA</small><h1>A workspace request with the wrong response.</h1><p>The selected workspace is B. This test server deliberately returns a document for workspace A. The declared contract requires the identifiers to match.</p><button id="load">Load workspace B documents</button><pre id="result">Open the browser network panel, then load documents.</pre><p>All names, titles, identifiers and credentials in this app are synthetic. Never use real credentials here.</p><script>document.querySelector('#load').onclick=async()=>{const response=await fetch('/api/v1/workspaces/workspace-private-B/documents',{headers:{Authorization:'Bearer TF_CAPTURE_SECRET_NEVER_SHARE'}});const data=await response.json();document.querySelector('#result').textContent=JSON.stringify(data,null,2);};</script></html>`;
createServer((request, response) => {
  if (request.url === "/api/v1/workspaces/workspace-private-B/documents") {
    response.writeHead(200, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    response.end(
      JSON.stringify({
        workspaceId: "workspace-private-A",
        documentId: "private-document-42",
        ownerEmail: "synthetic.customer@private.example",
        title: "Confidential acquisition strategy",
        count: 1,
      }),
    );
  } else {
    response.writeHead(200, { "content-type": "text/html" });
    response.end(page);
  }
}).listen(5180, "127.0.0.1", () =>
  console.log("Controlled fixture app: http://127.0.0.1:5180"),
);
