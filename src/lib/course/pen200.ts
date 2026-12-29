import { toLocalDateKey } from "@/lib/format";
import type { CourseTopicLog } from "@/lib/types";

export interface CourseTopicDefinition {
  id: string;
  stageId: string;
  moduleCode: string;
  moduleTitle: string;
  code: string;
  title: string;
}

export interface CourseModuleDefinition {
  code: string;
  title: string;
  topics: string[];
}

export interface CourseStageDefinition {
  id: string;
  number: number;
  label: string;
  shortName: string;
  title: string;
  objective: string;
  weekStart: number;
  weekEnd: number;
  durationWeeks: number;
  barColorClass: string;
  tools: string[];
  practicalAssignment: string;
  completionCriteria: string;
  modules: CourseModuleDefinition[];
  topics: CourseTopicDefinition[];
}

export interface CourseDefinition {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  totalWeeks: number;
  estimatedHoursRange: string;
  weeklyCommitment: string;
  targetCert: string;
  disclaimer: string;
  stages: CourseStageDefinition[];
}

interface RawStageSpec {
  id: string;
  number: number;
  label: string;
  shortName: string;
  title: string;
  objective: string;
  weekStart: number;
  weekEnd: number;
  durationWeeks: number;
  barColorClass: string;
  tools: string[];
  practicalAssignment: string;
  completionCriteria: string;
  modules: CourseModuleDefinition[];
}

function buildStage(spec: RawStageSpec): CourseStageDefinition {
  const topics: CourseTopicDefinition[] = [];
  for (const mod of spec.modules) {
    mod.topics.forEach((topicTitle, idx) => {
      topics.push({
        id: `${spec.id}-${mod.code}-t${idx + 1}`,
        stageId: spec.id,
        moduleCode: mod.code,
        moduleTitle: mod.title,
        code: `${mod.code}.${idx + 1}`,
        title: topicTitle,
      });
    });
  }
  return { ...spec, topics };
}

const RAW_STAGES: RawStageSpec[] = [
  {
    id: "stage-0",
    number: 0,
    label: "Stage 00",
    shortName: "Foundations",
    title: "Stage 00 — Foundation Strengthening",
    objective: "Build strong Linux, Windows, networking and scripting fundamentals.",
    weekStart: 1,
    weekEnd: 4,
    durationWeeks: 4,
    barColorClass: "bg-slate-400",
    tools: ["Kali Linux", "VirtualBox", "Windows VM", "Git", "Python", "PowerShell"],
    practicalAssignment:
      "Build a Linux and Windows lab, write basic automation scripts and perform network troubleshooting.",
    completionCriteria:
      "Independently operate Linux and Windows terminals and explain fundamental networking concepts.",
    modules: [
      {
        code: "00.1",
        title: "Linux Fundamentals",
        topics: [
          "Linux filesystem hierarchy",
          "File and directory management",
          "File permissions: chmod, chown",
          "Users and groups",
          "Process management",
          "System services and systemd",
          "Package management",
          "Environment variables",
          "Pipes and redirection",
          "Grep, find, awk, sed",
          "SSH and remote connections",
          "Bash fundamentals",
        ],
      },
      {
        code: "00.2",
        title: "Networking Fundamentals",
        topics: [
          "OSI and TCP/IP models",
          "IPv4 and IPv6",
          "Subnetting and CIDR",
          "TCP vs UDP",
          "TCP three-way handshake",
          "DNS resolution",
          "ARP and ICMP",
          "Routing and switching",
          "HTTP and HTTPS",
          "Common ports and protocols",
          "NAT and firewalls",
          "VPN fundamentals",
        ],
      },
      {
        code: "00.3",
        title: "Windows Fundamentals",
        topics: [
          "Windows architecture",
          "NTFS permissions",
          "Users and groups",
          "Windows services",
          "Windows processes",
          "CMD fundamentals",
          "PowerShell fundamentals",
          "Registry basics",
          "Windows networking commands",
          "Remote administration",
        ],
      },
      {
        code: "00.4",
        title: "Programming and Scripting",
        topics: [
          "Python revision",
          "Bash scripting",
          "PowerShell scripting",
          "Variables and functions",
          "Loops and conditions",
          "File handling",
          "Basic socket programming",
          "Git and GitHub",
          "Technical documentation",
        ],
      },
    ],
  },
  {
    id: "stage-1",
    number: 1,
    label: "Stage 01",
    shortName: "Enumeration",
    title: "Stage 01 — Information Gathering & Enumeration",
    objective: "Learn how to identify and understand a target before exploitation.",
    weekStart: 5,
    weekEnd: 8,
    durationWeeks: 4,
    barColorClass: "bg-blue-500",
    tools: ["Nmap", "Netcat", "Dig", "Whois", "Gobuster", "enum4linux-ng", "Searchsploit"],
    practicalAssignment:
      "Scan authorized lab machines, identify services, enumerate them and prepare a technical report.",
    completionCriteria:
      "Produce a complete enumeration report without following a walkthrough.",
    modules: [
      {
        code: "01.1",
        title: "Reconnaissance",
        topics: [
          "Passive reconnaissance",
          "Active reconnaissance",
          "OSINT fundamentals",
          "Domain information gathering",
          "WHOIS lookup",
          "DNS enumeration",
          "Subdomain discovery",
          "IP address identification",
          "Technology fingerprinting",
        ],
      },
      {
        code: "01.2",
        title: "Network Scanning",
        topics: [
          "Nmap fundamentals",
          "TCP connect scanning",
          "SYN scanning",
          "UDP scanning",
          "Service detection",
          "OS detection",
          "Port scanning",
          "Nmap NSE scripts",
          "Scan optimization",
          "Output analysis",
        ],
      },
      {
        code: "01.3",
        title: "Service Enumeration",
        topics: [
          "FTP enumeration",
          "SSH enumeration",
          "SMB enumeration",
          "SMTP enumeration",
          "SNMP enumeration",
          "HTTP enumeration",
          "DNS enumeration",
          "LDAP fundamentals",
          "Service misconfiguration identification",
        ],
      },
      {
        code: "01.4",
        title: "Vulnerability Identification",
        topics: [
          "CVE fundamentals",
          "CVSS scoring",
          "Searchsploit",
          "Exploit database research",
          "Vulnerability verification",
          "False-positive identification",
        ],
      },
    ],
  },
  {
    id: "stage-2",
    number: 2,
    label: "Stage 02",
    shortName: "Web Security",
    title: "Stage 02 — Web Application Penetration Testing",
    objective: "Understand web architecture and identify common web vulnerabilities.",
    weekStart: 9,
    weekEnd: 13,
    durationWeeks: 5,
    barColorClass: "bg-teal-500",
    tools: [
      "Burp Suite",
      "OWASP ZAP",
      "Gobuster",
      "FFUF",
      "SQLmap",
      "Browser developer tools",
    ],
    practicalAssignment:
      "Complete intentionally vulnerable web application labs and document vulnerabilities with evidence.",
    completionCriteria: "Identify, validate and explain web vulnerabilities independently.",
    modules: [
      {
        code: "02.1",
        title: "Web Fundamentals",
        topics: [
          "Client-server architecture",
          "HTTP request and response",
          "HTTP methods",
          "HTTP status codes",
          "Headers",
          "Cookies and sessions",
          "Authentication and authorization",
          "Same-origin policy",
          "CORS fundamentals",
          "REST APIs",
        ],
      },
      {
        code: "02.2",
        title: "Web Enumeration",
        topics: [
          "Directory enumeration",
          "File discovery",
          "Virtual host discovery",
          "Technology fingerprinting",
          "Parameter discovery",
          "API endpoint discovery",
          "Robots.txt and sitemap analysis",
        ],
      },
      {
        code: "02.3",
        title: "Web Vulnerabilities",
        topics: [
          "SQL Injection",
          "Cross-Site Scripting",
          "Directory Traversal",
          "Local File Inclusion",
          "Remote File Inclusion",
          "Command Injection",
          "File Upload vulnerabilities",
          "Server-Side Request Forgery",
          "Authentication vulnerabilities",
          "Session management flaws",
          "Access control vulnerabilities",
        ],
      },
      {
        code: "02.4",
        title: "Web Security Testing",
        topics: [
          "Request interception",
          "Request modification",
          "Parameter manipulation",
          "Authentication testing",
          "API security testing",
          "Vulnerability validation",
          "Remediation analysis",
        ],
      },
    ],
  },
  {
    id: "stage-3",
    number: 3,
    label: "Stage 03",
    shortName: "Exploitation",
    title: "Stage 03 — Exploitation Fundamentals",
    objective: "Learn vulnerability research and controlled exploitation.",
    weekStart: 14,
    weekEnd: 18,
    durationWeeks: 5,
    barColorClass: "bg-violet-500",
    tools: [
      "Metasploit",
      "Netcat",
      "Searchsploit",
      "Python",
      "Hydra",
      "Hashcat",
      "John the Ripper",
    ],
    practicalAssignment:
      "Analyze and exploit deliberately vulnerable lab services, then explain the root cause.",
    completionCriteria:
      "Demonstrate a complete authorized exploitation workflow and document it.",
    modules: [
      {
        code: "03.1",
        title: "Exploitation Fundamentals",
        topics: [
          "Exploitation lifecycle",
          "Vulnerability research",
          "Public exploit analysis",
          "Proof of Concept analysis",
          "Exploit modification",
          "Exploit prerequisites",
          "Payload fundamentals",
          "Shell fundamentals",
        ],
      },
      {
        code: "03.2",
        title: "Shell Techniques",
        topics: [
          "Bind shells",
          "Reverse shells",
          "Interactive shells",
          "Shell stabilization",
          "Linux shell handling",
          "Windows shell handling",
          "Netcat fundamentals",
        ],
      },
      {
        code: "03.3",
        title: "Exploitation Tools",
        topics: [
          "Metasploit Framework",
          "msfconsole",
          "Exploit modules",
          "Payload selection",
          "Auxiliary modules",
          "Searchsploit",
          "Python-based exploits",
          "Manual exploitation",
        ],
      },
      {
        code: "03.4",
        title: "Password and Credential Fundamentals",
        topics: [
          "Password hashing",
          "Hash identification",
          "Password storage",
          "Wordlists",
          "Password auditing",
          "Credential reuse risks",
          "Authentication weaknesses",
        ],
      },
      {
        code: "03.5",
        title: "Client-side Security",
        topics: [
          "Client-side attack concepts",
          "Document and application security",
          "Social engineering awareness",
          "Security controls and detection",
        ],
      },
    ],
  },
  {
    id: "stage-4",
    number: 4,
    label: "Stage 04",
    shortName: "Privilege Escalation",
    title: "Stage 04 — Privilege Escalation",
    objective: "Learn Linux and Windows privilege escalation.",
    weekStart: 19,
    weekEnd: 24,
    durationWeeks: 6,
    barColorClass: "bg-amber-500",
    tools: [
      "LinPEAS",
      "WinPEAS",
      "PowerShell",
      "GTFOBins",
      "LOLBAS",
      "Native Windows & Linux utilities",
    ],
    practicalAssignment:
      "Complete multiple Linux and Windows privilege escalation machines.",
    completionCriteria:
      "Escalate from low privilege to root/administrator in authorized environments without relying on walkthroughs.",
    modules: [
      {
        code: "04.1",
        title: "Linux Privilege Escalation",
        topics: [
          "Linux privilege model",
          "User and group permissions",
          "SUID and SGID",
          "Sudo misconfigurations",
          "Linux capabilities",
          "Cron jobs",
          "PATH hijacking",
          "Writable files and directories",
          "Service misconfigurations",
          "Credential discovery",
          "Kernel vulnerability fundamentals",
          "Automated enumeration",
          "Manual enumeration",
        ],
      },
      {
        code: "04.2",
        title: "Windows Privilege Escalation",
        topics: [
          "Windows privilege model",
          "User and group enumeration",
          "Service permissions",
          "Unquoted service paths",
          "Scheduled tasks",
          "Registry misconfigurations",
          "Token privileges",
          "Stored credentials",
          "Weak file permissions",
          "Windows security mechanisms",
          "Automated enumeration",
          "Manual enumeration",
        ],
      },
      {
        code: "04.3",
        title: "Privilege Escalation Practice",
        topics: [
          "Initial access analysis",
          "System enumeration",
          "Identify escalation opportunities",
          "Validate findings",
          "Understand attack paths",
          "Document root access evidence",
        ],
      },
    ],
  },
  {
    id: "stage-5",
    number: 5,
    label: "Stage 05",
    shortName: "Active Directory",
    title: "Stage 05 — Active Directory & Network Pivoting",
    objective: "Learn enterprise network penetration testing.",
    weekStart: 25,
    weekEnd: 30,
    durationWeeks: 6,
    barColorClass: "bg-orange-500",
    tools: [
      "BloodHound",
      "SharpHound",
      "Impacket",
      "NetExec",
      "Evil-WinRM",
      "PowerShell",
    ],
    practicalAssignment:
      "Build a small Active Directory lab with a domain controller and client machines. Perform authorized enumeration and map an attack path.",
    completionCriteria:
      "Understand how an enterprise domain works and complete a multi-machine lab assessment.",
    modules: [
      {
        code: "05.1",
        title: "Windows Domain Fundamentals",
        topics: [
          "Active Directory architecture",
          "Domain controllers",
          "Domain users and groups",
          "Organizational Units",
          "Group Policy",
          "LDAP",
          "Kerberos authentication",
          "NTLM authentication",
          "DNS in Active Directory",
          "SMB and domain services",
        ],
      },
      {
        code: "05.2",
        title: "Active Directory Enumeration",
        topics: [
          "Domain enumeration",
          "User enumeration",
          "Group enumeration",
          "Domain trust relationships",
          "Share enumeration",
          "Permissions analysis",
          "BloodHound data collection",
          "Attack path analysis",
        ],
      },
      {
        code: "05.3",
        title: "Active Directory Security",
        topics: [
          "Kerberos security weaknesses",
          "Password and credential weaknesses",
          "Misconfigured permissions",
          "Service account security",
          "Group Policy security",
          "Delegation fundamentals",
          "Domain privilege relationships",
        ],
      },
      {
        code: "05.4",
        title: "Lateral Movement",
        topics: [
          "Lateral movement concepts",
          "Remote administration security",
          "Credential security",
          "Windows remote management",
          "SSH tunneling",
          "Port forwarding",
          "Network pivoting",
          "Multi-host attack paths",
        ],
      },
    ],
  },
  {
    id: "stage-6",
    number: 6,
    label: "Stage 06",
    shortName: "Advanced Labs",
    title: "Stage 06 — Advanced Labs, Cloud & Reporting",
    objective: "Combine your skills into realistic penetration-testing engagements.",
    weekStart: 31,
    weekEnd: 34,
    durationWeeks: 4,
    barColorClass: "bg-slate-400",
    tools: ["Kali Linux", "AWS security tools", "Nmap", "Burp Suite", "BloodHound", "Markdown"],
    practicalAssignment:
      "Conduct a complete simulated penetration test against an authorized lab and write a professional report.",
    completionCriteria: "Produce an end-to-end penetration-testing report.",
    modules: [
      {
        code: "06.1",
        title: "Advanced Machine Practice",
        topics: [
          "Complex service enumeration",
          "Multiple attack vectors",
          "Chained vulnerabilities",
          "Multi-stage exploitation",
          "Advanced Linux machines",
          "Advanced Windows machines",
          "Troubleshooting failed exploitation",
        ],
      },
      {
        code: "06.2",
        title: "Cloud Security Fundamentals",
        topics: [
          "Cloud architecture",
          "AWS fundamentals",
          "IAM users and roles",
          "S3 security",
          "Cloud permissions",
          "Cloud resource enumeration",
          "Cloud security misconfigurations",
        ],
      },
      {
        code: "06.3",
        title: "Penetration Testing Methodology",
        topics: [
          "Scope definition",
          "Rules of engagement",
          "Reconnaissance",
          "Enumeration",
          "Exploitation",
          "Privilege escalation",
          "Evidence collection",
          "Cleanup and validation",
        ],
      },
      {
        code: "06.4",
        title: "Professional Reporting",
        topics: [
          "Executive summary",
          "Technical findings",
          "Risk classification",
          "Proof of concept evidence",
          "Screenshots",
          "Reproduction steps",
          "Business impact",
          "Remediation recommendations",
        ],
      },
    ],
  },
  {
    id: "stage-7",
    number: 7,
    label: "Stage 07",
    shortName: "Exam Preparation",
    title: "Stage 07 — OSCP+ Exam Preparation",
    objective: "Prepare for independent machine solving and the practical exam.",
    weekStart: 35,
    weekEnd: 40,
    durationWeeks: 6,
    barColorClass: "bg-emerald-500",
    tools: [],
    practicalAssignment: "Complete full-length simulated exams under time constraints.",
    completionCriteria:
      "Meet your mock exam readiness targets before booking the official exam.",
    modules: [
      {
        code: "07.1",
        title: "Machine Practice",
        topics: [
          "Easy machines",
          "Medium machines",
          "Advanced enumeration",
          "Linux machine practice",
          "Windows machine practice",
          "AD machine practice",
          "Independent problem solving",
        ],
      },
      {
        code: "07.2",
        title: "Exam Methodology",
        topics: [
          "Time management",
          "Enumeration checklist",
          "Attack-path planning",
          "Troubleshooting methodology",
          "Evidence collection",
          "Report preparation",
          "Recovery from failed approaches",
        ],
      },
      {
        code: "07.3",
        title: "Mock Assessments",
        topics: [
          "Timed standalone machine assessment",
          "Active Directory assessment",
          "Multi-machine attack-path assessment",
          "Complete mock exam",
          "Mock exam report",
          "Weakness analysis",
          "Final revision",
        ],
      },
      {
        code: "07.4",
        title: "Final Readiness",
        topics: [
          "Independent enumeration",
          "Independent exploitation",
          "Independent privilege escalation",
          "Active Directory competency",
          "Professional reporting",
          "Exam readiness evaluation",
        ],
      },
    ],
  },
];

export const PEN200_COURSE: CourseDefinition = {
  id: "pen-200",
  code: "PEN-200",
  title: "PEN-200 Master Roadmap",
  subtitle: "8 stages · Approximately 9–10 months",
  totalWeeks: 40,
  estimatedHoursRange: "480–600 hours",
  weeklyCommitment: "12–15 hours",
  targetCert: "OSCP+",
  disclaimer:
    "This is an independent preparation roadmap, not a copy of the official OffSec course syllabus. Stage durations are planning estimates.",
  stages: RAW_STAGES.map(buildStage),
};

export const ALL_COURSE_TOPICS: CourseTopicDefinition[] = PEN200_COURSE.stages.flatMap(
  (stage) => stage.topics
);

export const COURSE_TOPIC_BY_ID = new Map<string, CourseTopicDefinition>(
  ALL_COURSE_TOPICS.map((topic) => [topic.id, topic])
);

export const COURSE_STAGE_BY_ID = new Map<string, CourseStageDefinition>(
  PEN200_COURSE.stages.map((stage) => [stage.id, stage])
);

export function getPlannedStageForWeek(weekNumber: number): CourseStageDefinition {
  return (
    PEN200_COURSE.stages.find(
      (stage) => weekNumber >= stage.weekStart && weekNumber <= stage.weekEnd
    ) ?? PEN200_COURSE.stages[0]
  );
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export interface TimelineDayNode {
  dateKey: string;
  dayNumber: number;
  weekNumber: number;
  plannedStageId: string;
  plannedStageLabel: string;
  weekdayLabel: string;
  shortDateLabel: string;
  fullDateLabel: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  inFirstTwoMonths: boolean;
}

export function buildCourseTimelineDays(
  startDateKey: string,
  todayKey = toLocalDateKey()
): TimelineDayNode[] {
  const safeStart = startDateKey || todayKey;
  const start = parseLocalDateKey(safeStart);
  const twoMonthEnd = new Date(start.getFullYear(), start.getMonth() + 2, start.getDate());
  const totalDays = PEN200_COURSE.totalWeeks * 7;

  const days: TimelineDayNode[] = [];
  const cursor = new Date(start);

  for (let index = 0; index < totalDays; index++) {
    const dateKey = toLocalDateKey(cursor);
    const dayNumber = index + 1;
    const weekNumber = Math.floor(index / 7) + 1;
    const plannedStage = getPlannedStageForWeek(weekNumber);

    days.push({
      dateKey,
      dayNumber,
      weekNumber,
      plannedStageId: plannedStage.id,
      plannedStageLabel: plannedStage.label,
      weekdayLabel: cursor.toLocaleDateString("en-US", { weekday: "long" }),
      shortDateLabel: cursor.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      fullDateLabel: cursor.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      isToday: dateKey === todayKey,
      isPast: dateKey < todayKey,
      isFuture: dateKey > todayKey,
      inFirstTwoMonths: cursor.getTime() <= twoMonthEnd.getTime(),
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
}

export interface CourseWeekSummary {
  weekNumber: number;
  label: string;
  dateRangeLabel: string;
  plannedStage: CourseStageDefinition;
  totalMinutes: number;
  elapsedDayCount: number;
  activeStudyDays: number;
  dailyAverageMinutes: number;
  stagesTouched: CourseStageDefinition[];
  topicsCovered: Array<{
    log: CourseTopicLog;
    topic: CourseTopicDefinition;
    stage: CourseStageDefinition;
    shortDateLabel: string;
  }>;
}

export function buildCourseWeeks(
  days: TimelineDayNode[],
  minutesByDate: Map<string, number>,
  completedTopics: CourseTopicLog[],
  dailyActiveStage: Record<string, string>,
  todayKey = toLocalDateKey()
): CourseWeekSummary[] {
  const weekBuckets = new Map<number, TimelineDayNode[]>();
  for (const day of days) {
    const list = weekBuckets.get(day.weekNumber) ?? [];
    list.push(day);
    weekBuckets.set(day.weekNumber, list);
  }

  const dayMap = new Map(days.map((d) => [d.dateKey, d]));

  return Array.from(weekBuckets.entries()).map(([weekNumber, weekDays]) => {
    const first = weekDays[0];
    const last = weekDays[weekDays.length - 1];
    const weekDateKeys = new Set(weekDays.map((d) => d.dateKey));
    const plannedStage = getPlannedStageForWeek(weekNumber);

    let totalMinutes = 0;
    let activeStudyDays = 0;
    let elapsedDayCount = 0;
    const stageIdSet = new Set<string>();

    for (const day of weekDays) {
      const mins = Math.round(minutesByDate.get(day.dateKey) ?? 0);
      totalMinutes += mins;
      if (mins > 0) activeStudyDays += 1;
      if (day.dateKey <= todayKey) elapsedDayCount += 1;
      const taggedStage = dailyActiveStage[day.dateKey];
      if (taggedStage) stageIdSet.add(taggedStage);
    }

    const topicsCovered: CourseWeekSummary["topicsCovered"] = [];
    for (const log of completedTopics) {
      if (!weekDateKeys.has(log.completedDate)) continue;
      const topic = COURSE_TOPIC_BY_ID.get(log.topicId);
      if (!topic) continue;
      const stage = COURSE_STAGE_BY_ID.get(topic.stageId);
      if (!stage) continue;
      stageIdSet.add(stage.id);
      const dayNode = dayMap.get(log.completedDate);
      topicsCovered.push({
        log,
        topic,
        stage,
        shortDateLabel: dayNode
          ? `${dayNode.shortDateLabel} (${dayNode.weekdayLabel.slice(0, 3)})`
          : log.completedDate,
      });
    }

    const stagesTouched = PEN200_COURSE.stages.filter((s) => stageIdSet.has(s.id));
    const avgDivisor = Math.max(1, elapsedDayCount);

    return {
      weekNumber,
      label: `Week ${weekNumber}`,
      dateRangeLabel: `${first.shortDateLabel} – ${last.shortDateLabel}`,
      plannedStage,
      totalMinutes,
      elapsedDayCount,
      activeStudyDays,
      dailyAverageMinutes: elapsedDayCount > 0 ? Math.round(totalMinutes / avgDivisor) : 0,
      stagesTouched,
      topicsCovered,
    };
  });
}

export function getStageDateSpan(
  days: TimelineDayNode[],
  stage: CourseStageDefinition
): string {
  const matching = days.filter(
    (d) => d.weekNumber >= stage.weekStart && d.weekNumber <= stage.weekEnd
  );
  if (matching.length === 0) return `Weeks ${stage.weekStart}–${stage.weekEnd}`;
  const first = matching[0];
  const last = matching[matching.length - 1];
  return `${first.shortDateLabel} – ${last.shortDateLabel}`;
}

export function formatHoursOneDecimal(minutes: number): string {
  const hrs = minutes / 60;
  return `${hrs.toFixed(1)}h`;
}
