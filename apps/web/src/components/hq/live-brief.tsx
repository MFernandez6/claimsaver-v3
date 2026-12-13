"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Info, RefreshCw } from "lucide-react";
import { webApi } from "@/lib/api/client";
import { loadLiveBrief, type BriefMetric } from "./live-brief-data";
import styles from "./hq.module.css";

type Snapshot =
  | { status: "loading" | "error" }
  | { status: "ready"; metrics: BriefMetric[]; checkedAt: Date };

export function LiveBrief() {
  const [snapshot, setSnapshot] = useState<Snapshot>({ status: "loading" });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    loadLiveBrief(webApi.get).then(
      (metrics) => {
        if (active) setSnapshot({ status: "ready", metrics, checkedAt: new Date() });
      },
      () => {
        if (active) setSnapshot({ status: "error" });
      },
    );
    return () => { active = false; };
  }, [revision]);

  return (
    <section className={styles.liveBrief} aria-labelledby="hq-live-brief-heading">
      <div className={styles.liveBriefHeader}>
        <div>
          <h2 id="hq-live-brief-heading">Live operations</h2>
          <p>Current counts from your ClaimSaver+ admin dashboards.</p>
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          disabled={snapshot.status === "loading"}
          onClick={() => {
            setSnapshot({ status: "loading" });
            setRevision((value) => value + 1);
          }}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <div className={styles.liveBriefStatus} role="status">
        {snapshot.status === "loading" && "Checking the admin dashboards…"}
        {snapshot.status === "error" && "Live counts are unavailable. Try refreshing or open Admin Overview."}
        {snapshot.status === "ready" && <>Last checked <time dateTime={snapshot.checkedAt.toISOString()}>{snapshot.checkedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></>}
      </div>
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
        <span><strong>For further clarification:</strong> Open the source dashboard for individual records and next steps, or start with <Link href="/admin">Admin Overview</Link>. The simulated CEO updates below are separate from these live counts.</span>
      </p>
    </section>
  );
}
