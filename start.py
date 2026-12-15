"""Local launcher. Keep the printed, temporary admin key private."""
import os
import secrets
import uvicorn

if __name__ == "__main__":
    if not os.getenv("PORTFOLIO_ADMIN_KEY"):
        os.environ["PORTFOLIO_ADMIN_KEY"] = secrets.token_urlsafe(24)
        print("Temporary local admin key (keep private)", os.environ["PORTFOLIO_ADMIN_KEY"], flush=True)
    print("Editor http://127.0.0.1:8000/#edit", flush=True)
    uvicorn.run("main:app", host="127.0.0.1", port=8000)
