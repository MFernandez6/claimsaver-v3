"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, Info, RefreshCw } from "lucide-react";
import { analyzeLiveBrief } from "./live-brief-data";
import type { LiveBriefSnapshot } from "./live-brief-session";
import styles from "./hq.module.css";

export type LiveBriefProps = { snapshot: LiveBriefSnapshot; onRefresh: () => void };

export function LiveAnalysis({ live, onBrief }: { live: LiveBriefProps | null; onBrief: () => void }) {
  return (
    <section className={styles.activityBoard} aria-labelledby="hq-analysis-heading">
      <div className={styles.activityHeader}>
        <div>
          <h1 id="hq-analysis-heading" tabIndex={-1}><Activity size={22} /> Live analysis</h1>
          <p>Check what needs follow-up. The CEO brief uses this same live snapshot.</p>
        </div>
        {live && <button type="button" className={styles.secondaryButton} onClick={onBrief}>Open CEO brief <ArrowUpRight size={15} /></button>}
      </div>
      {live
        ? <LiveBrief {...live} />
        : <p className={styles.liveBrief}>The preview doesn’t fetch live data. Open <Link href="/admin/hq" className={styles.textButton}>staff HQ <ArrowUpRight size={14} /></Link> and choose Live analysis to run a check.</p>}
    </section>
  );
}

export function LiveBrief({ snapshot, onRefresh, inCeoBrief = false }: LiveBriefProps & { inCeoBrief?: boolean }) {
  const analysis = snapshot.status === "ready" ? analyzeLiveBrief(snapshot.metrics) : null;
  return (
    <section className={styles.liveBrief} aria-labelledby="hq-live-brief-heading">
      <div className={styles.liveBriefHeader}>
        <div>
          <h2 id="hq-live-brief-heading">Live operations</h2>
          <p>Current counts from your admin dashboards, shared with {inCeoBrief ? "Live analysis" : "the CEO brief"}.</p>
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          disabled={snapshot.status === "loading"}
          onClick={onRefresh}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <div className={styles.liveBriefStatus} role="status">
        {snapshot.status === "idle" && "No live snapshot has been requested yet."}
        {snapshot.status === "loading" && "Checking the admin dashboards…"}
        {snapshot.status === "error" && "Live counts are unavailable. Try refreshing or open Admin Overview."}
        {snapshot.status === "ready" && <>Last checked <time dateTime={snapshot.checkedAt.toISOString()}>{snapshot.checkedAt.toLocaleString([], { dateStyle: "medium", timeStyle: "medium" })}</time></>}
      </div>
      {analysis && (
        <div className={styles.liveFindings}>
          <h3>What needs follow-up</h3>
          {analysis.followUps.length ? (
            <ul>{analysis.followUps.map(({ id, title, action, href }) => (
              <li key={id}><Link href={href}>{title} <ArrowUpRight size={14} aria-hidden="true" /></Link><p>{action}</p></li>
            ))}</ul>
          ) : <p>{analysis.unavailable.length ? "No follow-up flags could be confirmed from the available data." : "No follow-up flags in the counts checked."}</p>}
          {analysis.unavailable.length > 0 && <p className={styles.liveUnavailable}>Some counts couldn’t be checked. See the unavailable entries below.</p>}
        </div>
      )}
      {snapshot.status === "ready" && (
        <div className={styles.liveBriefMetrics}>
          {snapshot.metrics.map((metric) => (
            <Link key={metric.label} href={metric.href} className={styles.liveBriefMetric}>
              <span>{metric.label}</span>
              <strong>{metric.count === null ? "Unavailable" : metric.count.toLocaleString()}</strong>
              <small>{metric.source} <ArrowUpRight size={14} aria-hidden="true" /></small>
            </Link>
          ))}
        </div>
      )}
      <p className={styles.liveBriefNotice}>
        <Info size={16} aria-hidden="true" />
        <span><strong>For further clarification:</strong> Open the source dashboard for individual records and next steps, or start with <Link href="/admin">Admin Overview</Link>. {inCeoBrief ? "The simulation brief below is separate." : "This summary uses rules applied to live counts, not AI or simulation data."}</span>
      </p>
    </section>
  );
}
