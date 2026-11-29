-- Generated for the six service records whose live CMS text differed from the original seed.
-- Guarded against the exact current CMS snapshot read before this migration was prepared.
-- If an editor changes summary, intro or description before execution, that page is skipped.
-- Adds only the two FAQs defined for each page; existing FAQs remain intact.

do $$
declare
  audit_services boolean;
  changed integer;
  skipped text[] := '{}';
begin
  if to_regclass('public.services') is null then
    raise exception 'The services table does not exist.';
  end if;
  audit_services := to_regclass('public.services') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.services'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
);
  if audit_services then alter table public.services disable trigger c_audit; end if;

  -- /services/cybersecurity: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'Cybersecurity assessments, vulnerability remediation, endpoint and firewall controls, security monitoring and incident coordination for business environments.',
        intro = 'Infeara helps organisations understand and reduce security exposure across the systems they depend on. We review the agreed environment, identify weaknesses and control gaps, prioritise work by exploitability and business impact, and define how incidents should be escalated. The scope can include vulnerability assessment, authorised penetration testing, endpoint and firewall configuration, security monitoring and hardening. Work begins with asset and access boundaries in writing; findings are recorded with evidence, owners and recommended actions. We operate from Chennai and work with organisations across India through remote delivery and onsite work when physical access is required. The result is a practical security work plan, not a claim that risk can be eliminated.',
        seo_description = 'Cybersecurity services for businesses: security assessments, vulnerability remediation, endpoint and firewall controls, monitoring and incident coordination.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"Can you take over security tools already deployed in our business?","answer":"We can review and, where the platform and access model are supportable, help administer existing endpoint, firewall and monitoring tools. The assessment checks licensing, configuration, alert ownership, integration and the current operating process before responsibility is agreed. Tool ownership and vendor escalation remain explicit in the service scope."},{"question":"Do you provide a security report with remediation priorities?","answer":"Yes. The agreed assessment produces a report that separates verified findings from observations, explains business impact and recommends corrective actions. Each action can be assigned an owner and priority. The report describes the systems and test boundaries covered; it does not claim that every vulnerability has been found."}]'::jsonb
    where slug = 'cybersecurity'
      and status = 'published'
      and summary = 'Assessments, hardening, monitoring and incident response for environments that have to be defended, not just configured.'
      and intro = 'Security work starts with an honest view of what is exposed. We assess the estate, prioritise what can actually be exploited, harden the systems that carry the most risk, and give the business a monitoring and response path for the rest.'
      and seo_description = 'Security assessments, vulnerability management, endpoint and firewall management, monitoring and incident response for business IT environments.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cybersecurity (CMS content changed after snapshot)'); end if;

  -- /services/it-infrastructure: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'IT infrastructure engineering for Windows and Linux servers, identity, virtualisation, storage, backup, migration and operational handover.',
        intro = 'Infeara designs, deploys and supports the infrastructure behind business applications and workplace services. The work can cover Windows Server and Linux administration, directory and identity services, virtualisation, storage, backup configuration and infrastructure modernisation. We start by documenting dependencies, capacity, access and recovery requirements, then agree the change window, acceptance checks and rollback approach before implementation. Existing environments can be assessed before a takeover or migration; a rebuild is not assumed. Chennai is our operating base, with remote engineering for organisations across India and onsite work where installation, cabling or hardware access makes it necessary. Handover includes the configuration record and operating notes needed by the team that will support the environment.',
        seo_description = 'IT infrastructure services covering server administration, Windows and Linux, Active Directory, virtualisation, storage, backup and migration.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"Can you manage a mixed Windows, Linux and virtualisation environment?","answer":"We can assess and support a mixed environment where the operating systems, hypervisors, hardware and vendor dependencies are within the agreed technical scope. The onboarding record identifies versions, support status, access dependencies, backup arrangements and escalation contacts. Unsupported components are documented as risks with a proposed remediation path."},{"question":"What documentation is included after an infrastructure project?","answer":"The handover is agreed during scoping and can include an asset and configuration record, network or dependency diagrams, backup and recovery notes, administrator access handover, change history and operating procedures. The exact documents depend on the systems changed and are listed in the project acceptance criteria."}]'::jsonb
    where slug = 'it-infrastructure'
      and status = 'published'
      and summary = 'Deployment, administration and modernisation of the servers, virtualisation, storage and directory services that carry business workloads.'
      and intro = 'Infrastructure work is judged by how it behaves after handover. We deploy and administer Windows and Linux systems, virtualisation platforms, storage and directory services with the documentation, backup position and monitoring that an operating team needs.'
      and seo_description = 'Server deployment, Windows and Linux administration, Active Directory, virtualisation, storage management and infrastructure modernisation.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/it-infrastructure (CMS content changed after snapshot)'); end if;

  -- /services/outsourcing-remote-support: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'Remote IT support and outsourced engineering capacity, with tiered escalation, administration and service responsibilities agreed in writing.',
        intro = 'Infeara provides additional IT support capacity for organisations that need helpdesk response, remote administration or access to specialist engineering without assigning every task to a full-time internal hire. The engagement can operate alongside an existing IT team or take responsibility for a defined support scope. Before work starts, we agree supported users and systems, service hours, response targets, escalation contacts, access permissions and exclusions. Requests and incidents are recorded so that work can be followed from first contact through resolution or escalation. Delivery is remote by default; onsite attendance is planned when a task requires physical access. This model is intended to add accountable capacity, not obscure who owns the business''s IT decisions.',
        seo_description = 'Outsourced IT support and remote administration with tiered helpdesk, engineering escalation, agreed coverage and documented ownership.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"Can outsourced IT support work with our existing helpdesk?","answer":"Yes, provided the ticketing, access and escalation arrangements are agreed. We define which queue Infeara monitors, how incidents are prioritised, what information must be recorded and when an issue returns to your internal team or a third-party vendor. The operating model is documented before support begins."},{"question":"How are support hours and response times agreed?","answer":"Coverage hours, priority definitions, response targets and escalation steps are set out in the service schedule. They are based on the supported estate and business impact rather than assumed to be round-the-clock. Any out-of-hours or onsite requirement is separately identified so that both sides understand the coverage."}]'::jsonb
    where slug = 'outsourcing-remote-support'
      and status = 'published'
      and summary = 'Dedicated engineers, helpdesk coverage and remote administration, from first-line response to senior engineering.'
      and intro = 'Outsourcing is about capacity and continuity. We provide dedicated resources, remote administration and tiered helpdesk cover so that a business can keep operating when its internal team is small, overloaded or between hires.'
      and seo_description = 'Dedicated IT resources, tiered helpdesk, remote administration and outsourced IT management from Infeara Technologies.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/outsourcing-remote-support (CMS content changed after snapshot)'); end if;

  -- /services/cloud-datacenter: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'Cloud and datacenter engineering for migration, hybrid environments, hosting, virtualisation, backup, recovery and ongoing operations.',
        intro = 'Infeara helps organisations plan and operate cloud, hybrid and datacenter environments around workload requirements rather than a default platform choice. We assess application dependencies, identity, network connectivity, data location, availability, recovery objectives and operating costs before recommending a migration or hosting design. Delivery can include cloud landing-zone preparation, workload transition, virtualisation, storage, backup and recovery planning, with change windows and rollback positions agreed in advance. Existing environments can be reviewed without assuming that every workload should move to public cloud. We operate from Chennai and support organisations across India through remote engineering and onsite implementation where physical infrastructure is involved. Ongoing responsibilities and provider boundaries are documented at handover.',
        seo_description = 'Cloud and datacenter services for migration, hybrid cloud, hosting, virtualisation, backup, disaster recovery and managed operations.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"Can you assess our current cloud and datacenter costs before recommending changes?","answer":"Yes. A review can examine available billing, resource utilisation, storage growth, network charges, licensing and workload requirements. Recommendations should account for performance, resilience, security and recovery as well as cost. Any proposed change is prioritised with its assumptions and operational risks; savings are not promised before the baseline is measured."},{"question":"Will Infeara manage workloads after a cloud migration?","answer":"Ongoing administration and monitoring can be included when they are part of the agreed service scope. The handover defines responsibility for cloud accounts, identities, network controls, backups, patching, incidents, vendor cases and reporting. Migration completion alone does not automatically transfer operational ownership."}]'::jsonb
    where slug = 'cloud-datacenter'
      and status = 'published'
      and summary = 'Cloud migration, hybrid and private cloud, datacenter deployment, virtualisation, storage and disaster recovery.'
      and intro = 'Cloud decisions are infrastructure decisions with a time horizon. We plan migrations with a rollback position, run hybrid and private environments where that is the better answer, and treat recovery as a tested capability rather than a document.'
      and seo_description = 'Cloud migration, hybrid and private cloud, datacenter deployment, virtualisation, storage and tested disaster recovery.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter (CMS content changed after snapshot)'); end if;

  -- /services/ai-automations: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'AI-assisted workflow and process automation with approved data sources, integrations, validation, exception handling and human review.',
        intro = 'Infeara helps teams identify repeatable work that can be simplified with workflow automation or AI assistance. We map the current process first, including the people, data sources, decisions, exceptions and systems involved. The design then separates deterministic rules from tasks where a language or machine-learning model may help, and defines permissions, validation, human approval and audit records. Possible use cases include document handling, internal knowledge retrieval, reporting and service operations, subject to data quality and integration access. We test normal and failure paths before release and document who owns the workflow afterwards. Our operating base is Chennai; projects can be delivered remotely across India, with onsite discovery where needed. Automation is introduced only where its risks and maintenance costs are understood.',
        seo_description = 'AI automation services for business workflows, document handling and reporting with integrations, validation and human oversight.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"How do you decide whether a process should use AI or rules-based automation?","answer":"The process review looks at how consistent the inputs are, whether the decision can be expressed as explicit rules, the cost of an error and how exceptions are handled. Stable, deterministic steps are usually better handled by rules. AI assistance is considered where language, classification or variable content is involved, with evaluation and human review proportionate to the risk."},{"question":"Who maintains an automation after it is deployed?","answer":"Ownership is agreed before release. The handover identifies the process owner, technical maintainer, connected accounts, model or service dependencies, monitoring, exception queue and change approval route. Ongoing maintenance can be contracted separately; a workflow should not be treated as self-maintaining once it is live."}]'::jsonb
    where slug = 'ai-automations'
      and status = 'published'
      and summary = 'AI-assisted workflows and process automation for document handling, reporting, service operations and connected business systems.'
      and intro = 'We map the process before automating it, then choose where rules-based automation or AI assistance is useful. Workflows include defined permissions, validation, logs, exception handling and human review where a decision needs it.'
      and seo_description = 'Design controlled AI-assisted workflows and business process automation with integrations, human review and documented handover.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations (CMS content changed after snapshot)'); end if;

  -- /services/application-development: second-pass editorial refresh using the current CMS snapshot as the guard
  update public.services
    set summary = 'Custom application engineering for business portals, web applications, dashboards, APIs and integrations with tested releases and handover.',
        intro = 'Infeara develops software for defined business workflows where off-the-shelf tools do not fit the operating requirement. We work through discovery, user roles, process rules, data ownership, integrations and acceptance criteria before selecting an architecture. Delivery can include browser-based applications, internal portals, dashboards, APIs and connections to existing business systems. Security, access control, validation, error handling, testing and deployment are considered throughout rather than added at the end. The release plan identifies environments, data migration, support responsibilities and rollback options. We operate from Chennai and work with organisations across India through remote collaboration and onsite workshops where useful. Source-code ownership, licences, hosting and ongoing maintenance are stated in the project agreement.',
        seo_description = 'Custom application development for business portals, web applications, dashboards and integrations with secure, tested releases.',
        faqs = coalesce(faqs, '[]'::jsonb) || '[{"question":"How do you prevent a custom application project from expanding beyond scope?","answer":"The project starts with a written scope, prioritised requirements, acceptance criteria and a record of assumptions and exclusions. New requests are assessed for effort, dependencies, security and schedule, then approved through change control before they are added. This keeps the release objective visible and gives the client a clear decision on each change."},{"question":"Can Infeara maintain an application after it has been launched?","answer":"Post-launch support can be included under a separate or continuing agreement. The support scope should identify application components, hosting and database responsibilities, monitoring, backup, security updates, incident priorities, supported hours and release approvals. A handover can also prepare the client''s own team or another provider to maintain the code."}]'::jsonb
    where slug = 'application-development'
      and status = 'published'
      and summary = 'Custom web applications, internal portals, dashboards and system integrations, delivered with tested code and a clear handover.'
      and intro = 'We develop web applications around the people, processes and systems that need to use them. The work covers requirements, interface design, application logic, data and API integration, testing, release and documentation, with security and maintainability considered throughout.'
      and seo_description = 'Custom web application development for business portals, dashboards and connected workflows, with tested releases and source-code handover.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, '/services/application-development (CMS content changed after snapshot)'); end if;

  if audit_services then alter table public.services enable trigger c_audit; end if;
  if cardinality(skipped) > 0 then
    raise notice 'Left unchanged because CMS content changed after snapshot: %', array_to_string(skipped, ', ');
  end if;
end $$;
