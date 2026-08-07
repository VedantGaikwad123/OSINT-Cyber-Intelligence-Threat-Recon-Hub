# OSINT Cyber Intelligence & Threat Recon Hub v2.5

An interactive, production-grade **OSINT Cyber Intelligence & Threat Reconnaissance** system combining a web-based HUD dashboard with a Python backend CLI toolkit. Designed for passive security audits, infrastructure mapping, SSL/header compliance checks, and threat analysis.

---

## 🌟 Key Features

### 1. Web Recon HUD (`index.html`, `styles.css`, `app.js`)
- **Executive Dashboard**: Risk score metrics, DNS resolution status, Cloudflare edge proxy identification, and active intel feeds.
- **Target Recon Scanner**: Live passive query engine leveraging Cloudflare DNS-over-HTTPS & WHOIS metadata profiles.
- **Interactive Threat Force Graph**: HTML5 Canvas physics graph mapping target domains, IP addresses, TLS certificates, affiliate redirect vectors (`/go/play`), and typosquatting mirrors.
- **Game & Math Simulator**: Interactive Chicken Road 2 simulation and 98% RTP Monte Carlo convergence calculator with real-time SVG path plotting.
- **Cyber Terminal CLI**: Full in-browser shell supporting commands (`help`, `scan`, `whois`, `headers`, `crtsh`, `rtp`, `dorks`, `report`).
- **SOP & Report Exporter**: Instant Markdown report viewer with quick clipboard copy and file downloading.
- **AI Recon Assistant**: Floating chat helper answering queries on WHOIS, SSL remediation, and OSINT methodology.

### 2. Python OSINT CLI (`osint_recon.py`)
- **WHOIS Inspection**: Retrieves registration and privacy metadata.
- **Passive DNS Resolver**: Maps A, NS, and TXT records, verifying SPF/DMARC status.
- **Certificate Transparency Query**: Parses `crt.sh` logs for Subject Alternative Names (SANs).
- **HTTP Header Audit**: Evaluates HSTS, CSP, X-Frame-Options, and X-Content-Type-Options.
- **Google Dorks Generator**: Formats tailored Google search queries for passive discovery.
- **Automated Exporter**: Generates structured Markdown and JSON reports.

---

## 📁 Repository Structure

```
osint-recon-hub/
├── index.html              # Main Web Recon HUD HTML
├── styles.css              # Cyberpunk dark/light mode CSS design system
├── app.js                  # HUD state, audio synth, physics graph, CLI logic
├── osint_recon.py          # Python Passive OSINT Recon CLI engine
├── requirements.txt        # Python dependency list
├── README.md               # Project documentation & methodology
└── docs/
    └── deep-research-report.md # Comprehensive OSINT investigation report
```

---

## ⚡ Quick Start

### Running the Web HUD locally
1. Open `index.html` directly in any standard browser, OR
2. Serve locally using Python's simple HTTP server:
   ```bash
   python -m http.server 8000
   ```
3. Open `http://localhost:8000` in your browser.

### Running the Python CLI Toolkit
```bash
# Run passive scan on default target
python osint_recon.py --domain chicken-road2.app

# Save Markdown report to file
python osint_recon.py --domain chicken-road2.app --output markdown --file report.md

# Output JSON format
python osint_recon.py --domain chicken-road2.app --output json
```

---

## 📜 Compliance & Methodology
All queries performed by this toolkit are strictly **passive** and non-intrusive, utilizing publicly available WHOIS data, DNS records, Certificate Transparency logs, and standard HTTP response headers. No automated exploit attempts or brute-force requests are issued.

---

## 📄 License
Released under the MIT License.
