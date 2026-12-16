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
payload = json.dumps({"sha":SHA, "files":files}).encode()
url = os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"] + "&audience=" + parse.quote(SITE, safe="")
identity = request.Request(url,headers={"Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
with client.open(identity,timeout=20) as response:
    token = json.load(response)["value"]
upload = request.Request(SITE+"/api/deploy", data=payload,headers={"Content-Type":"application/json","X-Deploy-Identity":token})
for attempt in range(3):
    try:
        with client.open(upload,timeout=60) as response:
            assert json.load(response)["sha"]==SHA
        break
    except error.HTTPError as exc:
        print("Delivery HTTP status",exc.code)
        if exc.code<500 or attempt==2:
            raise SystemExit("Deployment rejected")
    except (TimeoutError,error.URLError):
        if attempt==2:
            raise
    time.sleep(5)
for attempt in range(5):
    with client.open(SITE+"/api/deployment?check="+SHA+str(attempt),timeout=20) as response:
        deployed = json.load(response).get("sha")
    if deployed==SHA:
        with client.open(SITE+"/?release="+SHA,timeout=20) as response:
            if hashlib.sha256(response.read()).digest()==hashlib.sha256((root/"index.html").read_bytes()).digest():
                print("Confirmed", SHA, len(files), "files at", SITE)
                break
    time.sleep(4)
else:
    raise SystemExit("Production verification failed")
