(function () {
  const STORAGE_KEY = "leadcrm_demo_base_url";
  const DEFAULT_BASE_URL = "http://localhost:8000";

  const baseUrlInput = document.getElementById("crm-base-url");
  const leadForm = document.getElementById("lead-embed-form");
  const retUrlInput = document.getElementById("retURL-input");
  const endpointPreview = document.getElementById("endpoint-preview");
  const adminLeadsLink = document.getElementById("admin-leads-link");
  const fillSampleBtn = document.getElementById("fill-sample-btn");
  const presetBtns = document.querySelectorAll("[data-preset]");
  const modeTabs = document.querySelectorAll(".mode-tab");
  const builtinMode = document.getElementById("builtin-mode");
  const iframeMode = document.getElementById("iframe-mode");
  const customMode = document.getElementById("custom-mode");
  const embedSlugInput = document.getElementById("embed-slug-input");
  const loadIframeBtn = document.getElementById("load-iframe-btn");
  const iframeMount = document.getElementById("iframe-mount");
  const customHtmlInput = document.getElementById("custom-html-input");
  const renderCustomBtn = document.getElementById("render-custom-btn");
  const customEmbedRender = document.getElementById("custom-embed-render");

  function normalizeUrl(url) {
    return (url || DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
  }

  function applyBaseUrl(rawUrl) {
    const cleanBase = normalizeUrl(rawUrl);
    localStorage.setItem(STORAGE_KEY, cleanBase);
    if (baseUrlInput) baseUrlInput.value = cleanBase;

    const actionUrl = cleanBase + "/api/public/web-to-lead";
    if (leadForm) leadForm.action = actionUrl;
    if (endpointPreview) endpointPreview.textContent = actionUrl;

    if (adminLeadsLink) {
      const adminOrigin = cleanBase.includes(":8000") ? "http://localhost:5173" : cleanBase;
      adminLeadsLink.href = adminOrigin + "/admin/leads";
    }
  }

  // Set retURL dynamically only when served over http(s) so browsers never hit ERR_UNSAFE_REDIRECT
  if (retUrlInput) {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      retUrlInput.value = new URL("./thank-you.html", window.location.href).href;
    } else {
      retUrlInput.value = "";
    }
  }

  // Initialize saved CRM base URL
  const initialBase = localStorage.getItem(STORAGE_KEY) || DEFAULT_BASE_URL;
  applyBaseUrl(initialBase);

  if (baseUrlInput) {
    baseUrlInput.addEventListener("change", function (e) {
      applyBaseUrl(e.target.value);
    });
  }

  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyBaseUrl(btn.getAttribute("data-preset"));
    });
  });

  // One-click sample lead filler for fast live demos
  if (fillSampleBtn) {
    fillSampleBtn.addEventListener("click", function () {
      const samples = [
        {
          first_name: "Maya",
          last_name: "Patel",
          email: "maya.patel@vertexlabs.io",
          phone: "+1 (415) 890-3321",
          company: "Vertex Labs",
          title: "VP of Engineering",
          lead_title: "Multi-Region Kubernetes & CI/CD Rollout",
          estimated_value: "65000",
          description: "Migrating 18 microservices from EC2 to EKS in Q1. Looking for architecture review and hands-on rollout support for 25 engineers.",
        },
        {
          first_name: "Daniel",
          last_name: "Brooks",
          email: "dbrooks@northstarhealth.com",
          phone: "+1 (312) 555-0194",
          company: "Northstar Health",
          title: "Director of Cloud Operations",
          lead_title: "SOC 2 Cloud Hardening & Cost Optimization",
          estimated_value: "42000",
          description: "Need help reducing AWS spend and implementing automated compliance guardrails before our Q2 audit.",
        },
      ];
      const pick = samples[Math.floor(Math.random() * samples.length)];
      Object.keys(pick).forEach(function (key) {
        const el = document.getElementById(key);
        if (el) el.value = pick[key];
      });
    });
  }

  function mountIframeBySlug() {
    if (!iframeMount || !embedSlugInput) return;
    const slug = (embedSlugInput.value || "").trim();
    if (!slug) return;
    const base = normalizeUrl(baseUrlInput ? baseUrlInput.value : DEFAULT_BASE_URL);
    const frameOrigin = base.includes(":8000") ? "http://localhost:5173" : base;
    const src = frameOrigin + "/embed/forms/" + encodeURIComponent(slug);
    iframeMount.innerHTML =
      '<iframe src="' +
      src +
      '" style="width:100%;min-height:560px;border:0;border-radius:8px;" title="LeadCRM Embedded Form"></iframe>';
  }

  if (loadIframeBtn) {
    loadIframeBtn.addEventListener("click", mountIframeBySlug);
  }

  window.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "leadcrm-resize" || !iframeMount) return;
    const frame = iframeMount.querySelector("iframe");
    if (frame && event.data.height) {
      frame.style.height = event.data.height + "px";
    }
  });

  // Mode switcher: Raw HTML vs. iFrame by Slug vs. Paste Custom Embed HTML
  modeTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      const mode = tab.getAttribute("data-mode");
      modeTabs.forEach(function (t) {
        t.classList.toggle("active", t === tab);
      });
      if (builtinMode) builtinMode.style.display = mode === "builtin" ? "block" : "none";
      if (iframeMode) iframeMode.style.display = mode === "iframe" ? "block" : "none";
      if (customMode) customMode.style.display = mode === "custom" ? "block" : "none";
      if (mode === "iframe" && iframeMount && !iframeMount.innerHTML) {
        mountIframeBySlug();
      }
    });
  });

  if (renderCustomBtn && customHtmlInput && customEmbedRender) {
    renderCustomBtn.addEventListener("click", function () {
      const html = customHtmlInput.value.trim();
      if (!html) {
        customEmbedRender.style.display = "none";
        customEmbedRender.innerHTML = "";
        return;
      }
      customEmbedRender.innerHTML = html;
      customEmbedRender.style.display = "block";
    });
  }
})();
