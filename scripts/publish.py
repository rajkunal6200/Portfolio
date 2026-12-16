"""Publish the checked web directory using the current Actions job's short-lived OIDC identity."""
import base64
import hashlib
import json
import os
from pathlib import Path
import time
from urllib import parse, request, error

SITE = "https://kunal-raj-signal-lab.dotingcornbread3.chatgpt.site"
SHA = os.environ["GITHUB_SHA"]


class NoRedirect(request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


client = request.build_opener(NoRedirect)
root = Path("web")
files = {}
allowed = {"html","css","js","json","png","webp","jpg","jpeg","pdf","svg","woff2","ico","gif"}
for path in sorted(root.rglob("*")):
    if path.is_symlink():
        raise SystemExit("Symlink in web directory")
    if not path.is_file() or path.suffix[1:] not in allowed:
        continue
    name = path.relative_to(root).as_posix()
    if any(part.startswith(".") for part in path.relative_to(root).parts):
        continue
    files[name] = base64.b64encode(path.read_bytes()).decode("ascii")
assert "index.html" in files and "portfolio.json" in files
assert len(files)<=40 and sum(map(len,files.values()))<=11500000, "Release exceeds publishing limits"

url = os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"] + "&audience=" + parse.quote(SITE, safe="")
identity = request.Request(url,headers={"Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
with client.open(identity,timeout=20) as response:
    token = json.load(response)["value"]
payload = json.dumps({"sha":SHA, "files":files,"identity":token}).encode()
upload = request.Request(SITE+"/api/deploy", data=payload,headers={"Content-Type":"application/json"})
for attempt in range(3):
    try:
        with client.open(upload,timeout=60) as response:
            receipt = json.load(response)
            if receipt.get("sha") != SHA or receipt.get("files") != len(files):
                raise SystemExit("Release receipt mismatch")
            print("Server confirmed activation of", SHA, len(files), "files at", SITE)
        break
    except error.HTTPError as exc:
        print("Delivery HTTP status",exc.code)
        if exc.code<500 or attempt==2:
            raise SystemExit("Deployment rejected")
    except (TimeoutError,error.URLError):
        if attempt==2:
            raise
    time.sleep(5)
client.addheaders = [("User-Agent", "Portfolio-Deployment-Check/1.0 (+https://github.com/rajkunal6200/Portfolio)"), ("Cache-Control","no-cache")]
for attempt in range(5):
    try:
        with client.open(SITE+"/",timeout=20) as response:
            deployed = response.headers.get("X-Portfolio-Commit")
            if deployed == SHA and hashlib.sha256(response.read()).digest()==hashlib.sha256((root/"index.html").read_bytes()).digest():
                print("Confirmed homepage checksum for", SHA)
                break
    except error.HTTPError as exc:
        if exc.code == 403:
            print("::warning::Public GET blocked for GitHub runner. Verified activation using server commit and file count only.")
            break
        if exc.code < 500:
            raise
    time.sleep(4)
else:
    raise SystemExit("Production verification failed")
