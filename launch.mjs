import { spawn } from "node:child_process"
import "./server.js"
const url = "http://127.0.0.1:8787"
for (let i=0; i<30; i++) {
  await new Promise(resolve=>setTimeout(resolve,200))
  try {
    const status = await fetch(url+"/status")
    if (!status.ok) continue
    spawn("explorer.exe",[url],{stdio:"ignore"}).on("error",()=>console.log("Open "+url+" in your browser.")).unref()
    break
  } catch {}
}
