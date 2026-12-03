import Link from "next/link";
import { formatPostDate } from "@/lib/content/blogs";
import { paperReadingMinutes } from "@/lib/content/white-paper-presentation";
import { formatFileSize, type WhitePaper } from "@/lib/content/white-papers";

/**
 * The facts shown under a paper's summary, whichever exist: the date, the reading time (only for a paper that is
 * written out on the site, because a paper that is only a PDF has nothing to time) and the size of the PDF.
 */
export function paperFacts(paper: Pick<WhitePaper, "publishedAt" | "fileSizeBytes" | "body">) {
  const size = formatFileSize(paper.fileSizeBytes);
  return {
    date: paper.publishedAt,
    minutes: paper.body.length > 0 ? paperReadingMinutes(paper) : null,
    size: size ? `PDF, ${size}` : "",
  };
}

/** "4 December 2026 · 11 min read · PDF, 340 KB", leaving out whatever is missing. */
export function PaperFacts({ paper, className = "" }: { paper: Pick<WhitePaper, "publishedAt" | "fileSizeBytes" | "body">; className?: string }) {
  const { date, minutes, size } = paperFacts(paper);
  const parts: React.ReactNode[] = [];
  if (date) parts.push(<time key="date" dateTime={date}>{formatPostDate(date)}</time>);
  if (minutes) parts.push(<span key="minutes">{minutes} min read</span>);
  if (size) parts.push(<span key="size">{size}</span>);
  if (parts.length === 0) return null;

  return (
    <p className={`font-heading text-[0.78rem] text-charcoal/70 ${className}`}>
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 ? <span aria-hidden="true"> · </span> : null}
          {part}
        </span>
      ))}
    </p>
  );
}

/**
 * What a reader can do with a paper, as the buttons beside it. A paper written out on the site is opened on its own
 * page, and its PDF (if it has one) is the second choice. A paper that is only a PDF opens the file first, and its
 * page, which carries the summary and the search fields, is the second choice.
 */
export function PaperActions({ paper, className = "" }: { paper: WhitePaper; className?: string }) {
  const onSite = paper.body.length > 0;
  const pdf = paper.fileUrl ? (
    <a
      key="pdf"
      href={paper.fileUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`${onSite ? "btn-outline" : "btn-solid"} text-sm`}
    >
      {onSite ? "Open the PDF" : "Open the paper"}
      <span className="sr-only"> of {paper.title} (opens in a new tab)</span>
    </a>
  ) : null;
  const page = (
    <Link key="page" href={`/white-papers/${paper.slug}`} className={`${onSite ? "btn-solid" : "btn-outline"} text-sm`}>
      {onSite ? "Read the white paper" : "Details"}
      <span className="sr-only"> {onSite ? "about" : "of"} {paper.title}</span>
    </Link>
  );

  return <div className={`flex flex-wrap gap-3 ${className}`}>{onSite ? [page, pdf] : [pdf, page]}</div>;
}

export function WhitePaperCard({ paper }: { paper: WhitePaper }) {
  return (
    <article className="flex h-full flex-col border-t border-navy/20 py-5">
      {paper.topic ? <p className="eyebrow text-blue">{paper.topic}</p> : null}
      <h3 className={`${paper.topic ? "mt-4" : ""} font-heading text-[1.05rem] font-semibold leading-[1.3] text-navy`}>
        <Link href={`/white-papers/${paper.slug}`} className="transition-colors hover:text-blue">
          {paper.title}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-[0.88rem] leading-relaxed text-charcoal/75">{paper.summary}</p>
      <PaperFacts paper={paper} className="mt-5" />
      <PaperActions paper={paper} className="mt-5" />
    </article>
  );
}
