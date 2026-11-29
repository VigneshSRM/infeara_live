-- Rollback for 20261129223000_service_page_content_overrides.sql.
-- Restores the six pre-override CMS snapshots only when the refreshed summary, intro and
-- description still match. Removes only the twelve FAQs added by this override.

do $$
declare
  audit_services boolean;
  changed integer;
  skipped text[] := '{}';
begin
  audit_services := to_regclass('public.services') is not null and exists (
  select 1 from pg_trigger
  where tgrelid = 'public.services'::regclass and tgname = 'c_audit' and not tgisinternal and tgenabled = 'O'
);
  if audit_services then alter table public.services disable trigger c_audit; end if;

  -- Restore /services/cybersecurity only if its editorial fields still match this override.
  update public.services
    set summary = 'Assessments, hardening, monitoring and incident response for environments that have to be defended, not just configured.',
        intro = 'Security work starts with an honest view of what is exposed. We assess the estate, prioritise what can actually be exploited, harden the systems that carry the most risk, and give the business a monitoring and response path for the rest.',
        seo_description = 'Security assessments, vulnerability management, endpoint and firewall management, monitoring and incident response for business IT environments.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/cybersecurity (no longer matches the override)'); end if;

  -- Restore /services/it-infrastructure only if its editorial fields still match this override.
  update public.services
    set summary = 'Deployment, administration and modernisation of the servers, virtualisation, storage and directory services that carry business workloads.',
        intro = 'Infrastructure work is judged by how it behaves after handover. We deploy and administer Windows and Linux systems, virtualisation platforms, storage and directory services with the documentation, backup position and monitoring that an operating team needs.',
        seo_description = 'Server deployment, Windows and Linux administration, Active Directory, virtualisation, storage management and infrastructure modernisation.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/it-infrastructure (no longer matches the override)'); end if;

  -- Restore /services/outsourcing-remote-support only if its editorial fields still match this override.
  update public.services
    set summary = 'Dedicated engineers, helpdesk coverage and remote administration, from first-line response to senior engineering.',
        intro = 'Outsourcing is about capacity and continuity. We provide dedicated resources, remote administration and tiered helpdesk cover so that a business can keep operating when its internal team is small, overloaded or between hires.',
        seo_description = 'Dedicated IT resources, tiered helpdesk, remote administration and outsourced IT management from Infeara Technologies.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/outsourcing-remote-support (no longer matches the override)'); end if;

  -- Restore /services/cloud-datacenter only if its editorial fields still match this override.
  update public.services
    set summary = 'Cloud migration, hybrid and private cloud, datacenter deployment, virtualisation, storage and disaster recovery.',
        intro = 'Cloud decisions are infrastructure decisions with a time horizon. We plan migrations with a rollback position, run hybrid and private environments where that is the better answer, and treat recovery as a tested capability rather than a document.',
        seo_description = 'Cloud migration, hybrid and private cloud, datacenter deployment, virtualisation, storage and tested disaster recovery.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/cloud-datacenter (no longer matches the override)'); end if;

  -- Restore /services/ai-automations only if its editorial fields still match this override.
  update public.services
    set summary = 'AI-assisted workflows and process automation for document handling, reporting, service operations and connected business systems.',
        intro = 'We map the process before automating it, then choose where rules-based automation or AI assistance is useful. Workflows include defined permissions, validation, logs, exception handling and human review where a decision needs it.',
        seo_description = 'Design controlled AI-assisted workflows and business process automation with integrations, human review and documented handover.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/ai-automations (no longer matches the override)'); end if;

  -- Restore /services/application-development only if its editorial fields still match this override.
  update public.services
    set summary = 'Custom web applications, internal portals, dashboards and system integrations, delivered with tested code and a clear handover.',
        intro = 'We develop web applications around the people, processes and systems that need to use them. The work covers requirements, interface design, application logic, data and API integration, testing, release and documentation, with security and maintainability considered throughout.',
        seo_description = 'Custom web application development for business portals, dashboards and connected workflows, with tested releases and source-code handover.',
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
  if changed = 0 then skipped := array_append(skipped, '/services/application-development (no longer matches the override)'); end if;

  if audit_services then alter table public.services enable trigger c_audit; end if;
  if cardinality(skipped) > 0 then
    raise notice 'Rollback skipped rows that no longer match: %', array_to_string(skipped, ', ');
  end if;
end $$;
