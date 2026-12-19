"""
LeadCRM FastAPI Cloud Deployment Script
---------------------------------------
Builds the React frontend, packages the static bundle with FastAPI,
and executes `fastapi deploy` for one-command deployment to fastapi.cloud.
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = ROOT_DIR / "frontend"
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIST = FRONTEND_DIR / "dist"
BACKEND_DIST = BACKEND_DIR / "dist"

def main():
    print("=" * 60)
    print("  🚀 LeadCRM Deployment to FastAPI Cloud")
    print("=" * 60)

    # 1. Build Frontend
    print("\n[1/3] 📦 Building React Frontend (npm run build)...")
    npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
    build_res = subprocess.run([npm_cmd, "run", "build"], cwd=FRONTEND_DIR)
    if build_res.returncode != 0:
        print("❌ Frontend build failed. Please fix TypeScript or build errors before deploying.")
        sys.exit(1)
    print("✓ Frontend built successfully.")

    # 2. Sync dist to backend/dist
    print("\n[2/3] 📂 Staging static bundle to backend/dist...")
    if BACKEND_DIST.exists():
        shutil.rmtree(BACKEND_DIST)
    shutil.copytree(FRONTEND_DIST, BACKEND_DIST)
    print(f"✓ Copied {len(list(BACKEND_DIST.rglob('*')))} files to {BACKEND_DIST}")

    # 3. Check fastapi CLI
    print("\n[3/3] ☁️ Deploying to FastAPI Cloud (fastapi deploy)...")
    fastapi_cmd = BACKEND_DIR / "venv" / "Scripts" / "fastapi.exe"
    if not fastapi_cmd.exists():
        fastapi_cmd = Path(shutil.which("fastapi") or "fastapi")

    # Set UTF-8 encoding for Windows terminal rich output
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"

    print(f"Executing: {fastapi_cmd} deploy in {BACKEND_DIR}\n")
    try:
        subprocess.run([str(fastapi_cmd), "deploy"], cwd=BACKEND_DIR, env=env, check=True)
    except FileNotFoundError:
        print("❌ 'fastapi' command not found. Install with: pip install 'fastapi[standard]'")
        sys.exit(1)
    except subprocess.CalledProcessError as e:
        print(f"❌ Deployment command exited with status {e.returncode}")
        sys.exit(e.returncode)

if __name__ == "__main__":
    main()
