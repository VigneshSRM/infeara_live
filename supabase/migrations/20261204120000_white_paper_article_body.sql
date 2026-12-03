-- Add structured, crawlable HTML content to white papers.
-- A published paper may be a full on-site article; a PDF remains optional.
alter table public.white_papers
  add column if not exists body jsonb not null default '[]'::jsonb;

alter table public.white_papers
  drop constraint if exists white_papers_published_needs_a_file;

alter table public.white_papers
  add constraint white_papers_published_needs_a_file
  check (
    status <> 'published'
    or file_path is not null
    or external_url is not null
    or jsonb_array_length(body) > 0
  );

comment on column public.white_papers.body is
  'Structured article sections for crawlable on-site white papers; each item has heading, paragraphs and optional bullets.';
