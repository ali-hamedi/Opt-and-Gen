import { Link, useParams } from "react-router-dom";
import { lensById, paperById } from "../data/catalogue";
import { graphHref } from "../components/Relation";
import Ext from "../components/Ext";
import ContextRail from "../components/ContextRail";
import Reader from "../components/Reader";
import { authorLine } from "../lib/cite";
import { readingsByPaper } from "../lib/readings";
import type { From } from "../lib/journey";
import { NOTICE } from "../data/readings";
import { Missing } from "./Missing";

export default function Paper({ from }: { from: From | null }) {
  const id = useParams().id ?? "";
  const p = paperById.get(id);
  if (!p) return <Missing />;
  const lenses = p.lenses.map((l) => lensById.get(l)?.title).filter(Boolean);
  return (
    <Reader
      targetId={id}
      kind="paper"
      title={p.title}
      shortTitle={p.shortTitle}
      readings={readingsByPaper.get(id) ?? []}
      from={from}
      breadcrumb={<Link to="/papers">Papers</Link>}
      identity={
        <>
          <p className="kicker">
            {p.venue} · {p.year}
            {lenses.length > 0 && <span className="kicker-lenses"> · {lenses.join(", ")}</span>}
          </p>
          <h1>{p.title}</h1>
          <p className="byline">{authorLine(p.authors, 12)}</p>
          <span className="paper-year-big" data-year={p.year} aria-hidden="true" />
        </>
      }
      actions={
        <>
          <a className="button small" href={p.url} rel="noopener noreferrer">
            Original
            <Ext />
          </a>
          {p.arxiv && (
            <a className="button small ghost" href={`https://arxiv.org/pdf/${p.arxiv}`} rel="noopener noreferrer">
              PDF
              <Ext />
            </a>
          )}
          <a className="button small ghost" href="#ctx-source">
            Cite
          </a>
          <Link className="button small ghost" to={graphHref({ mode: "combined", p: p.id })}>
            Graph
          </Link>
        </>
      }
      sections={[
        ["ctx-source", "Record & citation"],
        ["ctx-concepts", "Concepts"],
        ["ctx-cites", "Citations & evidence"],
      ]}
      context={<ContextRail p={p} />}
      sourceUrl={p.url}
      unavailableNotice={NOTICE.none}
      unavailableDetails={
        <>
          <p>
            This page still gives the record and how to cite it, the paper’s concepts and its citations — each with its evidence
            {p.summary ? " — and a digest of the abstract" : ""}. The original is one click away.
          </p>
          <p className="source-buttons">
            <a className="button" href={p.url} rel="noopener noreferrer">
              Read the original
              <Ext />
            </a>
            <Link to={graphHref({ mode: "combined", p: id })}>Explore its neighbourhood →</Link>
            <Link to="/notes?collection=papers">Browse paper readings →</Link>
          </p>
        </>
      }
    />
  );
}
