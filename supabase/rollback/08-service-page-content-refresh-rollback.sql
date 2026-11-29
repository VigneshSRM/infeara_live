-- Rollback for 20261129210000_service_page_content_refresh.sql.
-- Restores the original seeded summary, introduction and search description for each page
-- only if those fields still match this refresh. Removes only the 48 FAQs added by this change;
-- other FAQ edits are retained. Review and run manually if rollback is required.

do $$
declare
  audit_services boolean;
  audit_sub_services boolean;
  changed integer;
  skipped text[] := '{}';
begin
  audit_services := to_regclass('public.services') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.services'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
);
  audit_sub_services := to_regclass('public.sub_services') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.sub_services'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
);
  if audit_services then alter table public.services disable trigger c_audit; end if;
  if audit_sub_services then alter table public.sub_services disable trigger c_audit; end if;

  -- Restore /services/cybersecurity only if it still contains this refresh.
  update public.services
    set summary = 'Four focused services for assessing vulnerabilities, testing defenses, modeling threats and analyzing suspicious activity.',
        intro = 'Cybersecurity brings together preventive assessment and practical response. Select a focused service for vulnerability assessment, penetration testing, threat modeling or threat analysis; each engagement is scoped to the environment and produces prioritized actions.',
        seo_description = 'Cybersecurity services for vulnerability assessment, penetration testing, threat modeling and threat analysis across business IT environments.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you take over security tools already deployed in our business?', 'Do you provide a security report with remediation priorities?']::text[]))
        ), '[]'::jsonb)
    where slug = 'cybersecurity'
      and summary = 'Cybersecurity assessments, vulnerability remediation, endpoint and firewall controls, security monitoring and incident coordination for business environments.'
      and intro = 'Infeara helps organisations understand and reduce security exposure across the systems they depend on. We review the agreed environment, identify weaknesses and control gaps, prioritise work by exploitability and business impact, and define how incidents should be escalated. The scope can include vulnerability assessment, authorised penetration testing, endpoint and firewall configuration, security monitoring and hardening. Work begins with asset and access boundaries in writing; findings are recorded with evidence, owners and recommended actions. We operate from Chennai and work with organisations across India through remote delivery and onsite work when physical access is required. The result is a practical security work plan, not a claim that risk can be eliminated.'
      and seo_description = 'Cybersecurity services for businesses: security assessments, vulnerability remediation, endpoint and firewall controls, monitoring and incident coordination.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cybersecurity (no longer matches the refresh)'); end if;

  -- Restore /services/it-infrastructure only if it still contains this refresh.
  update public.services
    set summary = 'The core practice for operating and improving business IT, delivered through managed IT, facility management, remote support, network engineering and infrastructure modernisation.',
        intro = 'IT Infrastructure brings together the services that keep a business technology estate running and ready to change. Choose a focused service below for managed operations, facility management, remote support or network engineering; the core team coordinates them to one operating standard.',
        seo_description = 'Managed IT services, facility management, remote support, network engineering and infrastructure modernisation from one core practice.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you manage a mixed Windows, Linux and virtualisation environment?', 'What documentation is included after an infrastructure project?']::text[]))
        ), '[]'::jsonb)
    where slug = 'it-infrastructure'
      and summary = 'IT infrastructure engineering for Windows and Linux servers, identity, virtualisation, storage, backup, migration and operational handover.'
      and intro = 'Infeara designs, deploys and supports the infrastructure behind business applications and workplace services. The work can cover Windows Server and Linux administration, directory and identity services, virtualisation, storage, backup configuration and infrastructure modernisation. We start by documenting dependencies, capacity, access and recovery requirements, then agree the change window, acceptance checks and rollback approach before implementation. Existing environments can be assessed before a takeover or migration; a rebuild is not assumed. Chennai is our operating base, with remote engineering for organisations across India and onsite work where installation, cabling or hardware access makes it necessary. Handover includes the configuration record and operating notes needed by the team that will support the environment.'
      and seo_description = 'IT infrastructure services covering server administration, Windows and Linux, Active Directory, virtualisation, storage, backup and migration.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/it-infrastructure (no longer matches the refresh)'); end if;

  -- Restore /services/outsourcing-remote-support only if it still contains this refresh.
  update public.services
    set summary = 'Remote administration, tiered helpdesk coverage and dedicated engineers, from first-line response to senior engineering.',
        intro = 'Remote IT services provide capacity and continuity when an internal team is small, overloaded or between hires. We combine remote administration, tiered helpdesk cover and dedicated engineer capacity, with responsibilities and decision rights agreed up front.',
        seo_description = 'Remote IT administration, tiered helpdesk and dedicated engineering capacity from Infeara Technologies.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can outsourced IT support work with our existing helpdesk?', 'How are support hours and response times agreed?']::text[]))
        ), '[]'::jsonb)
    where slug = 'outsourcing-remote-support'
      and summary = 'Remote IT support and outsourced engineering capacity, with tiered escalation, administration and service responsibilities agreed in writing.'
      and intro = 'Infeara provides additional IT support capacity for organisations that need helpdesk response, remote administration or access to specialist engineering without assigning every task to a full-time internal hire. The engagement can operate alongside an existing IT team or take responsibility for a defined support scope. Before work starts, we agree supported users and systems, service hours, response targets, escalation contacts, access permissions and exclusions. Requests and incidents are recorded so that work can be followed from first contact through resolution or escalation. Delivery is remote by default; onsite attendance is planned when a task requires physical access. This model is intended to add accountable capacity, not obscure who owns the business''s IT decisions.'
      and seo_description = 'Outsourced IT support and remote administration with tiered helpdesk, engineering escalation, agreed coverage and documented ownership.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/outsourcing-remote-support (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter only if it still contains this refresh.
  update public.services
    set summary = 'Cloud AI and data, managed support, cost optimization, monitoring, application hosting, DevOps automation and tested recovery.',
        intro = 'Cloud decisions are infrastructure decisions with a time horizon. We plan migrations with a rollback position, run hybrid and private environments where that is the better answer, and connect cloud AI and data, managed operations, cost optimization, monitoring, hosting, DevOps and recovery to a clear operating model.',
        seo_description = 'Cloud AI and data services, managed cloud support, cost optimization, monitoring, application hosting, DevOps automation and tested disaster recovery.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you assess our current cloud and datacenter costs before recommending changes?', 'Will Infeara manage workloads after a cloud migration?']::text[]))
        ), '[]'::jsonb)
    where slug = 'cloud-datacenter'
      and summary = 'Cloud and datacenter engineering for migration, hybrid environments, hosting, virtualisation, backup, recovery and ongoing operations.'
      and intro = 'Infeara helps organisations plan and operate cloud, hybrid and datacenter environments around workload requirements rather than a default platform choice. We assess application dependencies, identity, network connectivity, data location, availability, recovery objectives and operating costs before recommending a migration or hosting design. Delivery can include cloud landing-zone preparation, workload transition, virtualisation, storage, backup and recovery planning, with change windows and rollback positions agreed in advance. Existing environments can be reviewed without assuming that every workload should move to public cloud. We operate from Chennai and support organisations across India through remote engineering and onsite implementation where physical infrastructure is involved. Ongoing responsibilities and provider boundaries are documented at handover.'
      and seo_description = 'Cloud and datacenter services for migration, hybrid cloud, hosting, virtualisation, backup, disaster recovery and managed operations.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter (no longer matches the refresh)'); end if;

  -- Restore /services/network-engineering only if it still contains this refresh.
  update public.services
    set summary = 'LAN and WAN architecture, routing and switching, firewalls, VPN, wireless and performance troubleshooting.',
        intro = 'Most infrastructure problems present as network problems until someone maps the path. We design and implement network architecture, document what was built, and troubleshoot performance with evidence rather than guesswork.',
        seo_description = 'Network architecture, LAN and WAN implementation, routing, switching, firewall configuration, VPN and wireless infrastructure.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you troubleshoot a slow network without replacing all the equipment?', 'Do you document firewall and network configuration changes?']::text[]))
        ), '[]'::jsonb)
    where slug = 'network-engineering'
      and summary = 'Network design and engineering for LAN, WAN, routing, switching, wireless, firewall, VPN, segmentation and performance troubleshooting.'
      and intro = 'Infeara designs and troubleshoots the network paths that connect users, sites, applications and infrastructure. Engagements can include LAN and WAN architecture, routing and switching, wireless coverage, firewall policy, VPN connectivity, segmentation and performance analysis. We begin with the existing topology, device inventory, traffic flows and business requirements, then document the proposed design and the change sequence. Configuration changes are scheduled with an approval and rollback position; testing checks reachability, policy behaviour and the services that depend on the network. We work from Chennai with organisations across India, using remote analysis where access permits and onsite work for surveys, cabling or equipment changes. The handover records the implemented design and the operational owner.'
      and seo_description = 'Network engineering for LAN, WAN, routing, switching, wireless, firewalls, VPN, segmentation and network performance.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/network-engineering (no longer matches the refresh)'); end if;

  -- Restore /services/it-facility-management only if it still contains this refresh.
  update public.services
    set summary = 'Asset lifecycle, IT infrastructure maintenance, datacenter coordination, inventory and onsite operations.',
        intro = 'Facility management is the physical and administrative side of IT: what equipment exists, where it is, what state it is in, and when it will fail. We keep that record current and act on it before an asset becomes an outage.',
        seo_description = 'IT asset management, hardware lifecycle planning, preventive maintenance, datacenter coordination and onsite IT operations.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you create an IT asset register if our inventory is incomplete?', 'Does IT facility management include hardware procurement and replacement?']::text[]))
        ), '[]'::jsonb)
    where slug = 'it-facility-management'
      and summary = 'IT facility and asset operations covering inventory, lifecycle records, preventive maintenance, onsite coordination and infrastructure upkeep.'
      and intro = 'Infeara helps organisations maintain an accurate view of the physical IT estate: what equipment they own or operate, where it is installed, who is responsible for it and what condition it is in. The scope can include asset discovery, tagging and register maintenance, warranty and lifecycle tracking, preventive maintenance schedules, datacenter coordination and onsite task management. We reconcile records against the equipment actually present and flag missing ownership, unsupported hardware and end-of-life risks. Maintenance activity and vendor visits are recorded against the relevant asset so that decisions are based on history rather than memory. From our Chennai operating base, we coordinate remote administration and onsite work across the agreed locations. Procurement, replacement and facilities responsibilities are defined separately.'
      and seo_description = 'IT facility management for asset inventory, hardware lifecycle, preventive maintenance, datacenter coordination and onsite IT operations.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/it-facility-management (no longer matches the refresh)'); end if;

  -- Restore /services/turnkey-projects only if it still contains this refresh.
  update public.services
    set summary = 'Site surveys, structured cabling, server rooms, network build-out, procurement coordination, commissioning and handover.',
        intro = 'Some work has to be delivered as a project: a new site, a server room, a network build-out. We survey, design, implement, commission and document it, with the acceptance criteria agreed before work starts.',
        seo_description = 'Site surveys, structured cabling, server room and datacenter build-out, procurement coordination, commissioning and documentation.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['What should be agreed before an IT infrastructure project starts?', 'What happens if site conditions differ from the approved design?']::text[]))
        ), '[]'::jsonb)
    where slug = 'turnkey-projects'
      and summary = 'End-to-end IT infrastructure project delivery for site surveys, cabling, server rooms, network deployment, commissioning and handover.'
      and intro = 'Infeara delivers defined infrastructure projects where a business needs a new site, a server room, a network build-out or a coordinated technology installation. The project begins with a site survey and requirements record, followed by a design, bill of materials and delivery plan for approval. Implementation can cover structured cabling, racks, power and cooling coordination, network devices, servers and related configuration within the agreed scope. Testing and acceptance criteria are agreed before installation, and deviations are recorded through change control. We coordinate from Chennai and undertake onsite work at the project location when physical installation is required. Handover includes as-built records, test results, asset details and a clear support transition; civil, electrical and specialist works are included only when explicitly contracted.'
      and seo_description = 'Turnkey IT infrastructure projects for site surveys, structured cabling, server rooms, network deployment, commissioning and handover.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/turnkey-projects (no longer matches the refresh)'); end if;

  -- Restore /services/ai-automations only if it still contains this refresh.
  update public.services
    set summary = 'AI chatbot and caller development, LLM engineering and controlled IT infrastructure automations for connected business workflows.',
        intro = 'We map the process before automating it, then choose where rules-based automation or AI assistance is useful. Workflows include defined permissions, validation, logs, exception handling and human review where a decision needs it.',
        seo_description = 'AI chatbot and caller development, LLM engineering and infrastructure automation with integrations, human review and documented handover.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['How do you decide whether a process should use AI or rules-based automation?', 'Who maintains an automation after it is deployed?']::text[]))
        ), '[]'::jsonb)
    where slug = 'ai-automations'
      and summary = 'AI-assisted workflow and process automation with approved data sources, integrations, validation, exception handling and human review.'
      and intro = 'Infeara helps teams identify repeatable work that can be simplified with workflow automation or AI assistance. We map the current process first, including the people, data sources, decisions, exceptions and systems involved. The design then separates deterministic rules from tasks where a language or machine-learning model may help, and defines permissions, validation, human approval and audit records. Possible use cases include document handling, internal knowledge retrieval, reporting and service operations, subject to data quality and integration access. We test normal and failure paths before release and document who owns the workflow afterwards. Our operating base is Chennai; projects can be delivered remotely across India, with onsite discovery where needed. Automation is introduced only where its risks and maintenance costs are understood.'
      and seo_description = 'AI automation services for business workflows, document handling and reporting with integrations, validation and human oversight.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations (no longer matches the refresh)'); end if;

  -- Restore /services/application-development only if it still contains this refresh.
  update public.services
    set summary = 'Custom web applications, business websites and mobile apps, delivered with tested code, connected systems and a clear handover.',
        intro = 'We develop web applications around the people, processes and systems that need to use them. The work covers requirements, interface design, application logic, data and API integration, testing, release and documentation, with security and maintainability considered throughout.',
        seo_description = 'Web application, website and mobile application development for connected business workflows, with tested releases and source-code handover.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['How do you prevent a custom application project from expanding beyond scope?', 'Can Infeara maintain an application after it has been launched?']::text[]))
        ), '[]'::jsonb)
    where slug = 'application-development'
      and summary = 'Custom application engineering for business portals, web applications, dashboards, APIs and integrations with tested releases and handover.'
      and intro = 'Infeara develops software for defined business workflows where off-the-shelf tools do not fit the operating requirement. We work through discovery, user roles, process rules, data ownership, integrations and acceptance criteria before selecting an architecture. Delivery can include browser-based applications, internal portals, dashboards, APIs and connections to existing business systems. Security, access control, validation, error handling, testing and deployment are considered throughout rather than added at the end. The release plan identifies environments, data migration, support responsibilities and rollback options. We operate from Chennai and work with organisations across India through remote collaboration and onsite workshops where useful. Source-code ownership, licences, hosting and ongoing maintenance are stated in the project agreement.'
      and seo_description = 'Custom application development for business portals, web applications, dashboards and integrations with secure, tested releases.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/application-development (no longer matches the refresh)'); end if;

  -- Restore /services/ai-automations/ai-chatbot-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Custom AI chatbots for customer support, internal knowledge and guided workflows, with approved data sources, safe handoffs and measurable evaluation.',
        intro = 'A useful chatbot needs more than a language model. We define the audience and supported tasks, connect approved knowledge, design clear boundaries and human escalation, then evaluate answers against realistic questions before release.',
        seo_description = 'Custom AI chatbot development with approved knowledge sources, safe escalation, evaluation and integration.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['How do you stop a chatbot from answering outside its approved scope?', 'Can chatbot conversations be connected to our CRM or ticketing system?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'ai-automations' and slug = 'ai-chatbot-development'
      and summary = 'AI chatbot engineering for customer support, internal knowledge and guided workflows using approved content and defined human escalation.'
      and intro = 'Infeara designs chatbots around the questions users are allowed to ask and the actions the system is allowed to take. We identify the audience, supported intents, approved knowledge sources and integrations, then define how the bot should respond when information is missing or a request falls outside scope. The implementation may use retrieval from approved documents, structured APIs or a managed language model, depending on the use case. Evaluation covers representative questions, unsupported requests, data access boundaries and escalation to a person. Deployment planning includes content ownership, update cadence, monitoring and handover. The goal is a useful, bounded assistant—not an unrestricted answer system.'
      and seo_description = 'AI chatbot development for customer support and internal knowledge, with approved data, integrations, evaluation and human handoff.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations/ai-chatbot-development (no longer matches the refresh)'); end if;

  -- Restore /services/ai-automations/ai-callers-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Voice assistants for defined inbound and outbound tasks such as appointment coordination and service updates, designed around consent, disclosure and a clear transfer to staff.',
        intro = 'Voice automation should make routine interactions easier without obscuring who is calling or removing access to a person. We define allowed call purposes and consent requirements, create the conversation flow, connect approved scheduling or service systems, and test interruptions, failed recognition and escalation before launch.',
        seo_description = 'Responsible AI voice caller development for defined service workflows, with consent, opt-out and human escalation controls.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can an AI caller make unsolicited marketing calls?', 'What happens when a person asks to speak to an employee?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'ai-automations' and slug = 'ai-callers-development'
      and summary = 'AI voice caller development for defined inbound and outbound workflows with disclosure, consent, opt-out and human transfer controls.'
      and intro = 'Infeara develops voice automation for specific call tasks such as appointment coordination, routine service updates or structured information collection. The project defines who may be contacted, the permitted purpose, consent and disclosure requirements, call hours, opt-out handling and when a person must take over. Conversation design accounts for interruptions, unclear speech, silence, wrong numbers and requests outside scope. Integrations with scheduling or service systems are limited to approved fields and actions. Before release, the call flow is tested and the escalation path is checked with the client. Telephony charges, recording rules, data retention and ongoing call monitoring are agreed separately so that automation remains transparent and accountable.'
      and seo_description = 'AI voice caller development for defined business workflows with consent, disclosure, opt-out and human escalation controls.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations/ai-callers-development (no longer matches the refresh)'); end if;

  -- Restore /services/ai-automations/llm-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Language-model application design, retrieval-augmented generation, prompt and tool orchestration, evaluation and deployment controls aligned to your data and product needs.',
        intro = 'We help teams choose and engineer a language-model approach for a defined product or workflow. That may mean integrating a managed model, grounding responses in private content, connecting tools, or adapting a model when evidence supports it. Quality, privacy, latency, cost and operational ownership are evaluated before production use.',
        seo_description = 'LLM application engineering, retrieval, orchestration, evaluation and production controls for business use cases.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['When is retrieval-augmented generation preferable to model fine-tuning?', 'How do you reduce hallucinations in an LLM application?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'ai-automations' and slug = 'llm-development'
      and summary = 'LLM application engineering for retrieval, tool orchestration, evaluation and deployment controls aligned to business data and workflows.'
      and intro = 'Infeara helps teams turn a language-model use case into an application with measurable behaviour and clear operating boundaries. We assess whether a managed model, retrieval-augmented generation, tool calling or a smaller task-specific approach fits the requirement. Design covers approved data sources, access permissions, prompt and tool controls, evaluation questions, latency, cost and failure handling. Private information is exposed only through an authorised access path, and outputs that influence consequential decisions can be routed for human review. We test quality against representative tasks before release and define how model, prompt and source changes are evaluated later. The deliverable is an operated application pattern, not simply a model endpoint.'
      and seo_description = 'LLM development for retrieval-augmented generation, tool orchestration, evaluation and controlled business application deployment.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations/llm-development (no longer matches the refresh)'); end if;

  -- Restore /services/ai-automations/it-infrastructure-ai-automations only if it still contains this refresh.
  update public.sub_services
    set summary = 'AI-assisted incident triage, operational knowledge lookup and approved infrastructure workflows that keep change controls, engineer review and audit records in place.',
        intro = 'Infrastructure automation must not turn a suggested action into an uncontrolled production change. We connect approved telemetry and runbooks to triage or orchestration workflows, define which actions can run automatically, and preserve review, approval, rollback and audit steps for consequential changes.',
        seo_description = 'AI-assisted IT operations automation for incident triage and approved remediation with human review and audit controls.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can AI automatically restart servers or change firewall rules?', 'What systems can infrastructure automation connect to?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'ai-automations' and slug = 'it-infrastructure-ai-automations'
      and summary = 'AI-assisted IT operations workflows for incident context, runbook lookup and approved remediation with engineer approval and audit records.'
      and intro = 'Infeara applies automation to infrastructure operations where it can reduce manual investigation without weakening change control. A discovery session maps monitoring signals, ticket fields, runbooks, access permissions and recurring incident types. The design may summarise alerts, gather related asset information, suggest a runbook or prepare a remediation action for an engineer to approve. Actions that affect production are limited by explicit allow-lists, approval steps, rollback and audit logging. We test false alerts, incomplete context, unavailable tools and permission failures before enabling a workflow. The client retains control of production authority, and the system records what was suggested, approved, executed and verified.'
      and seo_description = 'AI-assisted IT operations automation for incident triage, runbook lookup and approved remediation with audit controls.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations/it-infrastructure-ai-automations (no longer matches the refresh)'); end if;

  -- Restore /services/application-development/web-application-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Custom browser-based applications, internal portals and workflow tools with accessible interfaces, tested integrations and a supportable architecture.',
        intro = 'Web applications combine user experience, business logic, data and integrations into a product people rely on every day. We define roles and workflows first, then design the application architecture, build and test the interface and services, and prepare an accountable release and handover.',
        seo_description = 'Custom web application development for portals and workflows, with secure integrations, testing and handover.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['How is a web application different from a business website?', 'Can you integrate a web application with an existing ERP or CRM?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'application-development' and slug = 'web-application-development'
      and summary = 'Web application development for browser-based products, internal portals and workflow tools with secure integrations and tested releases.'
      and intro = 'Infeara builds browser-based applications for workflows that need more than a brochure website or a standard form. We define user roles, business rules, data relationships, integration points and acceptance criteria before selecting the application architecture. The work can include responsive interfaces, authentication, role-based access, APIs, database design, reporting and connections to existing systems. Testing covers permissions, validation, error states and representative user journeys. Release planning addresses environments, data migration, monitoring, backups and rollback. The handover clarifies source-code ownership, third-party licences, hosting responsibilities and the support model so the application can be maintained after launch.'
      and seo_description = 'Web application development for portals and workflow systems, including secure interfaces, APIs, databases, testing and deployment.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/application-development/web-application-development (no longer matches the refresh)'); end if;

  -- Restore /services/application-development/website-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Responsive business websites with content structure, accessible design, search fundamentals, analytics readiness and a practical editing and maintenance handover.',
        intro = 'A business website should make it easy to understand what you offer and take the next step. We shape the site structure and content model, design responsive page templates, implement performance and accessibility practices, and prepare the publishing and maintenance workflow for your team.',
        seo_description = 'Responsive business website design and development with content structure, accessibility, performance and handover.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Will a website redesign affect our existing Google rankings?', 'Can our team publish and update pages without a developer?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'application-development' and slug = 'website-development'
      and summary = 'Business website design and development with responsive layouts, structured content, accessibility, search fundamentals and CMS handover.'
      and intro = 'Infeara develops business websites that explain services clearly and make it straightforward for visitors to take the next step. We begin with audience, page intent, navigation and content requirements, then design responsive templates and a publishing structure that the organisation can maintain. Implementation considers page speed, accessibility, metadata, canonical URLs, redirects and analytics readiness. Content migration is planned so that useful existing URLs and search signals are not discarded without review. Before launch, forms, mobile layouts, indexability and key page journeys are checked. The handover identifies who can publish, how changes are reviewed and how backups and updates are managed.'
      and seo_description = 'Website development for businesses, including responsive design, CMS content structure, accessibility, technical SEO and launch support.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/application-development/website-development (no longer matches the refresh)'); end if;

  -- Restore /services/application-development/mobile-application-development only if it still contains this refresh.
  update public.sub_services
    set summary = 'Mobile app product design and engineering for iOS, Android or cross-platform delivery, including API integration, device testing and release planning.',
        intro = 'A mobile application succeeds when it fits the user, the device and the operating environment. We define the core journeys and offline or notification needs, choose an appropriate native or cross-platform approach, build against secure services and test across representative devices before release.',
        seo_description = 'Mobile app design and development for iOS and Android with secure APIs, device testing and release support.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can the mobile application support offline work?', 'Does mobile app development include app-store submission?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'application-development' and slug = 'mobile-application-development'
      and summary = 'Mobile application development for iOS, Android and cross-platform products with API integration, device testing and release planning.'
      and intro = 'Infeara engineers mobile applications around the tasks users need to complete on their devices. Discovery covers user journeys, platform requirements, authentication, notifications, connectivity, offline behaviour and the data the application must access. We select native or cross-platform implementation based on device features, performance and maintenance needs. Backend APIs and integrations are designed with authentication, authorisation and error handling, while testing covers representative screen sizes, operating-system versions and network conditions. Release planning includes signing, store requirements, privacy disclosures, staged rollout and support ownership. App-store approval and third-party platform policies remain subject to the relevant provider''s review.'
      and seo_description = 'Mobile app development for iOS and Android with secure APIs, device testing, release planning and ongoing support options.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/application-development/mobile-application-development (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/cloud-ai-data-services only if it still contains this refresh.
  update public.sub_services
    set summary = 'Cloud data engineering, analytics and AI workload design with clear controls for access, data quality, security and ongoing operations.',
        intro = 'We help teams shape cloud data platforms and AI workloads around a defined business use case. The work starts with data readiness and ownership, then covers architecture, integration, governance, deployment and the operating controls needed to keep the platform useful and supportable.',
        seo_description = 'Cloud data engineering, analytics and AI workload services with governance, access controls and operational monitoring.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['How do you check whether our data is ready for AI or analytics?', 'Can you build data pipelines across multiple business systems?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'cloud-ai-data-services'
      and summary = 'Cloud data and AI workload engineering for governed data pipelines, analytics and operationally managed AI services.'
      and intro = 'Infeara helps organisations prepare cloud data for reporting, analytics and AI use cases. We begin by identifying source systems, data owners, quality issues, access rules and the business question the platform must answer. Architecture then covers ingestion, transformation, storage, cataloguing, retention and the controls needed to protect sensitive information. Analytics or AI workloads are introduced only where data quality and evaluation criteria are understood. The operating model defines pipeline monitoring, failure handling, cost visibility, access reviews and change ownership. The work can integrate with existing cloud services and business systems where approved interfaces are available; platform selection follows requirements rather than a fixed vendor preference.'
      and seo_description = 'Cloud data engineering, analytics and AI workload services with governed pipelines, access controls and operational monitoring.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/cloud-ai-data-services (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/managed-cloud-support-msp only if it still contains this refresh.
  update public.sub_services
    set summary = 'Ongoing cloud administration, monitoring, incident handling, security hygiene and service reporting under an agreed support scope.',
        intro = 'A managed cloud service gives teams a defined operating path for the environment after deployment. We agree which subscriptions, workloads and controls are covered, then provide administration, monitoring, incident coordination and regular service evidence to the agreed coverage and response terms.',
        seo_description = 'Managed cloud administration, monitoring, incident coordination and service reporting with agreed support coverage.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you take over a cloud environment built by another provider?', 'Are cloud provider charges included in managed cloud support?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'managed-cloud-support-msp'
      and summary = 'Managed cloud operations for agreed subscriptions and workloads, including administration, monitoring, incident coordination and reporting.'
      and intro = 'Infeara provides ongoing operational support for cloud environments after deployment or transition. Onboarding identifies the subscriptions, accounts, workloads, network and identity controls, backup arrangements and vendor relationships included in the service. We then agree monitoring coverage, incident priorities, access permissions, change approvals, maintenance windows and escalation routes. Administration and service reviews are recorded so the client can see what changed and which risks remain open. The support model can work with an environment built by another provider if its documentation and access are sufficient for a safe handover. Platform charges, third-party licences and out-of-hours coverage are treated separately from the managed service fee.'
      and seo_description = 'Managed cloud support for administration, monitoring, incident coordination, security hygiene and service reporting under agreed scope.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/managed-cloud-support-msp (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/cloud-cost-optimization only if it still contains this refresh.
  update public.sub_services
    set summary = 'Cloud cost visibility, workload reviews, right-sizing recommendations and governance practices based on actual usage and requirements.',
        intro = 'Cloud cost optimization is an ongoing engineering and governance task, not a one-time promise of savings. We review billing and utilization signals alongside availability, performance, recovery and growth requirements, then prioritize changes that are safe to make and practical to measure.',
        seo_description = 'Cloud cost and utilization reviews, right-sizing guidance, budget controls and ongoing optimization governance.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can cloud costs be reduced without affecting application performance?', 'What access is needed for a cloud cost review?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'cloud-cost-optimization'
      and summary = 'Cloud cost optimisation through billing analysis, utilisation review, workload right-sizing and governance with performance safeguards.'
      and intro = 'Infeara reviews cloud expenditure in the context of the workloads it supports. The assessment examines billing categories, resource utilisation, storage growth, network transfer, commitments, licences and the availability or recovery requirements that constrain change. Recommendations are prioritised by expected effect, implementation effort and operational risk, with a baseline recorded before action. Options may include right-sizing, scheduling non-production resources, storage lifecycle policies, commitment review or better allocation tags. Changes are made only after the service owner approves their effect on performance and resilience. The objective is transparent cost governance and informed trade-offs; a fixed savings percentage is not promised before usage is measured.'
      and seo_description = 'Cloud cost optimisation through billing analysis, utilisation reviews, right-sizing, budget controls and governance safeguards.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/cloud-cost-optimization (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/cloud-monitoring-management only if it still contains this refresh.
  update public.sub_services
    set summary = 'Cloud resource health, performance, logs and alerts configured around service importance, ownership and practical response paths.',
        intro = 'Cloud monitoring should show whether a service is healthy and help the right person decide what to do next. We identify meaningful signals, assign ownership, reduce noisy alerts and connect monitoring to response and service review rather than treating dashboards as the outcome.',
        seo_description = 'Cloud health and performance monitoring, actionable alerting, resource administration and operational reviews.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['What is the difference between cloud monitoring and managed cloud support?', 'Can monitoring cover application performance as well as cloud resources?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'cloud-monitoring-management'
      and summary = 'Cloud monitoring and management for resource health, application signals, logs, actionable alerts and operational response ownership.'
      and intro = 'Infeara configures cloud monitoring around the services and business processes that matter, not around the number of dashboards available. We identify critical workloads, dependencies, health indicators, logs, alert thresholds and the people responsible for responding. The design separates actionable incidents from informational noise and defines how alerts enter the support or escalation process. Monitoring coverage is checked as infrastructure changes, and access to telemetry is governed by the client''s security requirements. Reporting can show availability signals, recurring events, capacity trends and unresolved risks. Monitoring hours and response commitments are stated in the service schedule; visibility alone is not represented as 24-hour incident response.'
      and seo_description = 'Cloud monitoring services for resource health, logs, performance, actionable alerts, capacity and operational reviews.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/cloud-monitoring-management (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/cloud-application-hosting only if it still contains this refresh.
  update public.sub_services
    set summary = 'Cloud environments for business applications, with deployment planning, identity, network, backup, monitoring and support responsibilities defined.',
        intro = 'Application hosting begins with the workload, not the cloud service menu. We assess dependencies, performance needs, data location, availability and recovery requirements, then design and operate an appropriate hosting environment with clear handover and support boundaries.',
        seo_description = 'Cloud application hosting with workload assessment, controlled deployment, security, monitoring and defined operations.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can you host an application developed by another company?', 'Does cloud hosting include database backups and application support?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'cloud-application-hosting'
      and summary = 'Cloud application hosting for business workloads with dependency assessment, controlled deployment, security, backup and operations.'
      and intro = 'Infeara plans hosting around the application''s architecture, data and operating requirements. We review runtime and database dependencies, connectivity, identity, storage, performance, availability, backup and recovery needs before choosing an environment. Deployment covers the agreed infrastructure and configuration, with secrets, network access, monitoring and release procedures handled as part of the design. Existing applications can be assessed for migration, including compatibility and downtime constraints. The handover identifies who patches the host, maintains the application, manages the database, responds to incidents and pays cloud provider charges. Application development and ongoing code maintenance are separate unless included in the agreed scope.'
      and seo_description = 'Cloud application hosting with workload assessment, secure deployment, backup, monitoring, migration and defined operations.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/cloud-application-hosting (no longer matches the refresh)'); end if;

  -- Restore /services/cloud-datacenter/cloud-devops-automation only if it still contains this refresh.
  update public.sub_services
    set summary = 'Cloud infrastructure automation and delivery pipelines that reduce manual release steps while keeping approvals, security checks and rollback visible.',
        intro = 'DevOps and automation improve delivery when they make changes repeatable without hiding risk. We review the current release path, then implement suitable infrastructure-as-code, build and deployment workflows with access controls, validation, approvals and an agreed rollback method.',
        seo_description = 'Cloud infrastructure-as-code, build and release automation with security checks, approvals and rollback procedures.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Can a deployment pipeline include manual approval before production?', 'What happens when an automated deployment fails?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cloud-datacenter' and slug = 'cloud-devops-automation'
      and summary = 'Cloud DevOps engineering for infrastructure as code, build and release pipelines, security checks, approvals and rollback.'
      and intro = 'Infeara improves cloud delivery by making infrastructure and application changes repeatable and reviewable. We assess the current build and release process, identify manual steps and failure points, then select suitable pipeline and infrastructure-as-code practices. The design includes source control, environment separation, secrets handling, automated tests, security checks, approvals and deployment verification. Production changes retain an explicit release owner and rollback method. We start with a narrow workflow and expand after the team can operate it reliably. Tool selection depends on the client''s repository, cloud platform and skills; adopting a large CI/CD platform is not a prerequisite for improving release control.'
      and seo_description = 'Cloud DevOps automation for infrastructure as code, CI/CD pipelines, security validation, approvals and deployment rollback.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter/cloud-devops-automation (no longer matches the refresh)'); end if;

  -- Restore /services/cybersecurity/threat-modeling only if it still contains this refresh.
  update public.sub_services
    set summary = 'Structured analysis of architecture, trust boundaries, data flows and misuse cases to identify threats and choose proportionate controls early.',
        intro = 'Threat modeling brings security decisions into architecture and change planning. We work with the teams who design and operate the system to identify valuable assets, entry points, trust boundaries and plausible abuse cases before they become expensive remediation work.',
        seo_description = 'Architecture-focused threat modeling for data flows, trust boundaries, attack scenarios and practical security controls.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['Who needs to participate in a threat modelling workshop?', 'Does threat modelling replace penetration testing?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cybersecurity' and slug = 'threat-modeling'
      and summary = 'Threat modelling for application and infrastructure architecture, mapping assets, trust boundaries, attack scenarios and proportionate controls.'
      and intro = 'Infeara facilitates threat modelling before a new system, integration or major change becomes expensive to secure. We work with product, engineering and operations stakeholders to map important assets, data flows, trust boundaries, entry points and external dependencies. Plausible misuse and attack scenarios are then prioritised by impact and likelihood, with mitigations connected to the architecture and delivery backlog. The exercise can use diagrams and structured techniques appropriate to the system; it does not require a finished product. Findings are recorded with assumptions, owners and decisions so the model can be revisited when the architecture changes. Threat modelling complements testing and monitoring; it does not replace them.'
      and seo_description = 'Threat modelling services for applications and infrastructure, covering data flows, trust boundaries, attack scenarios and controls.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cybersecurity/threat-modeling (no longer matches the refresh)'); end if;

  -- Restore /services/cybersecurity/threat-analysis only if it still contains this refresh.
  update public.sub_services
    set summary = 'Contextual analysis of security alerts, indicators and observed activity to establish likely impact, urgency and the next response step.',
        intro = 'Threat analysis helps a team decide what an alert means for its own environment. We correlate available evidence with asset criticality, exposure and known activity, then provide a clear assessment of what is credible, what needs investigation and what action should happen next.',
        seo_description = 'Contextual security alert and threat analysis with risk prioritization, triage guidance and response recommendations.',
        faqs = coalesce((
          select jsonb_agg(item.faq)
          from jsonb_array_elements(coalesce(faqs, '[]'::jsonb)) as item(faq)
          where not (item.faq->>'question' = any(array['What information is needed to investigate a security alert?', 'Can threat analysis confirm whether a security incident has occurred?']::text[]))
        ), '[]'::jsonb)
    where parent_slug = 'cybersecurity' and slug = 'threat-analysis'
      and summary = 'Threat analysis for security alerts and indicators, correlating available evidence with asset context, urgency and response actions.'
      and intro = 'Infeara helps security and IT teams determine what an alert means for their own environment. We review the available event, indicator, asset and exposure information, distinguish confirmed observations from assumptions and assess potential business impact. The output is a prioritised triage note with recommended investigation, containment or escalation steps. Analysis can use evidence from the client''s existing endpoint, firewall, identity and monitoring tools where access is approved. It is not a substitute for a full incident response retainer or continuous SOC coverage unless those services are separately contracted. The scope states what evidence is available, what remains unknown and who is authorised to take action.'
      and seo_description = 'Threat analysis services for security alerts, indicators and suspicious activity with contextual triage and response guidance.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cybersecurity/threat-analysis (no longer matches the refresh)'); end if;

  if audit_services then alter table public.services enable trigger c_audit; end if;
  if audit_sub_services then alter table public.sub_services enable trigger c_audit; end if;
  if cardinality(skipped) > 0 then
    raise notice 'Rollback skipped pages that no longer match: %', array_to_string(skipped, ', ');
  end if;
end $$;
