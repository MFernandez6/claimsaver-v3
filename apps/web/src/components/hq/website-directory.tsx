"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown, Globe, Search } from "lucide-react";
import type { Office, OfficeId } from "./offices";
import { canOpenWebsitePage, pageMatchesQuery, type WebsitePage } from "./website-routes";
import styles from "./hq.module.css";

function WebsiteRouteRows({ pages }: { pages: readonly WebsitePage[] }) {
  return (
    <ul className={styles.siteRouteList}>
      {pages.map((page) => {
        const openable = canOpenWebsitePage(page);
        const content = <>
          <span className={styles.siteRouteName}>
            <strong>{page.label}</strong>
            <code>{page.path}</code>
            {page.destination && <span className={styles.siteRouteNote}>Goes to {page.destination}</span>}
            {page.note && <span className={styles.siteRouteNote}>{page.note}</span>}
          </span>
          <span className={styles.siteRouteMeta}>
            <small>{page.access}</small>
            {page.kind !== "Page" && <small>{page.kind}</small>}
          </span>
          {openable && <>
            <ArrowUpRight size={15} aria-hidden="true" />
            <span className={styles.srOnly}>(opens in a new tab)</span>
          </>}
        </>;
        return (
          <li key={page.path}>
            {openable
              ? <a className={styles.siteRoute} href={page.path} target="_blank" rel="noopener noreferrer">{content}</a>
              : <div className={styles.siteRoute}>{content}</div>}
          </li>
        );
      })}
    </ul>
  );
}

export function WebsiteDeskPages({ pages }: { pages: readonly WebsitePage[] }) {
  return (
    <section className={styles.sitePages} aria-label="Website pages at this desk">
      <h3 className={styles.deskHeading}><Globe size={16} aria-hidden="true" /> Website pages</h3>
      <WebsiteRouteRows pages={pages.slice(0, 3)} />
      {pages.length > 3 && (
        <details className={styles.siteDisclosure}>
          <summary>Show {pages.length - 3} more URLs <ChevronDown size={16} aria-hidden="true" /></summary>
          <WebsiteRouteRows pages={pages.slice(3)} />
        </details>
      )}
    </section>
  );
}

export function WebsiteDirectory({ offices, onVisit }: { offices: readonly Office[]; onVisit: (id: OfficeId) => void }) {
  const [query, setQuery] = useState("");
  const filtering = query.trim().length > 0;
  const total = offices.reduce((sum, office) => sum + (office.pages?.length ?? 0), 0);
  const groups = offices.map((office) => ({
    office,
    pages: office.pages?.filter((page) => pageMatchesQuery(page, query, office.room)) ?? [],
  })).filter((group) => group.pages.length);
  const matches = groups.reduce((sum, group) => sum + group.pages.length, 0);

  return (
    <details className={`${styles.siteDisclosure} ${styles.siteDirectory}`}>
      <summary><Globe size={17} aria-hidden="true" /> URL directory <small>{total} paths</small><ChevronDown size={16} aria-hidden="true" /></summary>
      <div className={styles.siteDirectoryBody}>
        <p>Browse ClaimSaver+ by office. Templates and flow steps are shown for reference; openable pages launch in a new tab.</p>
        <label className={styles.findInput}>
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Filter website URLs" placeholder="Filter by path, page, or access…" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        {filtering && <p role="status">{matches ? `${matches} of ${total} paths` : "No URLs match that search."}</p>}
        {groups.map(({ office, pages }) => (
          <details className={styles.siteDisclosure} key={`${office.id}-${filtering}`} open={filtering || undefined}>
            <summary>{office.room}<small>{pages.length}</small><ChevronDown size={16} aria-hidden="true" /></summary>
            <div className={styles.siteDirectoryGroup}>
              <button type="button" className={styles.textButton} onClick={() => onVisit(office.id)}>Visit {office.room} <ArrowUpRight size={14} /></button>
              <WebsiteRouteRows pages={pages} />
            </div>
          </details>
        ))}
      </div>
    </details>
  );
}
