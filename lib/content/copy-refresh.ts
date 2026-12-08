// Page copy that changed after the first seed, from the SEO audit of 21 November 2026.
//
// What changed, and why:
//
//   * Every service and focused-service page has a search title that now says where the company
//     is ("… in Chennai, India"). The audit found 28 titles with no place in them. (One blog post
//     title was a character over the 60 a search result shows; it is shortened here too.)
//   * Four pages that were thin (Managed IT, Penetration Testing, Vulnerability Assessment, Cloud
//     Disaster Recovery & Business Continuity) have a fuller introduction, more deliverables and
//     outcomes, and eight or nine questions each.
//
// Why a separate file, and not an edit of the lists in services.ts and the three *-subservices.ts
// files? Those lists ARE the seed: supabase/seed.sql and 20261110200100_resource_modules_seed.sql
// were generated from them, have already run in production, and a test keeps them equal. Editing
// the lists would change files that were applied, and would not change a database that already has
// the rows. So the lists stay exactly as they were seeded, and this file holds the later wording:
//
//   * the live site reads the database, which scripts/generate-copy-refresh-migration.mjs updates
//     (supabase/migrations/20261121120000_seo_audit_copy.sql, pasted as
//     supabase/apply/07-seo-audit-copy.sql). A row is changed only while it still holds the
//     seeded wording, so a title or text an editor has changed in the admin is never overwritten;
//   * the code fallback (used only while the database cannot answer) shows the same wording, by
//     passing the seeded lists through refreshServices() and refreshSubservices() below.
//
// Changing a page's text here does NOT change the live site by itself: re-run the generator
// (`node scripts/generate-copy-refresh-migration.mjs`, then `node scripts/make-apply-blobs.mjs`)
// and run the new SQL, or edit the page in the admin.
//
// Voice (kept by tests/seo-audit-fixes.test.mjs): no client names, figures or outcomes, no
// "best / leading / top" claims, no certification the company has not been awarded. Standards are
// named only as context, and only where the requirement is stated as published (PCI DSS v4.0.1
// requirements 11.3 and 11.4, ISO/IEC 27001:2022 Annex A 8.8, 8.29 and 5.30, CERT-In empanelment of
// security auditors). Whether a report satisfies an auditor is always left to the client.
//
// This file imports nothing, so the tests and the generator can load it as it is.

export type RefreshedBody = {
  intro: string;
  deliverables: { title: string; body: string }[];
  outcomes: string[];
  faqs: { question: string; answer: string }[];
};

export type RefreshedPage = {
  kind: "service" | "subservice" | "blog";
  /** "managed-it" for a service; "cybersecurity/penetration-testing" for a focused service; a post's slug for a blog post. */
  page: string;
  /** The title in search results, without the " — Infeara" the layout adds (50 characters at most). */
  seoTitle: string;
  /** Present only on the four pages whose text was expanded. */
  body?: RefreshedBody;
  summary?: string;
  intro?: string;
  seoDescription?: string;
  extraFaqs?: { question: string; answer: string }[];
};

const managedIt: RefreshedBody = {
  intro:
    "Managed IT is our primary practice. From Chennai, Infeara takes responsibility for the health of the servers, endpoints, network and backups that an organisation already depends on, and reports against that responsibility every month. Support is not reactive ticket handling; it is a monitored operation with defined response times, an escalation path and a named owner. The service suits organisations across India that run business-critical systems with an internal team that is small, overloaded or between hires, and that want the arrangement written down: what is covered, who owns it, how quickly we respond and what evidence you will see. Every engagement begins with an assessment of the existing estate. We record what exists, what is monitored and where the exposure sits, then agree scope and service levels in writing before we operate anything.",
  deliverables: [
    {
      title: "Estate assessment and onboarding",
      body: "Before support starts we record the servers, endpoints, network devices, identities, backups and dependencies that make up the estate, and note monitoring gaps and unsupported systems. No changes are made during the assessment. The output is an estate record, a prioritised risk list and a written scope.",
    },
    {
      title: "Infrastructure monitoring",
      body: "Servers, endpoints, network devices, storage and backup jobs are watched continuously. Alerts are triaged against severity rather than forwarded to a mailbox, and thresholds and alert routes are agreed with you so the right person hears about the right problem. Monitoring hours are stated in the service schedule rather than assumed.",
    },
    {
      title: "Patch and vulnerability management",
      body: "Operating system and application updates are staged, tested where it matters, and applied on a schedule with a rollback position recorded. A system that is out of vendor support is recorded as a risk with a remediation plan, not quietly left behind.",
    },
    {
      title: "Administration and access management",
      body: "Day-to-day administration of the operating systems, directory and user accounts: joiners, movers and leavers, permissions, group policies and licence housekeeping. Access registers are kept current and handed over to you, so you always know who can reach what.",
    },
    {
      title: "Incident management",
      body: "Every incident has a severity, an owner, a communication path and a closure note. Severity is set at triage, from Priority 1 (critical) to Priority 4 (request), as set out in our support model. Recurring incidents are turned into changes rather than tolerated.",
    },
    {
      title: "Backup and recovery verification",
      body: "Backups are checked for completion and integrity, and restores are tested on a schedule. The time a restore actually takes is recorded, so recovery time is measured rather than assumed. A backup that has never been restored is treated as unverified.",
    },
    {
      title: "Change control and documentation",
      body: "Every change has a request, an approval, a maintenance window and a rollback position, and is recorded against the asset. As-built documentation and operating notes are kept current, so another engineer, or another provider, could pick the environment up.",
    },
    {
      title: "Reporting, reviews and escalation",
      body: "Monthly reporting covers availability, incidents, changes, patching state, backup state and open risks, written for a business reader rather than an engineer. A quarterly review looks at trends and the improvement plan. Response and resolution targets are agreed in writing, with an escalation ladder and a review when a target is missed.",
    },
  ],
  outcomes: [
    "A named owner for infrastructure health",
    "Response targets written into the agreement, not implied",
    "Fewer repeat incidents through root-cause changes",
    "Evidence of patching, backup and recovery state",
    "An estate record and risk list that are yours to keep",
    "Documentation another engineer or provider could pick up",
  ],
  faqs: [
    {
      question: "What are managed IT services?",
      answer:
        "Managed IT services are an ongoing contract under which a provider operates and supports a business's technology on agreed terms. That covers monitoring, patching, backup checks, incident response, administration and reporting, with defined service levels rather than ad hoc support.",
    },
    {
      question: "What is not covered by a managed IT agreement?",
      answer:
        "Exclusions are written down so that neither side is guessing. Typically they are systems not named in the schedule, software development, hardware purchases unless procurement is agreed, and work outside the supported hours unless extended cover is included. A system that cannot be supported to the standard, for example because it is out of vendor support, is recorded as a risk with a remediation plan rather than silently left out.",
    },
    {
      question: "How is managed IT different from IT outsourcing?",
      answer:
        "Managed IT is accountability for an outcome: the provider owns monitoring, response and reporting. IT outsourcing supplies people or capacity to work under the client's direction. The two are often combined, but they are different commitments.",
    },
    {
      question: "Do you support existing infrastructure or require a rebuild?",
      answer:
        "We support what is already in place. The first step is an assessment of the current estate, after which we either operate it as it stands or propose specific remediation where a component cannot be supported reliably.",
    },
    {
      question: "How long does onboarding take?",
      answer:
        "It depends on the size of the estate and how well it is documented, so we do not quote a standard duration. The assessment produces the estate record and the risk list, and onboarding then follows a written plan that covers access, monitoring, documentation, backup verification and the date on which operational responsibility passes to us.",
    },
    {
      question: "How quickly will you respond when something fails?",
      answer:
        "Response targets are set per client, by severity, in the service schedule, because the right target depends on the systems, the hours and the impact of failure. A Priority 1 incident, where a business-critical system is unavailable or a security incident is active, is triaged immediately during contracted hours, with updates at agreed intervals until service is restored.",
    },
    {
      question: "Which systems can you manage?",
      answer:
        "The usual scope is servers, virtualisation and storage, directory and identity services, endpoints and network devices. The assessment establishes exactly what is in your estate and whether we can support it reliably. Where a component is outside our competence we say so and work with the vendor or adviser who owns it.",
    },
    {
      question: "What reporting will we receive?",
      answer:
        "A monthly report covers availability, incidents, changes, patching state, backup state and open risks, in plain language. A quarterly review looks at trends, repeat incidents and the improvement plan, with owners and dates. A serious incident ends with a written closure note that records the cause and the change that prevents a repeat.",
    },
    {
      question: "Where is managed IT delivered from?",
      answer:
        "Infeara operates from Chennai, Tamil Nadu. Our hybrid managed IT model combines remote monitoring, administration and support with onsite service whenever a task requires physical access, such as hardware replacement or cabling. Onsite work is planned around the client location and the agreed scope.",
    },
  ],
};

const penetrationTesting: RefreshedBody = {
  intro:
    "Penetration testing evaluates whether an attacker could chain weaknesses into meaningful access or impact. Infeara carries out scoped, authorized testing of selected applications, internal networks and external attack surfaces for organizations in Chennai and across India. Every engagement starts with written authorization, agreed boundaries, safety controls and a plan for handling critical findings, so testing never surprises the people who run the systems. The result is not a scanner export: findings are verified by a person, linked to business impact and written up with the evidence and the fix. Testing is most useful when something is about to change, such as a release, a migration or a new customer requirement, or when an auditor or customer asks for independent evidence. It is most effective after a vulnerability assessment has cleared the known issues.",
  deliverables: [
    {
      title: "Scoping and written authorization",
      body: "We agree what is in scope, what is not, which techniques are allowed and who must be told, then record it as written authorization before any testing starts. Scope can be one application, an external attack surface, an internal network segment or a combination.",
    },
    {
      title: "Rules of engagement",
      body: "Define systems, techniques, test windows, emergency contacts, prohibited actions and evidence handling before testing begins. A named contact on each side can stop the test at any time.",
    },
    {
      title: "Reconnaissance and attack-surface mapping",
      body: "We map what an outsider can see: exposed hosts, services, applications and login pages, and what they reveal about the software behind them. Anything reachable that is missing from your inventory is reported as a finding in its own right.",
    },
    {
      title: "Controlled security testing",
      body: "Assess the agreed application, network or external surface using safe, scoped techniques that reflect realistic attack paths. Testing combines tools with manual work and looks for weaknesses such as broken access control, injection, weak authentication, misconfiguration and exposed secrets.",
    },
    {
      title: "Exploitation and attack-path validation",
      body: "Where the rules allow, selected weaknesses are exploited safely to show what they lead to, and small issues are chained to show how an attacker could reach something that matters. We stop at the agreed point, and evidence is kept to the minimum needed to prove each finding.",
    },
    {
      title: "Evidence-backed report",
      body: "Document verified findings, impact, reproduction context and actionable remediation without unnecessary exposure of sensitive data. Each finding has a severity, the affected asset, the evidence and a recommended fix, and an executive summary is written for non-technical readers.",
    },
    {
      title: "Findings walkthrough",
      body: "We go through the report with the engineers who will fix it: what matters first, what can wait and what a fix should look like. Questions are answered before remediation begins, not after the report has been filed.",
    },
    {
      title: "Retest and closure",
      body: "Validate agreed fixes and record residual risks or follow-up actions. The retest checks each fix against the original finding, and anything still open stays on the record with an owner.",
    },
  ],
  outcomes: [
    "Demonstrated attack paths within an approved scope",
    "Evidence linked to business impact",
    "Practical fixes and optional retesting",
    "A written record of what was tested, when and how",
    "A prioritized fix list your team can schedule",
    "A clearer picture of risk before a release, migration or customer review",
  ],
  faqs: [
    {
      question: "Do you test production systems?",
      answer:
        "Only when the client explicitly authorizes it and suitable safeguards are agreed. Testing scope, timing, emergency contacts and prohibited actions are documented before work starts. Where a staging copy exists we test that first, and on production we avoid techniques that could interrupt service, such as denial-of-service testing, unless you specifically ask for them.",
    },
    {
      question: "What does a penetration test report include?",
      answer:
        "A report includes the approved scope, verified findings, evidence, impact, remediation guidance and any agreed retest results. Each finding carries a severity, the affected asset and the steps to reproduce it, and the report opens with a short summary for non-technical readers. Sensitive data seen during testing is described, not copied into the report.",
    },
    {
      question: "Can you retest after remediation?",
      answer:
        "Yes. Retesting confirms whether the agreed fixes address the original findings and records any remaining exposure. The retest covers the findings you choose to fix, not a fresh test of everything, and its results are added to the report so that there is one record from first finding to closure.",
    },
    {
      question: "How long does a penetration test take?",
      answer:
        "It depends on the scope: the number of applications, user roles and hosts, and the depth of testing. We estimate the effort after a scoping conversation and write the duration, the test window and the price into the proposal, rather than quoting a standard number.",
    },
    {
      question: "Should we run a vulnerability assessment first?",
      answer:
        "Often yes. An assessment clears known, easily found issues cheaply, so paid manual testing time goes on the weaknesses that need human judgment. If you have never measured your exposure, start there. If the basics are already managed and you need to know whether your defenses hold against a determined attacker, go straight to a penetration test.",
    },
    {
      question: "Which standards or regulations require penetration testing?",
      answer:
        "Some frameworks name it directly. PCI DSS v4.0.1 requirement 11.4 asks for internal and external penetration tests at least once every 12 months and after significant changes, by a qualified and organizationally independent tester. ISO/IEC 27001:2022 expects technical vulnerabilities to be managed (Annex A 8.8) and security testing during development and acceptance (8.29), which test reports commonly evidence. Whether a report satisfies your auditor depends on the scope, so share the requirement with us before scoping.",
    },
    {
      question: "Does the tester need a specific empanelment or certification?",
      answer:
        "Some government and regulated-sector tenders ask for a security auditor empanelled by CERT-In, India's national cyber security agency. Tell us early if yours does. We say plainly whether we meet a requirement like that instead of implying it, and where we do not, we tell you so that you can choose the right auditor.",
    },
    {
      question: "How do you protect our data during a test?",
      answer:
        "Access is limited to what the scope needs, credentials and evidence are handled under the agreement we sign, test data is kept to the minimum needed to prove a finding, and the report goes only to the people you name. Anything serious found during testing is reported to your emergency contact straight away rather than saved for the final report.",
    },
    {
      question: "How often should we test?",
      answer:
        "At least when something significant changes: a major release, a migration, a new internet-facing system or a change of provider. Many organizations also test once a year, and some frameworks, PCI DSS among them, set that interval. Between tests, a vulnerability assessment keeps the known issues in check.",
    },
  ],
};

const vulnerabilityAssessment: RefreshedBody = {
  intro:
    "A vulnerability assessment gives your team an actionable view of exposure without treating every scan result as equally urgent. Infeara carries out scoped assessments of systems, identities, endpoints, networks and cloud assets for organizations in Chennai and across India. We confirm what is reachable, check findings against how your systems are actually used, remove false positives and turn the result into a remediation plan with owners and priorities. An assessment can be a one-off baseline, a recurring check on an agreed schedule, or a review before a significant change goes live. The first assessment sets a baseline you can measure against, and repeat assessments show whether exposure is falling. It is the usual starting point before a penetration test, and the routine that keeps patching honest between tests.",
  deliverables: [
    {
      title: "Scope and asset discovery",
      body: "Confirm the authorized systems, environments and testing windows; identify assets that are missing from the current inventory. Unknown or forgotten systems are a frequent source of exposure, so discovery is part of the scope, not an extra. The inventory we build is handed back to you with the report.",
    },
    {
      title: "Rules and safety checks",
      body: "Agree testing windows, scan intensity, systems to treat with care and emergency contacts so the assessment does not disturb production. Intrusive checks run only when they are explicitly authorized.",
    },
    {
      title: "Vulnerability discovery",
      body: "Review known software, configuration and exposure weaknesses across the approved estate. Authenticated checks, using a read-only account you provide, see missing patches and settings that an outside scan cannot; the approach is agreed per system. Coverage gaps, such as a system we could not log in to, are listed in the report rather than hidden.",
    },
    {
      title: "Configuration and exposure review",
      body: "Review what scanners miss or mislabel: open management ports, default or shared credentials, weak protocols, over-broad firewall rules and publicly reachable cloud storage. The review follows the systems in scope, not a generic checklist.",
    },
    {
      title: "Validation and prioritization",
      body: "Remove false positives and rank verified findings by exploitability, exposure and business impact. A critical score on a system nobody can reach ranks below a medium one on the internet, and each ranking comes with the reason.",
    },
    {
      title: "Report and remediation plan",
      body: "Provide clear actions, owners and suggested sequencing. The report has a short summary for decision makers and a findings list for engineers, with affected assets, evidence, severity and the recommended fix for every finding. Findings use plain language and one consistent severity scale, with no unexplained scores.",
    },
    {
      title: "Findings walkthrough and remediation support",
      body: "We go through the findings with the team that will act on them, answer questions about the fixes and, where agreed, support the changes through change control. The decisions made in that conversation, such as what will be fixed, what is accepted and by whom, are recorded with the report.",
    },
    {
      title: "Recheck and trend reporting",
      body: "Validate fixes when requested and record what remains. Repeat assessments are compared with the previous one, so the next report shows what was fixed, what is new and whether overall exposure is falling.",
    },
  ],
  outcomes: [
    "Verified findings rather than an unfiltered scan dump",
    "Risk-ranked remediation priorities",
    "Clear ownership for corrective action",
    "A more complete inventory of what is exposed",
    "A baseline to measure against at the next assessment",
    "A remediation plan your team can schedule",
  ],
  faqs: [
    {
      question: "How is a vulnerability assessment different from a penetration test?",
      answer:
        "A vulnerability assessment identifies and prioritizes weaknesses across an agreed scope. A penetration test goes further by safely attempting to exploit selected weaknesses to demonstrate real attack paths. The assessment is broader and quicker, and the test is deeper and slower. Many organizations use both: an assessment to keep known issues in check, and a penetration test before a major release or when independent evidence is needed.",
    },
    {
      question: "Will testing disrupt production systems?",
      answer:
        "The scope and testing method are agreed first. Checks are selected and scheduled to avoid unsafe activity, and intrusive validation is only performed when explicitly authorized. Fragile systems, such as old devices or busy databases, are flagged during scoping and checked gently or in a quiet window.",
    },
    {
      question: "Do you provide remediation?",
      answer:
        "Yes. Findings are translated into practical remediation steps, and fixes can be rechecked to confirm the exposure has been reduced. Where you want hands-on help, the changes can be carried out through your normal change process, with a rollback position recorded.",
    },
    {
      question: "How often should we run a vulnerability assessment?",
      answer:
        "It depends on how quickly your environment changes and on any requirement you are subject to. A common pattern is a full assessment at least once a quarter, plus one after any significant change. PCI DSS, for example, asks for internal and external vulnerability scans at least every three months. We agree a cadence with you based on your risk rather than the calendar.",
    },
    {
      question: "What do you assess?",
      answer:
        "Whatever is named in the scope: servers, endpoints, network devices, firewalls, web applications, identity and directory settings and cloud assets. The scope is agreed in writing, and anything outside it is left alone.",
    },
    {
      question: "Do you need credentials or access to our systems?",
      answer:
        "Not always. An external assessment looks at what the internet can see and needs none. Authenticated internal checks find more, and use a read-only account that you create and can disable at any time. We agree which approach applies to each system before we start.",
    },
    {
      question: "What will we receive at the end?",
      answer:
        "A summary for decision makers and a findings list for engineers. Every finding has the affected assets, the evidence, a severity based on your context and the recommended fix. We walk the team through it so that questions are answered before work begins.",
    },
    {
      question: "Does an assessment satisfy PCI DSS or ISO 27001 requirements?",
      answer:
        "It can form part of the evidence, but it does not by itself meet every requirement. PCI DSS requires the quarterly external scan to be run by a PCI SSC Approved Scanning Vendor, so an assessment from us supports your internal program rather than replacing that report. ISO/IEC 27001:2022 expects technical vulnerabilities to be managed (Annex A 8.8), and assessment reports are a common way to show it. Share the requirement with us before scoping.",
    },
    {
      question: "Can you assess cloud environments as well as on-premises systems?",
      answer:
        "Yes, where the cloud accounts are in scope and you have given authorization, and notice to the provider where its policy requires it. We review exposed services, identity and permission settings, storage and network rules alongside the servers and applications that run there.",
    },
  ],
};

const cloudDisasterRecovery: RefreshedBody = {
  intro:
    "A cloud recovery plan is useful only when the business can execute and test it. Infeara helps organisations in Chennai and across India decide how quickly each service must come back and how much data they can afford to lose, then design the backup or replication approach that meets those targets at a cost the business accepts. We identify critical services and their dependencies, write the runbook, assign responsibilities and rehearse recovery so that gaps are recorded before a real disruption. The planning applies whether your workloads run on a public cloud, a private cloud, a datacenter or a mixture, and whether recovery means restoring from backups or switching to a standby environment.",
  deliverables: [
    {
      title: "Business impact analysis",
      body: "Identify critical services, their owners and dependencies with the business, and agree what an outage costs in practice: missed orders, missed deadlines, regulatory exposure. The result is a ranked list of services, not a technology inventory.",
    },
    {
      title: "Recovery objectives",
      body: "Set a recovery time objective (how long a service may be down) and a recovery point objective (how much data may be lost) for each service tier, with the business owner who accepts the trade-off against cost.",
    },
    {
      title: "Recovery architecture",
      body: "Select backup, replication and alternate-environment patterns according to risk, cost and service requirements. The common patterns run from backup and restore, through a minimal standby and a scaled-down warm standby, to running in two places at once. Each recovers faster and costs more than the one before, so they are matched to service tiers, not applied everywhere.",
    },
    {
      title: "Backup design and protection",
      body: "Define what is backed up, how often, where copies are kept and who can delete them. Protected copies, such as immutable or separately credentialed backups, limit the damage from ransomware or an administrator's mistake, because replication alone copies deletion and corruption as well as good data.",
    },
    {
      title: "Runbooks and responsibilities",
      body: "Document decision points, access, escalation, restoration sequence and communications responsibilities. The runbook is written so that someone who did not build the system can follow it under pressure, and it says who declares a disaster and who tells customers.",
    },
    {
      title: "Network, identity and access planning",
      body: "Recovery fails when people cannot get in. We plan DNS, network routes, identity services, secrets and administrator access in the recovery location, and record which of them depend on the environment that has failed.",
    },
    {
      title: "Recovery exercises",
      body: "Plan and conduct agreed tests, capture actual recovery evidence and track corrective actions. Tests range from restoring one system to a full failover rehearsal, and are scheduled with the business so that nobody is surprised.",
    },
    {
      title: "Continuity planning and review",
      body: "Extend the plan beyond technology to people, premises, suppliers and communications: how essential work continues while systems are down. Plans are reviewed after material changes and at the interval agreed with service owners, and test results feed an improvement list with owners and dates.",
    },
  ],
  outcomes: [
    "Recovery objectives that reflect business priorities",
    "Documented dependencies and recovery responsibilities",
    "Test evidence and a tracked improvement plan",
    "Backups protected from deletion and corruption, and proven by restore",
    "A runbook that someone who did not build the system can follow",
    "A recovery approach matched to cost, not applied equally to everything",
  ],
  faqs: [
    {
      question: "What is the difference between disaster recovery and business continuity?",
      answer:
        "Disaster recovery focuses on restoring technology and data. Business continuity also covers people, processes, communications and alternate ways to deliver essential services during disruption. In practice the two plans share the same business impact analysis, and recovery of the systems is one step inside the wider plan for keeping the business running.",
    },
    {
      question: "How often should recovery be tested?",
      answer:
        "The cadence should reflect service criticality, change frequency and business requirements. At minimum, tests should be repeated after material architecture changes and at the interval agreed with service owners. Critical services are tested more often than minor ones, and every test, including a small restore, is recorded so that the evidence builds up over time.",
    },
    {
      question: "Can cloud replication replace backups?",
      answer:
        "No. Replication can copy corruption or deletion as well as good data. Recovery design normally combines protected backups with replication or alternate capacity where appropriate. Replication answers how quickly a service can return after a failure, and a protected backup answers how far back you can go when the data itself has been damaged.",
    },
    {
      question: "What are RTO and RPO?",
      answer:
        "The recovery time objective (RTO) is how long a service can be unavailable before the damage becomes unacceptable. The recovery point objective (RPO) is how much recent data you can afford to lose, measured in time. The business sets both for each service, and they decide the architecture and the cost.",
    },
    {
      question: "What are the common disaster recovery patterns in the cloud?",
      answer:
        "Four are widely used. Backup and restore is the cheapest and the slowest. Pilot light keeps data replicated and a minimal core ready to scale up. Warm standby runs a smaller working copy that can take traffic quickly. Multi-site active/active runs full capacity in two places and recovers fastest, at the highest cost. The major cloud platforms support the same patterns under different product names.",
    },
    {
      question: "Do we need a second region or a second provider?",
      answer:
        "Not for every service. A second region protects against a regional failure, but many outages come from human error, bad deployments or ransomware, which a protected backup and a tested runbook address at a lower cost. We match extra capacity to the services where the business case is clear and record the risk accepted for the rest.",
    },
    {
      question: "How much does a disaster recovery plan cost?",
      answer:
        "The cost depends mainly on the recovery targets rather than the number of servers, because a faster recovery needs capacity that is already running. We give a range once the business impact and objectives are agreed, and show the options side by side so that you can choose between speed and cost with the figures in front of you.",
    },
    {
      question: "Which compliance requirements does this support?",
      answer:
        "Frameworks ask for tested recovery in different words. ISO/IEC 27001:2022, for example, includes a control on ICT readiness for business continuity (Annex A 5.30). We produce the plan, test records and improvement log that an auditor may ask to see, but whether they satisfy a particular framework is a decision for you and your auditor.",
    },
    {
      question: "Do you test the plan with us?",
      answer:
        "Yes. Testing is part of the work, because a plan that has never been exercised is an assumption. We agree the test types and dates with you, from a single restore to a full failover rehearsal, record how long recovery actually took against the objective and track fixes to completion.",
    },
  ],
};

/** Every page whose search title changed, in site order: services, then the focused services, then the one blog post. */
export const refreshedPages: readonly RefreshedPage[] = [
  { kind: "service", page: "managed-it", seoTitle: "Managed IT Services in Chennai, India", body: managedIt },
  { kind: "service", page: "cybersecurity", seoTitle: "Cybersecurity Services in Chennai, India" },
  { kind: "service", page: "it-infrastructure", seoTitle: "IT Infrastructure Services in Chennai, India" },
  { kind: "service", page: "outsourcing-remote-support", seoTitle: "Remote IT Services & Dedicated Support, India" },
  { kind: "service", page: "cloud-datacenter", seoTitle: "Cloud & Datacenter Services in Chennai, India" },
  { kind: "service", page: "network-engineering", seoTitle: "Network Engineering Services in Chennai, India" },
  { kind: "service", page: "it-facility-management", seoTitle: "IT Facility Management in Chennai, India" },
  { kind: "service", page: "turnkey-projects", seoTitle: "Turnkey IT Infrastructure Projects in Chennai" },
  { kind: "service", page: "ai-automations", seoTitle: "AI Automation Services in Chennai, India" },
  { kind: "service", page: "application-development", seoTitle: "Custom Application Development in Chennai, India" },

  { kind: "subservice", page: "cybersecurity/vulnerability-assessment", seoTitle: "Vulnerability Assessment in Chennai, India", body: vulnerabilityAssessment },
  { kind: "subservice", page: "cybersecurity/penetration-testing", seoTitle: "Penetration Testing Services in Chennai, India", body: penetrationTesting },
  { kind: "subservice", page: "cybersecurity/threat-modeling", seoTitle: "Threat Modeling Services in Chennai, India" },
  { kind: "subservice", page: "cybersecurity/threat-analysis", seoTitle: "Threat Analysis Services in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/cloud-ai-data-services", seoTitle: "Cloud AI & Data Services in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/managed-cloud-support-msp", seoTitle: "Managed Cloud Support (MSP) in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/cloud-cost-optimization", seoTitle: "Cloud Cost Optimization in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/cloud-disaster-recovery-business-continuity", seoTitle: "Cloud Disaster Recovery in Chennai, India", body: cloudDisasterRecovery },
  { kind: "subservice", page: "cloud-datacenter/cloud-monitoring-management", seoTitle: "Cloud Monitoring & Management in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/cloud-application-hosting", seoTitle: "Cloud Application Hosting in Chennai, India" },
  { kind: "subservice", page: "cloud-datacenter/cloud-devops-automation", seoTitle: "Cloud DevOps & Automation in Chennai, India" },
  { kind: "subservice", page: "ai-automations/ai-chatbot-development", seoTitle: "AI Chatbot Development in Chennai, India" },
  { kind: "subservice", page: "ai-automations/ai-callers-development", seoTitle: "AI Callers Development in Chennai, India" },
  { kind: "subservice", page: "ai-automations/llm-development", seoTitle: "LLM Development Services in Chennai, India" },
  { kind: "subservice", page: "ai-automations/it-infrastructure-ai-automations", seoTitle: "IT Infrastructure AI Automation in Chennai" },
  { kind: "subservice", page: "application-development/web-application-development", seoTitle: "Web Application Development in Chennai, India" },
  { kind: "subservice", page: "application-development/website-development", seoTitle: "Website Development Services in Chennai, India" },
  { kind: "subservice", page: "application-development/mobile-application-development", seoTitle: "Mobile App Development in Chennai, India" },

  // 51 characters with the site name added made 61, one over what a search result shows.
  { kind: "blog", page: "website-web-app-or-mobile-app-scoping-checklist", seoTitle: "Website, web app or mobile app? Scoping checklist" },
];

// ── Applying the refresh to the seeded lists (the code fallback) ────────────

type PageShape = {
  summary: string;
  intro: string;
  deliverables: { title: string; body: string }[];
  outcomes: string[];
  faqs: { question: string; answer: string }[];
  seo: { title: string; description: string };
};

function refreshed<T extends PageShape>(item: T, page: RefreshedPage | undefined): T {
  if (!page) return item;
  return {
    ...item,
    ...(page.body ?? {}),
    seo: { ...item.seo, title: page.seoTitle },
  };
}

const pageFor = (kind: RefreshedPage["kind"], key: string) =>
  refreshedPages.find((page) => page.kind === kind && page.page === key);

const hybridAnswers: Record<string, string> = {
  "Where is Infeara based?":
    "Infeara operates from Chennai, Tamil Nadu, India, and has no public office address. Our hybrid service model combines remote IT management with onsite service when a task or project requires physical access.",
  "Do you work with clients outside Chennai?":
    "Yes. We serve organisations across India through a hybrid delivery model, combining remote management with onsite visits when the work requires physical access. Onsite arrangements are planned around the client location and agreed scope.",
  "Do you provide on-site support?":
    "Yes. Our service model is hybrid. We provide remote support where it is appropriate and arrange onsite service whenever a task needs physical access. Visits are planned with the client and recorded against the relevant asset history.",
};

/** Refresh FAQ copy for the code-only fallback without editing the original seed records. */
export function refreshFaqGroups(
  groups: readonly { title: string; intro: string; items: { question: string; answer: string }[] }[],
) {
  return groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      answer: hybridAnswers[item.question] ?? item.answer,
    })),
  }));
}

/** The seeded services with later SEO and delivery copy applied. Seed files stay unchanged. */
export function refreshServices<T extends PageShape & { slug: string }>(list: readonly T[]): T[] {
  return list.map((item) => {
    const copy = withManagedItLanding(
      withServicePageContent(refreshed(item, pageFor("service", item.slug)), "service", item.slug),
      item.slug,
    );
    if (item.slug !== "outsourcing-remote-support") return copy;
    return {
      ...copy,
      faqs: copy.faqs.map((faq) => ({
        ...faq,
        answer:
          faq.question === "Do you provide on-site support?"
            ? hybridAnswers["Do you provide on-site support?"]
            : faq.answer,
      })),
    };
  });
}

/** The seeded focused services with this wording applied. */
export function refreshSubservices<T extends PageShape & { parentSlug: string; slug: string }>(
  list: readonly T[],
): T[] {
  return list.map((item) => withServicePageContent(refreshed(item, pageFor("subservice", `${item.parentSlug}/${item.slug}`)), "subservice", `${item.parentSlug}/${item.slug}`));
}

/** The seeded blog posts with later factual copy applied, without mutating the seed array. */
export function refreshBlogPosts<
  T extends {
    slug: string;
    excerpt: string;
    seo: { title: string; description: string };
    body: { heading: string; paragraphs: string[] }[];
  },
>(list: readonly T[]): T[] {
  return list.map((post) => {
    const page = pageFor("blog", post.slug);
    const seo = page ? { ...post.seo, title: page.seoTitle } : post.seo;
    if (post.slug !== "top-10-managed-it-services-companies-in-chennai") {
      return page ? { ...post, seo } : post;
    }

    const body = post.body.map((section) => ({
      ...section,
      paragraphs: section.paragraphs.map((paragraph) => {
        if (
          !paragraph.startsWith("- **Location:**") &&
          paragraph.includes("Delivery is remote by default, with onsite attendance arranged where physical access is needed.")
        ) {
          return paragraph.replace(
            "Delivery is remote by default, with onsite attendance arranged where physical access is needed.",
            "Infeara uses a hybrid delivery model, combining remote management with onsite service when a task or project requires physical access.",
          );
        }
        if (paragraph.includes("Delivery is remote by default, with onsite attendance arranged where it is needed, for organisations in Chennai and across India.")) {
          return paragraph.replace(
            "Delivery is remote by default, with onsite attendance arranged where it is needed, for organisations in Chennai and across India.",
            "Infeara uses a hybrid delivery model, combining remote management with onsite service when a task or project requires physical access, for organisations in Chennai and across India.",
          );
        }
        if (paragraph.includes("This guide lists ten companies headquartered in Chennai that sell it.")) {
          return paragraph.replace(
            "This guide lists ten companies headquartered in Chennai that sell it.",
            "This guide lists ten companies with a headquarters or operating base in Chennai that sell it.",
          );
        }
        if (paragraph === "- **Chennai headquarters.** The company, or its owner in a public announcement, gives Chennai as its head office.") {
          return "- **Chennai headquarters or operating base.** The company identifies Chennai as its head office or operating base; a staffed support or delivery centre alone does not qualify. A virtual service-area business may have no public office address.";
        }
        if (paragraph.includes("The publisher of this guide: a small, technical company in Chennai")) {
          return "The publisher of this guide: a small, technical virtual company operating from Chennai, with no public office address and managed IT as its primary practice. It operates customers' infrastructure under an agreed service level, and starts each engagement with an assessment of the existing estate.";
        }
        if (paragraph.includes("- **Location:** Chennai, Tamil Nadu. Delivery is remote by default, with onsite attendance arranged where physical access is needed.")) {
          return "- **Location:** Chennai, Tamil Nadu (operating base; no public office address). Infeara uses hybrid delivery, combining remote management with onsite service when a task or project requires physical access. It serves organisations across India.";
        }
        return paragraph;
      }),
    }));

    const updatedExcerpt =
      "Ten managed IT services companies with a Chennai headquarters or operating base, chosen against five published criteria and listed alphabetically. A shortlist to check for yourself, not a ranking.";
    const updatedSeo = {
      ...seo,
      description:
        "Compare 10 managed IT providers with a Chennai headquarters or operating base, including services, locations and official websites. Listed A to Z.",
    };

    return { ...post, excerpt: updatedExcerpt, seo: updatedSeo, body: withGuideLanding(body) };
  });
}


/**
 * Second editorial pass: expand the remaining concise service pages with a distinct buyer
 * question, delivery boundaries and useful answer-engine FAQs. These records are applied to
 * Supabase by the guarded migration generator and to the code fallback by the refresh functions.
 */
export type ServicePageContentRefresh = {
  kind: "service" | "subservice";
  page: string;
  summary: string;
  intro: string;
  seoDescription: string;
  extraFaqs: { question: string; answer: string }[];
};

export const servicePageContentRefresh: ServicePageContentRefresh[] = [
  {
    kind: "service", page: "cybersecurity",
    summary: "Cybersecurity assessments, vulnerability remediation, endpoint and firewall controls, security monitoring and incident coordination for business environments.",
    intro: "Infeara helps organisations understand and reduce security exposure across the systems they depend on. We review the agreed environment, identify weaknesses and control gaps, prioritise work by exploitability and business impact, and define how incidents should be escalated. The scope can include vulnerability assessment, authorised penetration testing, endpoint and firewall configuration, security monitoring and hardening. Work begins with asset and access boundaries in writing; findings are recorded with evidence, owners and recommended actions. We operate from Chennai and work with organisations across India through remote delivery and onsite work when physical access is required. The result is a practical security work plan, not a claim that risk can be eliminated.",
    seoDescription: "Cybersecurity services for businesses: security assessments, vulnerability remediation, endpoint and firewall controls, monitoring and incident coordination.",
    extraFaqs: [
      { question: "Can you take over security tools already deployed in our business?", answer: "We can review and, where the platform and access model are supportable, help administer existing endpoint, firewall and monitoring tools. The assessment checks licensing, configuration, alert ownership, integration and the current operating process before responsibility is agreed. Tool ownership and vendor escalation remain explicit in the service scope." },
      { question: "Do you provide a security report with remediation priorities?", answer: "Yes. The agreed assessment produces a report that separates verified findings from observations, explains business impact and recommends corrective actions. Each action can be assigned an owner and priority. The report describes the systems and test boundaries covered; it does not claim that every vulnerability has been found." }
    ]
  },
  {
    kind: "service", page: "it-infrastructure",
    summary: "IT infrastructure engineering for Windows and Linux servers, identity, virtualisation, storage, backup, migration and operational handover.",
    intro: "Infeara designs, deploys and supports the infrastructure behind business applications and workplace services. The work can cover Windows Server and Linux administration, directory and identity services, virtualisation, storage, backup configuration and infrastructure modernisation. We start by documenting dependencies, capacity, access and recovery requirements, then agree the change window, acceptance checks and rollback approach before implementation. Existing environments can be assessed before a takeover or migration; a rebuild is not assumed. Chennai is our operating base, with remote engineering for organisations across India and onsite work where installation, cabling or hardware access makes it necessary. Handover includes the configuration record and operating notes needed by the team that will support the environment.",
    seoDescription: "IT infrastructure services covering server administration, Windows and Linux, Active Directory, virtualisation, storage, backup and migration.",
    extraFaqs: [
      { question: "Can you manage a mixed Windows, Linux and virtualisation environment?", answer: "We can assess and support a mixed environment where the operating systems, hypervisors, hardware and vendor dependencies are within the agreed technical scope. The onboarding record identifies versions, support status, access dependencies, backup arrangements and escalation contacts. Unsupported components are documented as risks with a proposed remediation path." },
      { question: "What documentation is included after an infrastructure project?", answer: "The handover is agreed during scoping and can include an asset and configuration record, network or dependency diagrams, backup and recovery notes, administrator access handover, change history and operating procedures. The exact documents depend on the systems changed and are listed in the project acceptance criteria." }
    ]
  },
  {
    kind: "service", page: "outsourcing-remote-support",
    summary: "Remote IT support and outsourced engineering capacity, with tiered escalation, administration and service responsibilities agreed in writing.",
    intro: "Infeara provides additional IT support capacity for organisations that need helpdesk response, remote administration or access to specialist engineering without assigning every task to a full-time internal hire. The engagement can operate alongside an existing IT team or take responsibility for a defined support scope. Before work starts, we agree supported users and systems, service hours, response targets, escalation contacts, access permissions and exclusions. Requests and incidents are recorded so that work can be followed from first contact through resolution or escalation. Delivery is remote by default; onsite attendance is planned when a task requires physical access. This model is intended to add accountable capacity, not obscure who owns the business's IT decisions.",
    seoDescription: "Outsourced IT support and remote administration with tiered helpdesk, engineering escalation, agreed coverage and documented ownership.",
    extraFaqs: [
      { question: "Can outsourced IT support work with our existing helpdesk?", answer: "Yes, provided the ticketing, access and escalation arrangements are agreed. We define which queue Infeara monitors, how incidents are prioritised, what information must be recorded and when an issue returns to your internal team or a third-party vendor. The operating model is documented before support begins." },
      { question: "How are support hours and response times agreed?", answer: "Coverage hours, priority definitions, response targets and escalation steps are set out in the service schedule. They are based on the supported estate and business impact rather than assumed to be round-the-clock. Any out-of-hours or onsite requirement is separately identified so that both sides understand the coverage." }
    ]
  },
  {
    kind: "service", page: "cloud-datacenter",
    summary: "Cloud and datacenter engineering for migration, hybrid environments, hosting, virtualisation, backup, recovery and ongoing operations.",
    intro: "Infeara helps organisations plan and operate cloud, hybrid and datacenter environments around workload requirements rather than a default platform choice. We assess application dependencies, identity, network connectivity, data location, availability, recovery objectives and operating costs before recommending a migration or hosting design. Delivery can include cloud landing-zone preparation, workload transition, virtualisation, storage, backup and recovery planning, with change windows and rollback positions agreed in advance. Existing environments can be reviewed without assuming that every workload should move to public cloud. We operate from Chennai and support organisations across India through remote engineering and onsite implementation where physical infrastructure is involved. Ongoing responsibilities and provider boundaries are documented at handover.",
    seoDescription: "Cloud and datacenter services for migration, hybrid cloud, hosting, virtualisation, backup, disaster recovery and managed operations.",
    extraFaqs: [
      { question: "Can you assess our current cloud and datacenter costs before recommending changes?", answer: "Yes. A review can examine available billing, resource utilisation, storage growth, network charges, licensing and workload requirements. Recommendations should account for performance, resilience, security and recovery as well as cost. Any proposed change is prioritised with its assumptions and operational risks; savings are not promised before the baseline is measured." },
      { question: "Will Infeara manage workloads after a cloud migration?", answer: "Ongoing administration and monitoring can be included when they are part of the agreed service scope. The handover defines responsibility for cloud accounts, identities, network controls, backups, patching, incidents, vendor cases and reporting. Migration completion alone does not automatically transfer operational ownership." }
    ]
  },
  {
    kind: "service", page: "network-engineering",
    summary: "Network design and engineering for LAN, WAN, routing, switching, wireless, firewall, VPN, segmentation and performance troubleshooting.",
    intro: "Infeara designs and troubleshoots the network paths that connect users, sites, applications and infrastructure. Engagements can include LAN and WAN architecture, routing and switching, wireless coverage, firewall policy, VPN connectivity, segmentation and performance analysis. We begin with the existing topology, device inventory, traffic flows and business requirements, then document the proposed design and the change sequence. Configuration changes are scheduled with an approval and rollback position; testing checks reachability, policy behaviour and the services that depend on the network. We work from Chennai with organisations across India, using remote analysis where access permits and onsite work for surveys, cabling or equipment changes. The handover records the implemented design and the operational owner.",
    seoDescription: "Network engineering for LAN, WAN, routing, switching, wireless, firewalls, VPN, segmentation and network performance.",
    extraFaqs: [
      { question: "Can you troubleshoot a slow network without replacing all the equipment?", answer: "A diagnosis should come before a hardware recommendation. We review topology, interface errors, utilisation, wireless conditions, routing, firewall processing and application paths to identify the bottleneck. If existing equipment is capable and supported, configuration or capacity changes may be sufficient; replacement is recommended only where evidence supports it." },
      { question: "Do you document firewall and network configuration changes?", answer: "The agreed change process records the request, approval, affected devices, implementation window, validation and rollback method. Network diagrams, relevant configuration records and rule purposes can be updated as part of the handover. Sensitive credentials are handled separately from general documentation." }
    ]
  },
  {
    kind: "service", page: "it-facility-management",
    summary: "IT facility and asset operations covering inventory, lifecycle records, preventive maintenance, onsite coordination and infrastructure upkeep.",
    intro: "Infeara helps organisations maintain an accurate view of the physical IT estate: what equipment they own or operate, where it is installed, who is responsible for it and what condition it is in. The scope can include asset discovery, tagging and register maintenance, warranty and lifecycle tracking, preventive maintenance schedules, datacenter coordination and onsite task management. We reconcile records against the equipment actually present and flag missing ownership, unsupported hardware and end-of-life risks. Maintenance activity and vendor visits are recorded against the relevant asset so that decisions are based on history rather than memory. From our Chennai operating base, we coordinate remote administration and onsite work across the agreed locations. Procurement, replacement and facilities responsibilities are defined separately.",
    seoDescription: "IT facility management for asset inventory, hardware lifecycle, preventive maintenance, datacenter coordination and onsite IT operations.",
    extraFaqs: [
      { question: "Can you create an IT asset register if our inventory is incomplete?", answer: "An engagement can start with discovery and reconciliation of the available records against equipment found at the agreed sites. The register can capture asset identifiers, location, assigned owner, warranty or support status and lifecycle notes where that information is available. Unknown or unverified fields are marked for confirmation rather than guessed." },
      { question: "Does IT facility management include hardware procurement and replacement?", answer: "Asset planning and replacement recommendations can be included, while purchasing and vendor commitments are handled only when explicitly agreed. The scope should state who approves specifications, purchase orders, delivery, installation, warranty claims and disposal. This keeps asset advice separate from financial approval and procurement authority." }
    ]
  },
  {
    kind: "service", page: "turnkey-projects",
    summary: "End-to-end IT infrastructure project delivery for site surveys, cabling, server rooms, network deployment, commissioning and handover.",
    intro: "Infeara delivers defined infrastructure projects where a business needs a new site, a server room, a network build-out or a coordinated technology installation. The project begins with a site survey and requirements record, followed by a design, bill of materials and delivery plan for approval. Implementation can cover structured cabling, racks, power and cooling coordination, network devices, servers and related configuration within the agreed scope. Testing and acceptance criteria are agreed before installation, and deviations are recorded through change control. We coordinate from Chennai and undertake onsite work at the project location when physical installation is required. Handover includes as-built records, test results, asset details and a clear support transition; civil, electrical and specialist works are included only when explicitly contracted.",
    seoDescription: "Turnkey IT infrastructure projects for site surveys, structured cabling, server rooms, network deployment, commissioning and handover.",
    extraFaqs: [
      { question: "What should be agreed before an IT infrastructure project starts?", answer: "The project brief should define the site and systems in scope, drawings or survey requirements, bill of materials, responsibilities, dependencies, access windows, safety requirements, acceptance tests, exclusions and change approval path. It should also identify who provides power, cooling, civil work, internet circuits and vendor support where those items are outside Infeara's scope." },
      { question: "What happens if site conditions differ from the approved design?", answer: "The team records the variance, assesses its effect on safety, cost, schedule and technical acceptance, and raises a change for approval before proceeding with the affected work. The approved design is not silently altered. The final as-built documentation reflects the installation that was actually accepted." }
    ]
  },
  {
    kind: "service", page: "ai-automations",
    summary: "AI-assisted workflow and process automation with approved data sources, integrations, validation, exception handling and human review.",
    intro: "Infeara helps teams identify repeatable work that can be simplified with workflow automation or AI assistance. We map the current process first, including the people, data sources, decisions, exceptions and systems involved. The design then separates deterministic rules from tasks where a language or machine-learning model may help, and defines permissions, validation, human approval and audit records. Possible use cases include document handling, internal knowledge retrieval, reporting and service operations, subject to data quality and integration access. We test normal and failure paths before release and document who owns the workflow afterwards. Our operating base is Chennai; projects can be delivered remotely across India, with onsite discovery where needed. Automation is introduced only where its risks and maintenance costs are understood.",
    seoDescription: "AI automation services for business workflows, document handling and reporting with integrations, validation and human oversight.",
    extraFaqs: [
      { question: "How do you decide whether a process should use AI or rules-based automation?", answer: "The process review looks at how consistent the inputs are, whether the decision can be expressed as explicit rules, the cost of an error and how exceptions are handled. Stable, deterministic steps are usually better handled by rules. AI assistance is considered where language, classification or variable content is involved, with evaluation and human review proportionate to the risk." },
      { question: "Who maintains an automation after it is deployed?", answer: "Ownership is agreed before release. The handover identifies the process owner, technical maintainer, connected accounts, model or service dependencies, monitoring, exception queue and change approval route. Ongoing maintenance can be contracted separately; a workflow should not be treated as self-maintaining once it is live." }
    ]
  },
  {
    kind: "service", page: "application-development",
    summary: "Custom application engineering for business portals, web applications, dashboards, APIs and integrations with tested releases and handover.",
    intro: "Infeara develops software for defined business workflows where off-the-shelf tools do not fit the operating requirement. We work through discovery, user roles, process rules, data ownership, integrations and acceptance criteria before selecting an architecture. Delivery can include browser-based applications, internal portals, dashboards, APIs and connections to existing business systems. Security, access control, validation, error handling, testing and deployment are considered throughout rather than added at the end. The release plan identifies environments, data migration, support responsibilities and rollback options. We operate from Chennai and work with organisations across India through remote collaboration and onsite workshops where useful. Source-code ownership, licences, hosting and ongoing maintenance are stated in the project agreement.",
    seoDescription: "Custom application development for business portals, web applications, dashboards and integrations with secure, tested releases.",
    extraFaqs: [
      { question: "How do you prevent a custom application project from expanding beyond scope?", answer: "The project starts with a written scope, prioritised requirements, acceptance criteria and a record of assumptions and exclusions. New requests are assessed for effort, dependencies, security and schedule, then approved through change control before they are added. This keeps the release objective visible and gives the client a clear decision on each change." },
      { question: "Can Infeara maintain an application after it has been launched?", answer: "Post-launch support can be included under a separate or continuing agreement. The support scope should identify application components, hosting and database responsibilities, monitoring, backup, security updates, incident priorities, supported hours and release approvals. A handover can also prepare the client's own team or another provider to maintain the code." }
    ]
  },

  { kind: "subservice", page: "ai-automations/ai-chatbot-development",
    summary: "AI chatbot engineering for customer support, internal knowledge and guided workflows using approved content and defined human escalation.",
    intro: "Infeara designs chatbots around the questions users are allowed to ask and the actions the system is allowed to take. We identify the audience, supported intents, approved knowledge sources and integrations, then define how the bot should respond when information is missing or a request falls outside scope. The implementation may use retrieval from approved documents, structured APIs or a managed language model, depending on the use case. Evaluation covers representative questions, unsupported requests, data access boundaries and escalation to a person. Deployment planning includes content ownership, update cadence, monitoring and handover. The goal is a useful, bounded assistant—not an unrestricted answer system.",
    seoDescription: "AI chatbot development for customer support and internal knowledge, with approved data, integrations, evaluation and human handoff.",
    extraFaqs: [
      { question: "How do you stop a chatbot from answering outside its approved scope?", answer: "The design defines supported topics, approved sources, refusal behaviour and the route to a human when confidence or source coverage is insufficient. Testing includes out-of-scope and adversarial questions, not only expected examples. Monitoring and content review continue after launch because source documents and user questions change." },
      { question: "Can chatbot conversations be connected to our CRM or ticketing system?", answer: "An integration is possible when the target system exposes a supported API and the client approves the data and actions involved. The design specifies which fields can be read or written, which user identity authorises an action, how failures are handled and what is recorded. High-impact actions can require staff confirmation." }
    ]
  },
  { kind: "subservice", page: "ai-automations/ai-callers-development",
    summary: "AI voice caller development for defined inbound and outbound workflows with disclosure, consent, opt-out and human transfer controls.",
    intro: "Infeara develops voice automation for specific call tasks such as appointment coordination, routine service updates or structured information collection. The project defines who may be contacted, the permitted purpose, consent and disclosure requirements, call hours, opt-out handling and when a person must take over. Conversation design accounts for interruptions, unclear speech, silence, wrong numbers and requests outside scope. Integrations with scheduling or service systems are limited to approved fields and actions. Before release, the call flow is tested and the escalation path is checked with the client. Telephony charges, recording rules, data retention and ongoing call monitoring are agreed separately so that automation remains transparent and accountable.",
    seoDescription: "AI voice caller development for defined business workflows with consent, disclosure, opt-out and human escalation controls.",
    extraFaqs: [
      { question: "Can an AI caller make unsolicited marketing calls?", answer: "Outbound calling must follow applicable consent, disclosure, do-not-call and telecom requirements. Infeara scopes voice automation for approved purposes and does not treat technical ability to dial a number as permission to contact it. The client is responsible for providing lawful contact permissions and approving the calling policy." },
      { question: "What happens when a person asks to speak to an employee?", answer: "The call flow should provide a clear transfer or callback route to an authorised staff member. Transfer conditions, available hours, fallback handling and the information passed to the employee are agreed during design. The system should not trap a caller in an automated loop when a human response is required." }
    ]
  },
  { kind: "subservice", page: "ai-automations/llm-development",
    summary: "LLM application engineering for retrieval, tool orchestration, evaluation and deployment controls aligned to business data and workflows.",
    intro: "Infeara helps teams turn a language-model use case into an application with measurable behaviour and clear operating boundaries. We assess whether a managed model, retrieval-augmented generation, tool calling or a smaller task-specific approach fits the requirement. Design covers approved data sources, access permissions, prompt and tool controls, evaluation questions, latency, cost and failure handling. Private information is exposed only through an authorised access path, and outputs that influence consequential decisions can be routed for human review. We test quality against representative tasks before release and define how model, prompt and source changes are evaluated later. The deliverable is an operated application pattern, not simply a model endpoint.",
    seoDescription: "LLM development for retrieval-augmented generation, tool orchestration, evaluation and controlled business application deployment.",
    extraFaqs: [
      { question: "When is retrieval-augmented generation preferable to model fine-tuning?", answer: "Retrieval is often suitable when answers must use current or private reference material that changes over time and access must follow document permissions. Fine-tuning may be considered for repeatable behaviour or specialised formats when an evaluation shows it is appropriate. The decision depends on the task, data rights, update frequency, quality and operating cost." },
      { question: "How do you reduce hallucinations in an LLM application?", answer: "Controls can include retrieval from approved sources, source-aware response formats, constrained tools, explicit refusal rules, evaluation sets and human review for higher-risk outputs. These measures reduce known failure modes but cannot make every generated answer correct. The application should make uncertainty visible and provide a route to verify important information." }
    ]
  },
  { kind: "subservice", page: "ai-automations/it-infrastructure-ai-automations",
    summary: "AI-assisted IT operations workflows for incident context, runbook lookup and approved remediation with engineer approval and audit records.",
    intro: "Infeara applies automation to infrastructure operations where it can reduce manual investigation without weakening change control. A discovery session maps monitoring signals, ticket fields, runbooks, access permissions and recurring incident types. The design may summarise alerts, gather related asset information, suggest a runbook or prepare a remediation action for an engineer to approve. Actions that affect production are limited by explicit allow-lists, approval steps, rollback and audit logging. We test false alerts, incomplete context, unavailable tools and permission failures before enabling a workflow. The client retains control of production authority, and the system records what was suggested, approved, executed and verified.",
    seoDescription: "AI-assisted IT operations automation for incident triage, runbook lookup and approved remediation with audit controls.",
    extraFaqs: [
      { question: "Can AI automatically restart servers or change firewall rules?", answer: "Only if the client explicitly approves a narrowly defined action and its conditions, permissions, maintenance window and rollback method. The safer default is to gather evidence and recommend an action for an engineer to approve. Broad or unrestricted production permissions are not an acceptable starting point." },
      { question: "What systems can infrastructure automation connect to?", answer: "Connections depend on supported APIs, available permissions and the client's security review. Common integration candidates include monitoring, ticketing, asset inventory, identity and approved orchestration tools. Each integration is scoped to the minimum data and actions needed, with credentials stored and rotated through an agreed secure process." }
    ]
  },
  { kind: "subservice", page: "application-development/web-application-development",
    summary: "Web application development for browser-based products, internal portals and workflow tools with secure integrations and tested releases.",
    intro: "Infeara builds browser-based applications for workflows that need more than a brochure website or a standard form. We define user roles, business rules, data relationships, integration points and acceptance criteria before selecting the application architecture. The work can include responsive interfaces, authentication, role-based access, APIs, database design, reporting and connections to existing systems. Testing covers permissions, validation, error states and representative user journeys. Release planning addresses environments, data migration, monitoring, backups and rollback. The handover clarifies source-code ownership, third-party licences, hosting responsibilities and the support model so the application can be maintained after launch.",
    seoDescription: "Web application development for portals and workflow systems, including secure interfaces, APIs, databases, testing and deployment.",
    extraFaqs: [
      { question: "How is a web application different from a business website?", answer: "A business website mainly publishes information and guides visitors to an enquiry or transaction. A web application supports authenticated users, data, workflows and actions such as approvals, reporting or account management. The distinction affects security, architecture, testing and ongoing support, so it should be established during discovery." },
      { question: "Can you integrate a web application with an existing ERP or CRM?", answer: "Integration can be scoped when the existing platform provides a supported API, export or other approved interface. The design defines data ownership, authentication, field mapping, synchronisation frequency, error handling and reconciliation. Access to production data is limited to what the integration requires." }
    ]
  },
  { kind: "subservice", page: "application-development/website-development",
    summary: "Business website design and development with responsive layouts, structured content, accessibility, search fundamentals and CMS handover.",
    intro: "Infeara develops business websites that explain services clearly and make it straightforward for visitors to take the next step. We begin with audience, page intent, navigation and content requirements, then design responsive templates and a publishing structure that the organisation can maintain. Implementation considers page speed, accessibility, metadata, canonical URLs, redirects and analytics readiness. Content migration is planned so that useful existing URLs and search signals are not discarded without review. Before launch, forms, mobile layouts, indexability and key page journeys are checked. The handover identifies who can publish, how changes are reviewed and how backups and updates are managed.",
    seoDescription: "Website development for businesses, including responsive design, CMS content structure, accessibility, technical SEO and launch support.",
    extraFaqs: [
      { question: "Will a website redesign affect our existing Google rankings?", answer: "A redesign can affect search visibility if URLs, content, internal links, metadata or crawl behaviour change. The project should inventory current URLs, preserve useful pages, map necessary redirects, retain relevant content and test the new site before launch. Search performance can still fluctuate after a migration, so indexation and query data should be monitored." },
      { question: "Can our team publish and update pages without a developer?", answer: "The CMS and editorial permissions can be designed so authorised staff can update approved content fields and publish through a review workflow. The handover should cover page templates, metadata fields, image alt text, redirects and rollback for accidental edits. The exact level of editing depends on the CMS architecture." }
    ]
  },
  { kind: "subservice", page: "application-development/mobile-application-development",
    summary: "Mobile application development for iOS, Android and cross-platform products with API integration, device testing and release planning.",
    intro: "Infeara engineers mobile applications around the tasks users need to complete on their devices. Discovery covers user journeys, platform requirements, authentication, notifications, connectivity, offline behaviour and the data the application must access. We select native or cross-platform implementation based on device features, performance and maintenance needs. Backend APIs and integrations are designed with authentication, authorisation and error handling, while testing covers representative screen sizes, operating-system versions and network conditions. Release planning includes signing, store requirements, privacy disclosures, staged rollout and support ownership. App-store approval and third-party platform policies remain subject to the relevant provider's review.",
    seoDescription: "Mobile app development for iOS and Android with secure APIs, device testing, release planning and ongoing support options.",
    extraFaqs: [
      { question: "Can the mobile application support offline work?", answer: "Offline capability can be designed for workflows where local data storage and later synchronisation are appropriate. The scope must define which data is cached, how it is encrypted, how conflicts are resolved and what happens when a user loses access. Not every transaction is safe to complete offline, so this is decided per workflow." },
      { question: "Does mobile app development include app-store submission?", answer: "Release preparation can include application packaging, signing, store metadata and submission support when the client provides the required developer accounts and approvals. App-store acceptance is decided by Apple or Google and remains outside the development team's control. Account ownership and ongoing release permissions should remain clear at handover." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/cloud-ai-data-services",
    summary: "Cloud data and AI workload engineering for governed data pipelines, analytics and operationally managed AI services.",
    intro: "Infeara helps organisations prepare cloud data for reporting, analytics and AI use cases. We begin by identifying source systems, data owners, quality issues, access rules and the business question the platform must answer. Architecture then covers ingestion, transformation, storage, cataloguing, retention and the controls needed to protect sensitive information. Analytics or AI workloads are introduced only where data quality and evaluation criteria are understood. The operating model defines pipeline monitoring, failure handling, cost visibility, access reviews and change ownership. The work can integrate with existing cloud services and business systems where approved interfaces are available; platform selection follows requirements rather than a fixed vendor preference.",
    seoDescription: "Cloud data engineering, analytics and AI workload services with governed pipelines, access controls and operational monitoring.",
    extraFaqs: [
      { question: "How do you check whether our data is ready for AI or analytics?", answer: "A readiness review examines source ownership, completeness, consistency, duplication, access rights, retention and whether the available data represents the intended business process. It also identifies sensitive fields and quality checks needed before use. The outcome is a gap list and a staged plan, not an assumption that all existing data is suitable." },
      { question: "Can you build data pipelines across multiple business systems?", answer: "Pipelines can connect systems that expose supported APIs, database access or approved file exchange. The design records source and destination ownership, transformation rules, scheduling, reconciliation, error handling and credentials. Data movement is limited to the fields and purposes authorised by the client." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/managed-cloud-support-msp",
    summary: "Managed cloud operations for agreed subscriptions and workloads, including administration, monitoring, incident coordination and reporting.",
    intro: "Infeara provides ongoing operational support for cloud environments after deployment or transition. Onboarding identifies the subscriptions, accounts, workloads, network and identity controls, backup arrangements and vendor relationships included in the service. We then agree monitoring coverage, incident priorities, access permissions, change approvals, maintenance windows and escalation routes. Administration and service reviews are recorded so the client can see what changed and which risks remain open. The support model can work with an environment built by another provider if its documentation and access are sufficient for a safe handover. Platform charges, third-party licences and out-of-hours coverage are treated separately from the managed service fee.",
    seoDescription: "Managed cloud support for administration, monitoring, incident coordination, security hygiene and service reporting under agreed scope.",
    extraFaqs: [
      { question: "Can you take over a cloud environment built by another provider?", answer: "A takeover begins with a review of account ownership, privileged access, architecture, billing, backups, monitoring, security controls and open incidents. Any gaps are documented and prioritised before operational responsibility transfers. The handover date and exclusions are agreed in writing; access is not assumed to be complete merely because credentials were supplied." },
      { question: "Are cloud provider charges included in managed cloud support?", answer: "Cloud consumption, software licences, marketplace purchases and third-party support charges are separate from Infeara's service fee unless a written commercial agreement states otherwise. The service review can report on usage and billing signals, but the account owner and payment responsibility remain explicit." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/cloud-cost-optimization",
    summary: "Cloud cost optimisation through billing analysis, utilisation review, workload right-sizing and governance with performance safeguards.",
    intro: "Infeara reviews cloud expenditure in the context of the workloads it supports. The assessment examines billing categories, resource utilisation, storage growth, network transfer, commitments, licences and the availability or recovery requirements that constrain change. Recommendations are prioritised by expected effect, implementation effort and operational risk, with a baseline recorded before action. Options may include right-sizing, scheduling non-production resources, storage lifecycle policies, commitment review or better allocation tags. Changes are made only after the service owner approves their effect on performance and resilience. The objective is transparent cost governance and informed trade-offs; a fixed savings percentage is not promised before usage is measured.",
    seoDescription: "Cloud cost optimisation through billing analysis, utilisation reviews, right-sizing, budget controls and governance safeguards.",
    extraFaqs: [
      { question: "Can cloud costs be reduced without affecting application performance?", answer: "Some waste can be removed safely, but every change must be checked against workload behaviour, availability and recovery requirements. We compare utilisation and demand patterns, identify low-risk actions and recommend testing before production changes. Where capacity is needed for resilience or peak demand, the cost should be treated as an intentional business requirement." },
      { question: "What access is needed for a cloud cost review?", answer: "The review normally needs read-only billing and usage information, resource inventory and enough workload context to interpret the data. Administrative permissions are not required for an initial assessment. Any implementation access is requested separately, scoped to the approved change and removed or reviewed according to the agreed access process." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/cloud-monitoring-management",
    summary: "Cloud monitoring and management for resource health, application signals, logs, actionable alerts and operational response ownership.",
    intro: "Infeara configures cloud monitoring around the services and business processes that matter, not around the number of dashboards available. We identify critical workloads, dependencies, health indicators, logs, alert thresholds and the people responsible for responding. The design separates actionable incidents from informational noise and defines how alerts enter the support or escalation process. Monitoring coverage is checked as infrastructure changes, and access to telemetry is governed by the client's security requirements. Reporting can show availability signals, recurring events, capacity trends and unresolved risks. Monitoring hours and response commitments are stated in the service schedule; visibility alone is not represented as 24-hour incident response.",
    seoDescription: "Cloud monitoring services for resource health, logs, performance, actionable alerts, capacity and operational reviews.",
    extraFaqs: [
      { question: "What is the difference between cloud monitoring and managed cloud support?", answer: "Monitoring collects and interprets health, performance and security signals. Managed cloud support adds operational ownership such as administration, incident coordination, change control and service reporting. Monitoring can be a standalone scope, but the alert recipient and response responsibility must still be defined." },
      { question: "Can monitoring cover application performance as well as cloud resources?", answer: "It can include application-level indicators when the application exposes suitable metrics, logs or health endpoints and the client authorises access. The monitoring plan maps user-facing symptoms to infrastructure dependencies so that alerts have context. Instrumentation changes and application code work are scoped separately where required." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/cloud-application-hosting",
    summary: "Cloud application hosting for business workloads with dependency assessment, controlled deployment, security, backup and operations.",
    intro: "Infeara plans hosting around the application's architecture, data and operating requirements. We review runtime and database dependencies, connectivity, identity, storage, performance, availability, backup and recovery needs before choosing an environment. Deployment covers the agreed infrastructure and configuration, with secrets, network access, monitoring and release procedures handled as part of the design. Existing applications can be assessed for migration, including compatibility and downtime constraints. The handover identifies who patches the host, maintains the application, manages the database, responds to incidents and pays cloud provider charges. Application development and ongoing code maintenance are separate unless included in the agreed scope.",
    seoDescription: "Cloud application hosting with workload assessment, secure deployment, backup, monitoring, migration and defined operations.",
    extraFaqs: [
      { question: "Can you host an application developed by another company?", answer: "An existing application can be assessed for hosting if its source or deployment package, dependencies, licence terms and support information are available. The review identifies compatibility, security and recovery gaps before a move is planned. The original developer may still be needed for code defects or application changes." },
      { question: "Does cloud hosting include database backups and application support?", answer: "Backup and application support are included only when they are listed in the hosting scope. The service schedule should state backup frequency, retention, restore testing, database administration, application monitoring and who handles code-level defects. A hosting environment does not automatically include responsibility for every layer of the application." }
    ]
  },
  { kind: "subservice", page: "cloud-datacenter/cloud-devops-automation",
    summary: "Cloud DevOps engineering for infrastructure as code, build and release pipelines, security checks, approvals and rollback.",
    intro: "Infeara improves cloud delivery by making infrastructure and application changes repeatable and reviewable. We assess the current build and release process, identify manual steps and failure points, then select suitable pipeline and infrastructure-as-code practices. The design includes source control, environment separation, secrets handling, automated tests, security checks, approvals and deployment verification. Production changes retain an explicit release owner and rollback method. We start with a narrow workflow and expand after the team can operate it reliably. Tool selection depends on the client's repository, cloud platform and skills; adopting a large CI/CD platform is not a prerequisite for improving release control.",
    seoDescription: "Cloud DevOps automation for infrastructure as code, CI/CD pipelines, security validation, approvals and deployment rollback.",
    extraFaqs: [
      { question: "Can a deployment pipeline include manual approval before production?", answer: "Yes. Approval gates can be placed before production or other sensitive environments, with the approver, change reference and deployment artefact recorded. Automated tests and checks provide evidence, while the authorised owner retains the release decision. Emergency procedures should be defined separately rather than bypassing the normal controls without a record." },
      { question: "What happens when an automated deployment fails?", answer: "The pipeline should stop promotion, preserve logs and report which step failed. The rollback or recovery action depends on the type of change and must be tested before the pipeline is trusted with production. Database changes and irreversible data operations need special handling because reverting application code alone may not restore the previous state." }
    ]
  },
  { kind: "subservice", page: "cybersecurity/threat-modeling",
    summary: "Threat modelling for application and infrastructure architecture, mapping assets, trust boundaries, attack scenarios and proportionate controls.",
    intro: "Infeara facilitates threat modelling before a new system, integration or major change becomes expensive to secure. We work with product, engineering and operations stakeholders to map important assets, data flows, trust boundaries, entry points and external dependencies. Plausible misuse and attack scenarios are then prioritised by impact and likelihood, with mitigations connected to the architecture and delivery backlog. The exercise can use diagrams and structured techniques appropriate to the system; it does not require a finished product. Findings are recorded with assumptions, owners and decisions so the model can be revisited when the architecture changes. Threat modelling complements testing and monitoring; it does not replace them.",
    seoDescription: "Threat modelling services for applications and infrastructure, covering data flows, trust boundaries, attack scenarios and controls.",
    extraFaqs: [
      { question: "Who needs to participate in a threat modelling workshop?", answer: "The most useful group includes someone who understands the business process, the system architect or developer, infrastructure or cloud operations and a security representative. Product owners help rank impact, while engineers validate whether proposed controls fit the design. The exact participants depend on the system and the decisions the workshop must support." },
      { question: "Does threat modelling replace penetration testing?", answer: "No. Threat modelling identifies plausible threats and design weaknesses before or during implementation. Penetration testing evaluates selected running systems under an authorised scope. The two activities answer different questions and can be used together, with threat modelling helping define what should receive focused testing." }
    ]
  },
  { kind: "subservice", page: "cybersecurity/threat-analysis",
    summary: "Threat analysis for security alerts and indicators, correlating available evidence with asset context, urgency and response actions.",
    intro: "Infeara helps security and IT teams determine what an alert means for their own environment. We review the available event, indicator, asset and exposure information, distinguish confirmed observations from assumptions and assess potential business impact. The output is a prioritised triage note with recommended investigation, containment or escalation steps. Analysis can use evidence from the client's existing endpoint, firewall, identity and monitoring tools where access is approved. It is not a substitute for a full incident response retainer or continuous SOC coverage unless those services are separately contracted. The scope states what evidence is available, what remains unknown and who is authorised to take action.",
    seoDescription: "Threat analysis services for security alerts, indicators and suspicious activity with contextual triage and response guidance.",
    extraFaqs: [
      { question: "What information is needed to investigate a security alert?", answer: "Useful evidence may include the alert details, timestamps, affected asset and user, relevant endpoint or firewall events, identity activity and recent changes. The required data depends on the suspected activity. Access is limited to approved sources, and gaps or clock inconsistencies are recorded because they can affect the confidence of the analysis." },
      { question: "Can threat analysis confirm whether a security incident has occurred?", answer: "It can assess the evidence available and state whether activity is confirmed, suspected or unsubstantiated within the agreed scope. A definitive conclusion may require additional logs, endpoint collection or specialist forensics. The report should distinguish observed facts from hypotheses and identify the next evidence needed to resolve uncertainty." }
    ]
  }
];


/** Apply the second editorial pass to the matching code fallback without changing seed records. */
function withServicePageContent<T extends {
  summary: string;
  intro: string;
  faqs: { question: string; answer: string }[];
  seo: { title: string; description: string };
}>(item: T, kind: "service" | "subservice", key: string): T {
  const page = servicePageContentRefresh.find((entry) => entry.kind === kind && entry.page === key);
  if (!page) return item;
  return {
    ...item,
    summary: page.summary,
    intro: page.intro,
    seo: { ...item.seo, description: page.seoDescription },
    faqs: [...item.faqs, ...page.extraFaqs],
  };
}

const contentRefreshByPage = new Map(
  servicePageContentRefresh.map((page) => [`${page.kind}:${page.page}`, page]),
);
for (const page of refreshedPages) {
  if (page.kind === "blog") continue;
  const content = contentRefreshByPage.get(`${page.kind}:${page.page}`);
  if (content) Object.assign(page, {
    summary: content.summary,
    intro: content.intro,
    seoDescription: content.seoDescription,
    extraFaqs: content.extraFaqs,
  });
}

// ── Third pass, 8 December 2026: the managed IT page and the Chennai guide ──────────────────────
//
// An SEO review asked for the managed IT page to be the commercial landing page for "managed IT
// services in Chennai", and for the Chennai guide to stay informational and point to it. The new
// sections of the page (scope, delivery from Chennai, industries, support) are built in code
// (lib/content/managed-it.ts, components/site/ManagedItSections.tsx). What lives in the database
// changes in three small places, each written here as "from" and "to":
//
//   * the page's search description now says where the company is and who it serves;
//   * one question, "Where is managed IT delivered from?", is asked the way people search for it;
//   * the last section of the guide stops restating the service (the page does that) and links to it
//     from inside a sentence.
//
// The "from" values are what the live database held on 8 December 2026; the migration
// (scripts/generate-managed-it-landing-migration.mjs) changes a row only while it still holds them,
// so a page or guide an editor has changed in the admin is left as the editor wrote it. The earlier
// lists above are not touched: the migration generated from them has already run.

export const managedItLanding = {
  service: {
    slug: "managed-it",
    seoDescription: {
      from: "Managed IT services from Infeara Technologies: monitoring, patching, backup verification, incident response and monthly reporting under agreed service levels.",
      to: "Managed IT services in Chennai and across India: monitoring, patching, backup checks, incident response and monthly reports under written service levels.",
    },
    faq: {
      from: {
        question: "Where is managed IT delivered from?",
        answer:
          "Infeara operates from Chennai, Tamil Nadu. Our hybrid managed IT model combines remote monitoring, administration and support with onsite service whenever a task requires physical access, such as hardware replacement or cabling. Onsite work is planned around the client location and the agreed scope.",
      },
      to: {
        question: "Do you provide managed IT services in Chennai?",
        answer:
          "Yes. Infeara operates from Chennai, Tamil Nadu, and provides managed IT to organisations in Chennai and across India. Our hybrid model combines remote monitoring, administration and support with onsite service whenever a task requires physical access, such as hardware replacement or cabling. Infeara is a virtual company with no public office address, so meetings take place online or at your site, and onsite work is planned around the client location and the agreed scope.",
      },
    },
  },
  blog: {
    slug: "top-10-managed-it-services-companies-in-chennai",
    heading: "Talk to Infeara about managed IT",
    from: [
      "If you would like to talk about managed IT for your organisation, Infeara offers it as its primary practice: monitoring, patching, backup and recovery verification, incident response and monthly reporting, under service levels agreed in writing.",
      "Work starts with an assessment of what you already run, and nothing is changed during the assessment. Infeara uses a hybrid delivery model, combining remote management with onsite service when a task or project requires physical access, for organisations in Chennai and across India.",
      "- [Read about Infeara's managed IT services](/services/managed-it)",
      "- [Send an enquiry to Infeara](/contact)",
      "This section is the publisher's own service enquiry. It is separate from the list above, which was made by the criteria in the second section.",
    ],
    to: [
      "Infeara publishes this guide and also provides managed IT. What its service covers and leaves out, how support works and how the work is delivered from Chennai are set out on its [managed IT services](/services/managed-it) page. Judge Infeara from that page, as you would judge any provider from its own site.",
      "To ask about managed IT for your organisation, [send an enquiry to Infeara](/contact).",
      "This section is the publisher's own service enquiry. It is separate from the list above, which was made by the criteria in the second section.",
    ],
  },
} as const;

/** The managed IT page's search description and one question, where they still read as they did. */
function withManagedItLanding<T extends { faqs: { question: string; answer: string }[]; seo: { title: string; description: string } }>(
  item: T,
  slug: string,
): T {
  if (slug !== managedItLanding.service.slug) return item;
  const { seoDescription, faq } = managedItLanding.service;
  return {
    ...item,
    seo: item.seo.description === seoDescription.from ? { ...item.seo, description: seoDescription.to } : item.seo,
    faqs: item.faqs.map((entry) =>
      entry.question === faq.from.question && entry.answer === faq.from.answer ? { ...faq.to } : entry,
    ),
  };
}

/** The guide's last section, while it still reads as it did. */
function withGuideLanding<S extends { heading: string; paragraphs: string[] }>(sections: S[]): S[] {
  const { heading, from, to } = managedItLanding.blog;
  return sections.map((section) =>
    section.heading === heading &&
    section.paragraphs.length === from.length &&
    section.paragraphs.every((line, index) => line === from[index])
      ? { ...section, paragraphs: [...to] }
      : section,
  );
}
