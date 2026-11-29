-- The Privacy Policy and the Cookie Policy in the live database still tell people to write to
-- contact@infeara.com. The site publishes no company mailbox and takes every enquiry through the contact form, and the
-- wording in lib/content/legal.ts (which is what a database made from the seed holds) already says so. This
-- brings three paragraphs of the live documents to exactly that wording:
--
--   cookies         section 6, "Changes and contact", paragraph 1
--   privacy-policy  section 1, "Who is responsible for your data", paragraph 2
--   privacy-policy  section 8, "Your rights", paragraph 2
--
-- Safe to run again. A paragraph is changed only while it still holds the old wording, word for word, so one an
-- editor has changed in the admin is never overwritten, and a second run changes nothing. A database made from
-- the seed holds the new wording already, so there it changes nothing either. Nothing else is touched: not the
-- title, the "last updated" date, any other paragraph or the search fields. The audit trigger stays on, so each
-- change is recorded in the audit log as a change made by the system.
--
-- This replaces 20261106160000_route_contact_through_form.sql, which was never run in production: that one swaps
-- the address for "the website contact form" wherever it appears, and would leave sentences such as "can be sent
-- to the website contact form".
--
-- The whole file is one statement, so it can be pasted into the dashboard SQL editor as it is.
-- Applied to the live Mumbai project on 29 November 2026.

do $$
declare
  changed integer;
  skipped text[] := '{}';
begin
  if to_regclass('public.legal_documents') is null then
    raise exception 'The legal_documents table does not exist yet. Run supabase/apply/01-schema.sql first, then run this again.';
  end if;

  -- cookies, "Changes and contact"
  update public.legal_documents
    set sections = jsonb_set(sections, '{5,paragraphs,0}', to_jsonb('We may update this policy when the cookies we use change or the law requires it. The revision date at the top of the page will change. Questions about cookies or personal data can be submitted through the website contact form.'::text))
    where slug = 'cookies'
      and sections #>> '{5,paragraphs,0}' = 'We may update this policy when the cookies we use change or the law requires it. The revision date at the top of the page will change. Questions about cookies or personal data can be sent to contact@infeara.com.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, 'cookies, "Changes and contact"'); end if;

  -- privacy-policy, "Who is responsible for your data"
  update public.legal_documents
    set sections = jsonb_set(sections, '{0,paragraphs,1}', to_jsonb('Data protection enquiries can be submitted through the website contact form. If a Data Protection Officer is appointed, their details will be published on this page.'::text))
    where slug = 'privacy-policy'
      and sections #>> '{0,paragraphs,1}' = 'Data protection enquiries can be sent to contact@infeara.com. If a Data Protection Officer is appointed, their details will be published on this page.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, 'privacy-policy, "Who is responsible for your data"'); end if;

  -- privacy-policy, "Your rights"
  update public.legal_documents
    set sections = jsonb_set(sections, '{7,paragraphs,1}', to_jsonb('Submit requests through the website contact form with enough information for us to identify you and the data concerned. We may need to verify your identity before acting. We will respond within the period required by law. If you are not satisfied with our response, you may complain to the Data Protection Board of India.'::text))
    where slug = 'privacy-policy'
      and sections #>> '{7,paragraphs,1}' = 'Send requests to contact@infeara.com with enough information for us to identify you and the data concerned. We may need to verify your identity before acting. We will respond within the period required by law. If you are not satisfied with our response, you may complain to the Data Protection Board of India.';
  get diagnostics changed = row_count;
  if changed = 0 then skipped := array_append(skipped, 'privacy-policy, "Your rights"'); end if;

  if cardinality(skipped) > 0 then
    raise notice 'Left as they were (already changed): %', array_to_string(skipped, '; ');
  end if;
end
$$;
