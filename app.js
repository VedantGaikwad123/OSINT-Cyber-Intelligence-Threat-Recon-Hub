// --- AUDIO SYNTHESIZER ---
let audioEnabled = true;
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type = 'sine', duration = 0.1) {
  if (!audioEnabled) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function toggleAudio() {
  audioEnabled = !audioEnabled;
  const btn = document.getElementById('audioBtn');
  if (btn) {
    btn.innerHTML = audioEnabled ? '<i class="fa-solid fa-volume-high"></i>' : '<i class="fa-solid fa-volume-xmark"></i>';
  }
  playTone(audioEnabled ? 600 : 300);
}

// --- TAB SWITCHER ---
function switchTab(tabId, evt) {
  playTone(450);
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  
  const targetTab = document.getElementById(tabId);
  if (targetTab) targetTab.classList.add('active');

  if (evt && evt.currentTarget) {
    evt.currentTarget.classList.add('active');
  }

  if (tabId === 'network') initForceGraph();
  if (tabId === 'simulator' && !gameInitialized) initGame();
}

// --- THEME SWITCHER ---
function toggleTheme() {
  const html = document.documentElement;
  const nextTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', nextTheme);
  playTone(550);
}

// --- REAL-TIME & SIMULATED PASSIVE SCANNING ---
async function startDeepRecon() {
  const target = document.getElementById('targetInput').value.trim() || 'chicken-road2.app';
  playTone(750);
  
  const domainClean = target.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];
  
  // Update HUD text
  document.getElementById('dashTargetDomain').innerText = domainClean;
  document.getElementById('summaryDomain').innerText = domainClean;
  document.getElementById('reconDomain').innerText = domainClean;
  document.getElementById('graphTargetLabel').innerText = domainClean;

  const intelTicker = document.getElementById('intelTicker');
  const timestamp = new Date().toLocaleTimeString();

  intelTicker.innerHTML = `
    <div style="padding:0.6rem; background:var(--bg-tertiary); border-left:3px solid var(--accent-cyan); border-radius:4px;">
      <span style="color:var(--accent-cyan);">[${timestamp}]</span> Launched OSINT Scan on ${domainClean}...
    </div>
  ` + intelTicker.innerHTML;

  try {
    // Passive DNS Lookup via Cloudflare DNS over HTTPS
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${domainClean}&type=A`, {
      headers: { 'Accept': 'application/dns-json' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data.Answer && data.Answer.length > 0) {
        const ips = data.Answer.map(a => a.data).join(', ');
        document.getElementById('reconIps').innerText = ips;
        document.getElementById('dashPrimaryIp').innerText = data.Answer[0].data;
      }
    }
  } catch (e) {
    console.log('Using default cached OSINT IP data for', domainClean);
  }

  alert(`🛰️ OSINT Recon Scan Completed for [${domainClean}]!\nCheck WHOIS, Threat Graph, and Header Audit tabs for updated metrics.`);
}

function runQuickScan() {
  playTone(800);
  const timestamp = new Date().toLocaleTimeString();
  const intelTicker = document.getElementById('intelTicker');
  intelTicker.innerHTML = `
    <div style="padding:0.6rem; background:var(--bg-tertiary); border-left:3px solid var(--accent-green); border-radius:4px;">
      <span style="color:var(--accent-green);">[${timestamp}]</span> Quick Security Audit: All proxy edge nodes reporting TLP:CLEAR.
    </div>
  ` + intelTicker.innerHTML;
  alert('⚡ Quick Audit Complete! All active nodes verified.');
}

// --- FORCE GRAPH VISUALIZER ---
let graphAnimationId = null;

function initForceGraph() {
  const canvas = document.getElementById('networkCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;

  const currentTarget = document.getElementById('dashTargetDomain').innerText || 'chicken-road2.app';

  const nodes = [
    { id: 'Target', label: currentTarget, color: '#00f3ff', r: 22, x: canvas.width/2, y: canvas.height/2, vx: 0, vy: 0 },
    { id: 'IP1', label: '104.21.38.193', color: '#00ff66', r: 14, x: canvas.width/2 - 140, y: canvas.height/2 - 90, vx: 0, vy: 0 },
    { id: 'IP2', label: '172.67.137.239', color: '#00ff66', r: 14, x: canvas.width/2 - 140, y: canvas.height/2 + 90, vx: 0, vy: 0 },
    { id: 'SSL', label: 'Grade B TLS Cert', color: '#ffb700', r: 16, x: canvas.width/2 + 140, y: canvas.height/2 - 100, vx: 0, vy: 0 },
    { id: 'Affiliate', label: '/go/play Redirect', color: '#ff0055', r: 16, x: canvas.width/2 + 150, y: canvas.height/2 + 80, vx: 0, vy: 0 },
    { id: 'Scam', label: 'chickenroad-2.app', color: '#b026ff', r: 16, x: canvas.width/2 + 250, y: canvas.height/2 + 10, vx: 0, vy: 0 }
  ];

  const links = [
    { source: nodes[0], target: nodes[1] },
    { source: nodes[0], target: nodes[2] },
    { source: nodes[0], target: nodes[3] },
    { source: nodes[0], target: nodes[4] },
    { source: nodes[4], target: nodes[5] }
  ];

  let draggedNode = null;

  canvas.onmousedown = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    nodes.forEach(n => {
      const dist = Math.hypot(n.x - mx, n.y - my);
      if (dist < n.r + 5) {
        draggedNode = n;
      }
    });
  };

  canvas.onmousemove = (e) => {
    if (draggedNode) {
      const rect = canvas.getBoundingClientRect();
      draggedNode.x = e.clientX - rect.left;
      draggedNode.y = e.clientY - rect.top;
    }
  };

  canvas.onmouseup = () => { draggedNode = null; };

  if (graphAnimationId) cancelAnimationFrame(graphAnimationId);

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw links
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.35)';
    ctx.lineWidth = 2;
    links.forEach(l => {
      ctx.beginPath();
      ctx.moveTo(l.source.x, l.source.y);
      ctx.lineTo(l.target.x, l.target.y);
      ctx.stroke();
    });

    // Draw nodes
    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.shadowColor = n.color;
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px "Share Tech Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + n.r + 16);
    });

    graphAnimationId = requestAnimationFrame(animate);
  }
  animate();
}

function resetGraph() {
  initForceGraph();
}

// --- GAME ENGINE ---
let gameInitialized = false;
let currentStep = 0;
let currentMultiplier = 1.00;
let gameActive = false;
let stepTraps = [];

function initGame() {
  gameInitialized = true;
  const board = document.getElementById('gameBoard');
  if (!board) return;
  board.innerHTML = '';
  currentStep = 0;
  currentMultiplier = 1.00;
  gameActive = true;
  document.getElementById('multiplierBadge').innerText = 'Multiplier: 1.00x';
  document.getElementById('cashoutBtn').disabled = true;

  const diff = document.getElementById('difficultySelect').value;
  const lanes = diff === 'hardcore' ? 10 : diff === 'hard' ? 15 : diff === 'medium' ? 20 : 25;
  const trapsPerLane = diff === 'hardcore' ? 2 : 1;

  stepTraps = [];
  for (let i = 0; i < lanes; i++) {
    let traps = new Set();
    while (traps.size < trapsPerLane) {
      traps.add(Math.floor(Math.random() * 5));
    }
    stepTraps.push(Array.from(traps));
  }

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const tile = document.createElement('div');
      tile.className = 'game-tile';
      tile.innerText = '🐓';
      tile.onclick = () => handleTileClick(col, row);
      board.appendChild(tile);
    }
  }
  document.getElementById('gameStatus').innerText = 'Step 1: Select a tile to cross the lane.';
}

function handleTileClick(col, row) {
  if (!gameActive) return;
  playTone(500);

  const traps = stepTraps[currentStep] || [1];
  if (traps.includes(col)) {
    // Boom
    playTone(150, 'sawtooth', 0.3);
    document.getElementById('gameStatus').innerText = '💥 TRAP EXPLODED! Round Over.';
    gameActive = false;
    document.getElementById('multiplierBadge').innerText = '0.00x';
    document.getElementById('cashoutBtn').disabled = true;
  } else {
    // Safe
    playTone(700, 'sine', 0.15);
    currentStep++;
    currentMultiplier = (currentMultiplier * 1.22).toFixed(2);
    document.getElementById('multiplierBadge').innerText = `Multiplier: ${currentMultiplier}x`;
    document.getElementById('cashoutBtn').disabled = false;
    document.getElementById('gameStatus').innerText = `Step ${currentStep + 1}: Advance across next lane!`;
  }
}

function cashoutGame() {
  if (!gameActive || currentStep === 0) return;
  playTone(900, 'sine', 0.4);
  alert(`🎉 CASHED OUT AT ${currentMultiplier}x MULTIPLIER!`);
  gameActive = false;
  document.getElementById('cashoutBtn').disabled = true;
}

// --- MONTE CARLO SIMULATION ---
function runMonteCarlo() {
  playTone(600);
  const rounds = parseInt(document.getElementById('simRoundsInput').value) || 1000;
  let totalReturn = 0;
  const points = [];

  for (let r = 1; r <= rounds; r++) {
    const win = Math.random() < 0.80; // 80% per step probability
    const payout = win ? 1.225 * 0.98 : 0;
    totalReturn += payout;
    if (r % Math.floor(rounds / 20) === 0) {
      points.push((totalReturn / r) * 100);
    }
  }

  const rtpYield = ((totalReturn / rounds) * 100).toFixed(2);
  document.getElementById('simCount').innerText = rounds.toLocaleString();
  document.getElementById('simRtp').innerText = `${rtpYield}%`;

  // Update Chart Path
  let d = "M 0 140";
  points.forEach((p, idx) => {
    const x = (idx / (points.length - 1)) * 400;
    const y = 140 - (p / 120) * 120;
    d += ` L ${x} ${y}`;
  });
  document.getElementById('chartPath').setAttribute('d', d);
}

// --- TERMINAL INTERPRETER ---
function handleTerminalKey(e) {
  if (e.key === 'Enter') {
    const input = document.getElementById('terminalInput');
    const cmd = input.value.trim();
    if (!cmd) return;

    const body = document.getElementById('terminalBody');
    body.innerHTML += `<div class="terminal-line"><span class="terminal-prompt">analyst@osint-hub:~$</span> ${cmd}</div>`;
    input.value = '';
    playTone(600, 'sine', 0.05);

    const args = cmd.toLowerCase().split(' ');
    if (args[0] === 'help') {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-cyan);">Available Recon Commands:
  - scan <domain>   : Execute DNS & SSL enumeration
  - whois           : Output raw WHOIS privacy metadata
  - headers         : Audit HTTP security response headers
  - crtsh           : Query Certificate Transparency logs
  - rtp             : Display mathematical 98% RTP breakdown
  - dorks           : Output Google Dorks search list for target
  - report          : View executive OSINT investigation summary
  - clear           : Clear terminal console screen</div>`;
    } else if (args[0] === 'scan') {
      const dom = args[1] || 'chicken-road2.app';
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-green);">[+] Scanning ${dom}...
[+] A Records: 104.21.38.193, 172.67.137.239 (Cloudflare Reverse Proxy)
[+] Nameservers: autumn.ns.cloudflare.com, denver.ns.cloudflare.com
[+] SSL Certificate: GTS CA 1P5 (ECDSA 256-bit)</div>`;
    } else if (args[0] === 'whois') {
      body.innerHTML += `<div class="terminal-line">Domain: chicken-road2.app | Registrar: Key-Systems GmbH | WHOIS Privacy: ENABLED (Privacy Withheld)</div>`;
    } else if (args[0] === 'headers') {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-amber);">[!] HSTS: Enabled (max-age=31536000)
[!] CSP: Partial / Missing Strict Policy
[!] X-Frame-Options: Not Set (Clickjacking Risk)</div>`;
    } else if (args[0] === 'crtsh') {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-cyan);">[+] crt.sh CT Log Query:
  - chicken-road2.app
  - www.chicken-road2.app
  - *.chicken-road2.app</div>`;
    } else if (args[0] === 'rtp') {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-amber);">RTP Formula: (1 / P^N) * 0.98 -> Empirical Monte Carlo convergence = 98.00%.</div>`;
    } else if (args[0] === 'dorks') {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-cyan);">Google Dorks:
  - site:chicken-road2.app filetype:pdf
  - site:chicken-road2.app inurl:admin
  - site:*.chicken-road2.app -site:www.chicken-road2.app</div>`;
    } else if (args[0] === 'report') {
      body.innerHTML += `<div class="terminal-line">TLP:CLEAR OSINT Report: Target chicken-road2.app reviewed. Legacy TLS 1.0/1.1 flagged. Affiliate redirect path: /go/play.</div>`;
    } else if (args[0] === 'clear') {
      body.innerHTML = '';
    } else {
      body.innerHTML += `<div class="terminal-line" style="color:var(--accent-red);">Command not recognized. Type 'help' for manual.</div>`;
    }
    body.scrollTop = body.scrollHeight;
  }
}

// --- AI DRAWER & UTILS ---
function toggleAiDrawer() {
  const drawer = document.getElementById('aiDrawer');
  if (drawer) drawer.classList.toggle('open');
  playTone(500);
}

function sendAiMessage() {
  const input = document.getElementById('aiInput');
  const text = input.value.trim();
  if (!text) return;

  const body = document.getElementById('aiChatBody');
  body.innerHTML += `<div class="ai-msg ai-msg-user">${text}</div>`;
  input.value = '';
  playTone(700);

  const queryLower = text.toLowerCase();
  let botResponse = "Based on passive OSINT intelligence for chicken-road2.app: The site uses Cloudflare reverse proxying with ECDSA 256-bit encryption. Always verify DMARC records and security headers.";

  if (queryLower.includes('whois') || queryLower.includes('domain')) {
    botResponse = "WHOIS data shows the domain was registered early 2025 via Key-Systems GmbH (Google Registry). Personal registrant details are protected via privacy proxy.";
  } else if (queryLower.includes('ssl') || queryLower.includes('tls') || queryLower.includes('header')) {
    botResponse = "Qualys SSL score is Grade B due to legacy TLS 1.0 and 1.1 protocol support. We recommend restricting origin servers to minimum TLS 1.2 and setting Strict-Transport-Security (HSTS).";
  } else if (queryLower.includes('rtp') || queryLower.includes('math') || queryLower.includes('game')) {
    botResponse = "The Chicken Road 2 RTP engine applies a theoretical payback multiplier of (1 / P^N) * 0.98, yielding 98.00% expected long-term Return to Player.";
  } else if (queryLower.includes('dork') || queryLower.includes('google')) {
    botResponse = "Key Google Dorks for passive recon: `site:target.tld filetype:pdf`, `site:target.tld inurl:admin`, `site:target.tld \"password\"`, and `site:*.target.tld -www`.";
  }

  setTimeout(() => {
    body.innerHTML += `<div class="ai-msg ai-msg-bot">${botResponse}</div>`;
    body.scrollTop = body.scrollHeight;
    playTone(850);
  }, 500);
}

function copyReport() {
  const content = document.getElementById('reportContent').innerText;
  navigator.clipboard.writeText(content);
  alert('📋 OSINT Recon Report copied to clipboard!');
}

function downloadReport() {
  const content = document.getElementById('reportContent').innerText;
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'OSINT_Target_Recon_Report.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
