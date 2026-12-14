"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, RefreshCw, X } from "lucide-react";
import { analyzeLiveBrief, hasDeskMetrics, metricsForDesk } from "./live-brief-data";
import type { LiveBriefProps } from "./live-brief";
import { directReports, FLOORS, PEOPLE, PERSON_BY_ID, type Office, type Person } from "./offices";
import { canOpenWebsitePage } from "./website-routes";
import styles from "./hq.module.css";

export function QuickVisit({ person, office, live, immersive, portrait, onClose, onDesk }: {
  person: Person;
  office: Office;
  live: LiveBriefProps | null;
  immersive: boolean;
  portrait: ReactNode;
  onClose: () => void;
  onDesk: () => void;
}) {
  const heading = useId();
  const detailsId = useId();
  const card = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const snapshot = live?.snapshot;
  const governance = immersive && (office.id === "ceo" || office.id === "chair");
  const hasLiveData = governance || hasDeskMetrics(office.id);
  const metrics = snapshot?.status === "ready"
    ? governance ? snapshot.metrics : metricsForDesk(office.id, snapshot.metrics)
    : [];
  const showDetails = immersive && expanded;
  const followUps = showDetails ? analyzeLiveBrief(metrics).followUps : [];
  const visibleMetrics = showDetails ? metrics : metrics.slice(0, 2);
  const team = !showDetails ? [] : governance
    ? directReports(person.id)
    : PEOPLE.filter((member) => member.officeId === office.id && member.id !== person.id);
  const manager = person.reportsTo ? PERSON_BY_ID[person.reportsTo].name : null;
  const floor = FLOORS.find(({ id }) => id === office.floor);
  const pages = office.pages ?? [];
  const page = pages[0];

  useLayoutEffect(() => {
    if (!immersive && window.matchMedia("(max-width: 700px), (pointer: coarse)").matches) {
      card.current?.scrollIntoView({ block: "nearest" });
    }
  }, [immersive, person.id]);
  useLayoutEffect(() => {
    if (!showDetails && body.current) body.current.scrollTop = 0;
  }, [showDetails]);

  return (
    <section ref={card} data-expanded={showDetails || undefined} className={styles.quickVisit} aria-labelledby={heading} style={{ "--room": office.color } as CSSProperties}>
      <div className={styles.quickVisitTop}>
        <svg viewBox="0 0 32 34" className={styles.quickPortrait} aria-hidden="true">{portrait}</svg>
        <div>
          <h3 id={heading}>{person.name}</h3>
          <p>{person.title}{manager ? ` · Reports to ${manager}` : ""}</p>
        </div>
        <button type="button" className={styles.quickClose} onClick={onClose} aria-label="Close quick visit"><X size={18} /></button>
      </div>
      <div ref={body} className={styles.quickBody} tabIndex={immersive ? 0 : undefined} role={immersive ? "region" : undefined} aria-label={immersive ? "Visit details" : undefined}>
        {immersive && <p className={styles.quickLocation}>{office.room} · Floor {floor?.number}</p>}
        {snapshot?.status === "ready" && visibleMetrics.length > 0 && (
          <div className={styles.quickLive}>
            <p>Dashboard counts · Checked <time dateTime={snapshot.checkedAt.toISOString()}>{snapshot.checkedAt.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</time></p>
            <ul>{visibleMetrics.map(({ id, label, count, href, source }) => {
              const info = <><span>{label}{showDetails && <small>{source}</small>}</span><strong>{count === null ? "Unavailable" : count.toLocaleString()}</strong></>;
              return <li key={id}>{immersive ? <div>{info}</div> : <Link href={href}>{info}</Link>}</li>;
            })}</ul>
          </div>
        )}
        {immersive && hasLiveData && metrics.length === 0 && (
          <p className={styles.quickLocation} role="status">
            {!snapshot ? "Live counts are available in staff HQ."
              : snapshot.status === "loading" ? "Checking dashboard counts…"
                : snapshot.status === "error" ? "Dashboard counts are unavailable. Try refreshing."
                  : snapshot.status === "ready" ? "No dashboard counts are available for this office."
                    : "Dashboard counts haven’t been checked yet."}
          </p>
        )}
        {immersive && page && !showDetails && (
          <p className={styles.quickPageSummary}>{page.label} <code>{page.path}</code></p>
        )}
        {immersive && <div id={detailsId} hidden={!showDetails}>
          {showDetails && <div className={styles.quickDetails}>
            {pages.length > 0 && <section>
              <h4>Pages this office covers</h4>
              <ul>{pages.map(({ path, label, access, kind, note, destination }) => (
                <li key={path}>
                  <strong>{label}</strong>
                  <p><code>{path}</code> · {access}{kind !== "Page" ? ` · ${kind}` : ""}</p>
                  {destination && <p>Goes to <code>{destination}</code></p>}
                  {note && <p>{note}</p>}
                </li>
              ))}</ul>
            </section>}
            {followUps.length > 0 && <section>
              <h4>What needs follow-up</h4>
              <ul>{followUps.map(({ id, title, action }) => <li key={id}><strong>{title}</strong><p>{action}</p></li>)}</ul>
            </section>}
            {team.length > 0 && <section>
              <h4>{governance ? "Direct reports" : "People in this office"}</h4>
              <ul>{team.map(({ id, name, title }) => <li key={id}><strong>{name}</strong><p>{title}</p></li>)}</ul>
            </section>}
          </div>}
        </div>}
      </div>
      <div className={styles.quickLinks}>
        {immersive ? <>
          {live && hasLiveData && <button type="button" onClick={live.onRefresh} disabled={snapshot?.status === "loading"}><RefreshCw size={14} aria-hidden="true" /> Refresh counts</button>}
          <button type="button" aria-expanded={showDetails} aria-controls={detailsId} onClick={() => setExpanded((open) => !open)}>
            {showDetails ? "Less info" : "More info"} <ChevronDown size={16} aria-hidden="true" />
          </button>
        </> : <>
          {page && canOpenWebsitePage(page) && <Link href={page.path}>{page.label} <ArrowUpRight size={14} /></Link>}
          <button type="button" onClick={onDesk}>Open desk <ArrowRight size={15} /></button>
        </>}
      </div>
    </section>
  );
}
