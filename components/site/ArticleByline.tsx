import Link from "next/link";
import { formatPostDate } from "@/lib/content/blogs";

/**
 * The line under the title of a guide, a blog post or a white paper: when it was published, who wrote it and how
 * long it takes to read. Every article on this site is written by the company, so the byline is
 * the company, and it links to the About page that says who that is.
 *
 * A guide and a post always have a date and a reading time. A white paper may have neither (an editor can leave the
 * date empty, and a paper that is only a PDF has nothing to time), so each part is shown only when it is there.
 */
export function ArticleByline({ publishedAt, minutes }: { publishedAt?: string | null; minutes?: number | null }) {
  return (
    <p className="mt-6 font-heading text-[0.78rem] text-ivory/70">
      {publishedAt ? (
        <>
          <time dateTime={publishedAt}>{formatPostDate(publishedAt)}</time>
          <span aria-hidden="true"> · </span>
        </>
      ) : null}
      <span>
        By{" "}
        <Link
          href="/about"
          rel="author"
          className="underline decoration-ivory/30 underline-offset-4 transition-colors hover:decoration-ivory"
        >
          Infeara Technologies
        </Link>
      </span>
      {minutes ? (
        <>
          <span aria-hidden="true"> · </span>
          {minutes} min read
        </>
      ) : null}
    </p>
  );
}
