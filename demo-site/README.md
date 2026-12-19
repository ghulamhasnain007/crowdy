# LeadCRM Embedded Form Demo Site

A standalone static HTML/CSS/JS website (**NovaStack Cloud**) that demonstrates embedding a **LeadCRM Web-to-Lead** form on an external third-party site.

## Run Locally

1. Start the LeadCRM backend (and optionally the frontend):

   ```powershell
   # Terminal 1: Backend (http://localhost:8000)
   cd backend
   .venv\Scripts\uvicorn.exe app.main:create_app --factory --reload

   # Terminal 2: CRM Frontend (http://localhost:5173)
   cd frontend
   npm run dev
   ```

2. Serve `demo-site/` on its own port (e.g., `3000`):

   ```powershell
   python -m http.server 3000 --directory demo-site
   ```

3. Open **http://localhost:3000** in your browser.

## Demo Walkthrough

1. Use the top **Demo Host** bar to select your CRM target (`:8000` FastAPI, `:5173` Vite proxy, or `:8080` Docker).
2. Click **Fill Sample Lead** (or enter your own details) and submit **Request Consultation**.
3. LeadCRM creates the lead, triggers AI lead scoring in the background, and redirects back to `http://localhost:3000/thank-you.html?lead_number=LD-...`.
4. Click **View Lead in LeadCRM** to inspect the captured lead and AI score in `/admin/leads`.
5. You can also switch to the **Paste Custom Embed HTML** tab to paste and test snippets generated from `/admin/web-to-lead`.
