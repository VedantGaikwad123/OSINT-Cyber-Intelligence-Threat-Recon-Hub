# Investigation Setup and Scope  
Begin by preparing a controlled environment and clear plan before collecting any data. Use an isolated browser profile or virtual machine to avoid leaking your identity to the target. Maintain structured notes (spreadsheet or markdown) tracking each *Finding*, *Tool Used*, *Source URL*, and *Security Impact*. Remember: all queries must be **passive** and use only publicly available information. Do not attempt any logins, scans, or exploits. Every step should be documented so that you can trace which OSINT tool or site produced each piece of data.

## 1. Domain & WHOIS Information  
Start with a **WHOIS lookup** to gather domain registration details (registrar, creation/expiration dates, registrant contact). Tools include DomainTools, who.is, or the `whois` CLI. A WHOIS record typically shows the domain owner’s name, email, phone, and registrar. If **WHOIS privacy is disabled**, these personal details are exposed to anyone. Capture a full WHOIS output (take a screenshot or copy) and note the URL (e.g. `https://who.is/whois/target.tld` or the CLI output). Also check **historical WHOIS** (DomainTools Research, whoisxmlapi) to see if ownership or contacts changed over time. Any real names or addresses found here represent exposed information worth flagging.  

> **Source:** WHOIS databases (public) reveal domain owner and contact info. Without privacy protection, personal details are visible.

## 2. DNS Records & Hosting Details  
Collect DNS and hosting data using passive tools:  
- **A/AAAA/MX/NS/TXT records:** Use services like DNSDumpster or MXToolbox, or `dig/nslookup`. Record all A (IPv4) and AAAA (IPv6) addresses, NS servers, and TXT entries. In TXT records look for **SPF**, **DKIM**, and **DMARC** (e.g. a `_dmarc` TXT). A missing DMARC record is a serious email security issue – attackers could spoof email from this domain. (DMARC’s purpose is to authenticate senders; without it your domain is at high risk of phishing abuse.)  
- **Reverse IP lookup:** For each IP address found, use tools like ViewDNS.info or SecurityTrails to list *all* other domains on that IP. (Attackers may use one server to host multiple related sites. Reverse lookups often expose these linked domains.)  
- **Hosting provider & geolocation:** Look up the IP on IPinfo.io, bgp.he.net or similar. Note the Autonomous System (ASN) and country. Does the IP belong to a known CDN like Cloudflare? If so, the origin server’s IP may be concealed – however, Cloudflare recommends rotating IPs and checking historical DNS to avoid leaks. Make a note if the site uses a CDN, as that affects how you interpret the data.

> **Source:** Reverse-IP tools reveal other websites on the same server. Without DMARC, a domain is vulnerable to spoofing attacks.

## 3. Subdomain Enumeration  
Perform **passive subdomain discovery** – do *not* scan or bruteforce. Useful methods include:  
- **Certificate Transparency logs (crt.sh):** Visit `https://crt.sh/?q=%25.target.tld`. This will list every SSL/TLS certificate issued for the domain and any Subject Alternative Names (SANs) they include. SAN entries often reveal hidden subdomains (e.g. `dev.target.tld`, `mail.target.tld`).  
- **OSINT subdomain tools:** Online scanners like Subdomain Finder or *SecurityTrails DNS History* aggregate DNS data. Google hacking can also find subdomains, e.g. `site:*.target.tld -site:www.target.tld` or using wildcard DNS searches.  
For each discovered subdomain, check if it resolves and what content it hosts. For example, a staging or admin subdomain might reveal additional services. Note any unexpected live hosts; a public staging site could use weak credentials or test data (security concern).  

> **Source:** Certificate Transparency tools (crt.sh) can expose subdomains tied to the target. Google Dorks like `site:*.domain.com -www` find indexed subdomains.

## 4. SSL/TLS Certificate Analysis  
Inspect the site’s SSL certificate (click the browser padlock or query `openssl s_client`):  
- Note the **issuer**, **issue/expiry dates**, and **signature algorithm**. (SHA-1 signatures are considered weak.)  
- List the full set of domains in the certificate’s **Subject Alternative Name** (SAN) field. These may include all main and wildcard subdomains (e.g. `www.target.tld`, `api.target.tld`). This can uncover related domains or staging environments.  
- If using crt.sh, check if any certificates are expiring soon or recently expired. An expired certificate is a configuration issue.  
Any unusual SAN entries (like old domains or test servers) should be flagged as potential hidden assets.

## 5. Web Content and Security Headers  
Next, examine publicly accessible web content and headers:  
- **robots.txt:** Visit `https://target.tld/robots.txt`. This file lists directories or pages that site owners *do not want crawled*. Log every “Disallow” path. Remember that robots.txt is *public* – malicious actors often use it as a roadmap to sensitive areas. As one security analysis notes, “the robots.txt file’s disallow list can serve as a map” for attackers. For example, if `/admin` or `/backup` is disallowed, this hints at admin pages or backup folders that attackers will check. (This is not a vulnerability by itself, but it exposes targets.)  
- **sitemap.xml:** Try `https://target.tld/sitemap.xml` or `/sitemap_index.xml`. A sitemap lists all pages on the site. If it’s auto-generated, an attacker could enumerate all listed URLs. Indeed, security tools warn that “an attacker may be able to use sitemaps to enumerate all files and directories in the web server root”. Save any interesting URLs found here (old pages, hidden folders, etc.).  
- **Security headers:** Use an online scanner (securityheaders.com or curl) to retrieve HTTP response headers. Check for these key headers:  
  - **Content-Security-Policy (CSP):** Controls what resources can load. A strong CSP prevents XSS. Without it (or if it’s too permissive like `default-src *`), XSS is easier. CSP is “your strongest line of defense against XSS”.  
  - **Strict-Transport-Security (HSTS):** Instructs browsers to use HTTPS. An HSTS header (e.g. `max-age=31536000; includeSubDomains`) prevents protocol downgrades. If **missing**, the site is vulnerable to man-in-the-middle SSL-stripping attacks. (Set HSTS to at least 1 year.)  
  - **X-Frame-Options:** Prevents clickjacking. Missing it means the site *can* be framed by attackers in hidden overlays – a classic clickjacking risk.  
  - **X-Content-Type-Options:** Should be `nosniff` to stop MIME-type confusion. If absent, some browsers may sniff content in dangerous ways.  
  - **Referrer-Policy / Permissions-Policy:** Less critical but note if not present.  
Record any missing or weak headers as findings (e.g. “No CSP, no X-Frame-Options”).  

> **Sources:** Robots.txt disallow rules effectively point attackers to hidden paths. Sitemaps can leak directory structure. Missing HSTS allows downgrade MITM attacks. A strong CSP is key to block XSS.

## 6. Technology Fingerprinting  
Identify the site’s technology stack from public clues:  
- **BuiltWith/Wappalyzer:** These services report CMS (WordPress, Drupal, etc.), e-commerce platforms, JavaScript libraries (jQuery, React), analytics (Google Analytics ID), CDNs, and more. Note versions if visible (e.g. `wp-admin` implies WordPress, `generator` meta tags or RSS links often give CMS/version).  
- **Page source inspection:** View the HTML source or use the browser’s developer tools. Look for commented-out code or metadata. Old/development scripts (e.g. `dev.example.js`) can reveal hidden endpoints. Search for common libraries (jQuery, Angular, etc.) and check their versions. Any *known-vulnerable version* should be reported (e.g. “Outdated jQuery 1.x detected, which has known XSS flaws”).  
- **Footers & templates:** Sometimes credits (like “Powered by Ghost”) or plugins are visible. Each is a clue to possible vulnerabilities.  
- **Embedded resources:** Check if analytics or third-party scripts (e.g. Google Analytics UA- ids) appear. These identifiers can be cross-searched (via tools like SpyOnWeb) to find related sites.  

> **Sources:** Tools like BuiltWith list the frameworks and libraries powering a site. Outdated libraries are risky – for example, old jQuery versions are prone to XSS attacks.

## 7. Search Engines & Archives  
Use search engines and archives to uncover additional data:  
- **Google Dorks:** Perform targeted Google searches. Examples: 
  - `site:target.tld filetype:pdf` (find public PDFs, maybe internal reports).  
  - `site:target.tld inurl:admin` or `inurl:login` (find login pages or admin consoles).  
  - `site:target.tld "password"` or `"username"` (might find developer notes or indexed credentials).  
  - `site:target.tld -site:www.target.tld` (unindexed subdomains).  
  These queries are *passive* and can reveal hidden content indexed by search engines. A security analyst notes that Google Dorks can “discover vulnerabilities, sensitive files, and internet-connected devices” from indexed data.  
- **Web archives (Wayback Machine):** Go to `https://web.archive.org` and query the target domain. You can list all snapshots (e.g. `web.archive.org/web/*/target.tld`). Old snapshots might contain content removed from the live site (old contact info, debug logs, or pages renamed over time). If robots.txt was different in the past, older versions might expose files currently hidden. Archive sites like archive.today (archive.is) can also be checked.  
- **Code repositories:** Search GitHub, GitLab, or Searchcode for occurrences of the target domain or API endpoints. Developers sometimes commit API keys or credentials by mistake. Finding an exposed key (and not using it!) should be noted as a serious finding.  
- **Other sources:** Look for SSL/TLS certificate transparency entries (e.g. via crt.sh) for any unusual domains or IPs; use Shodan to see if the discovered domains/IPs have open ports or banners; check social media or press releases for mentions of the site or technology (may reveal hosting partners, staff names, etc.).

> **Sources:** Google Dorking is a passive OSINT method that filters search results to “hidden” data (e.g. PDFs or admin pages). The Wayback Machine lets you retrieve past versions of webpages for forensic analysis.

## 8. Compile Findings & Observations  
For each data point found, note **what** it is, **where** it came from, and **why it matters**. For example:  
- *Finding:* No `_dmarc` TXT record (DMARC missing).  
  *Observation:* Without DMARC, the domain is vulnerable to email spoofing and phishing. As UpGuard notes, “without a functioning DMARC policy…unauthorized emails that appear to be from your domain may be sent,” increasing the risk of fraud.  
- *Finding:* `robots.txt` disallows `/admin`.  
  *Observation:* This suggests an admin panel exists. Attackers often check listed paths – as one SEO expert warns, a robots.txt disallow list “can serve as a map” for malicious crawlers. If `/admin` is accessible without proper auth, it’s a high-risk entry point (session hijacking, brute force, etc.).  
- *Finding:* HSTS header missing.  
  *Observation:* This allows an active attacker to strip HTTPS. “When a website lacks the HSTS header, it exposes users to … man-in-the-middle attacks”. In practice, this means someone on the network could downgrade a user to HTTP and intercept cookies/credentials. (Severity: **Medium-High**.)  
- *Finding:* Outdated jQuery (v1.x) detected.  
  *Observation:* Older jQuery versions have known XSS vulnerabilities. An attacker injecting a malicious script could execute in users’ browsers. This represents a **High** security risk if exploitable.  
- *Finding:* Weak CSP (or no CSP).  
  *Observation:* Without a restrictive Content-Security-Policy, the site’s pages are vulnerable to cross-site scripting. CSP is “the heavy hitter” for preventing injected scripts. A wildcard policy (e.g. `default-src *`) or no CSP should be flagged.  
- *Finding:* Certificate lists unusual SANs (e.g. `dev.target.tld`).  
  *Observation:* A publicly visible dev/test hostname means there’s an entry point possibly running debug features. Test environments often lack strict security controls. (Severity depends on what’s accessible there.)

Classify each observation by severity (High/Medium/Low) and document the evidence (screenshots of headers, copy of robots.txt lines, etc.) and exact source URLs (e.g. the URL you used on securityheaders.com, or the robots.txt URI). Every fact should tie back to a source or screenshot.

## 9. Reporting and Recommendations  
When writing the final report (PDF), use a clear structure: Executive Summary, Target Overview, Data Gathered (with sources), Observations (with risk analysis), and **Recommendations**. For each security issue, give a concrete fix. For example:  
- *DMARC:* Recommend adding a DNS TXT `_dmarc.target.tld` record (start with `v=DMARC1; p=none` then tighten to `p=quarantine` or `p=reject`).  
- *robots.txt:* Remove any sensitive paths from robots.txt. Ensure that disallowed directories have additional access controls (authentication, non-guessable URLs), rather than relying on robots.txt.  
- *HSTS:* Add `Strict-Transport-Security: max-age=31536000; includeSubDomains` to all HTTPS responses to enforce HTTPS. Consider submitting to HSTS preload lists.  
- *Web technologies:* Update jQuery and other libraries to the latest secure versions. Harden frameworks (e.g. disable debug modes).  
- *Security headers:* Implement a robust CSP (`default-src 'self';` etc.) and other missing headers (X-Frame-Options, X-Content-Type-Options).  
List all tools/websites used in an appendix, along with the exact URLs queried. As one OSINT guide emphasizes, “an intelligence report without sources is just an opinion” – so be sure to cite every piece of data to its source.

## Conclusion  
By methodically collecting WHOIS, DNS, subdomain, SSL, and web-content data – and correlating them – you paint a full picture of the target’s footprint. Each major finding should be backed by the tool/URL that produced it, as shown above. This disciplined, source-driven process is what turns raw OSINT into actionable intelligence. Always verify each fact and be ready to explain it in your own words. Good luck with your OSINT investigation! 
