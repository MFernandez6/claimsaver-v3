"use client";

import type { CSSProperties } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, ClipboardList, Flag, Network } from "lucide-react";
import { AvatarArt } from "./office-map";
import { LiveBrief, type LiveBriefProps } from "./live-brief";
import { chairmanSnapshot, DEPARTMENTS, directReports, OFFICE_BY_ID, PERSON_BY_ID, requestAction, REQUEST_LIMIT, type HQRequest, type PersonId } from "./offices";
import styles from "./hq.module.css";

export function OfficePortrait({ personId, small = false }: { personId: PersonId; small?: boolean }) {
  const person = PERSON_BY_ID[personId];
  return (
    <div className={small ? styles.miniPortrait : styles.portrait} style={{ "--room": OFFICE_BY_ID[person.officeId].color } as CSSProperties}>
      <svg viewBox="0 0 32 34" aria-hidden="true">
        <AvatarArt skin={person.skin} hair={person.hair} color={OFFICE_BY_ID[person.officeId].color} variant={person.variant} portrait />
      </svg>
    </div>
  );
}

export function VisitPerson({ id, onVisit, prefix }: { id: PersonId; onVisit: (id: PersonId) => void; prefix?: string }) {
  const person = PERSON_BY_ID[id];
  return (
    <button className={styles.personButton} type="button" onClick={() => onVisit(id)}>
      <OfficePortrait personId={id} small />
      <span><strong>{person.name}</strong><small>{prefix && `${prefix} · `}{person.title}</small></span>
      <ArrowUpRight size={14} />
    </button>
  );
}

export function OrgChart({ onVisit }: { onVisit: (id: PersonId) => void }) {
  return (
    <section className={styles.activityBoard} aria-labelledby="hq-org-heading">
      <div className={styles.activityHeader}>
        <div><h1 id="hq-org-heading" tabIndex={-1}><Network size={22} /> Org chart</h1><p>Open a team to see who reports to whom. Select a person to visit their desk.</p></div>
      </div>
      <div className={styles.orgTop}>
        <VisitPerson id="chair" onVisit={onVisit} prefix="You" />
        <span><ArrowDownRight size={15} /> Michael reports to you</span>
        <VisitPerson id="ceo" onVisit={onVisit} />
      </div>
      <h3 className={styles.sectionLabel}>Michael’s direct reports</h3>
      <div className={styles.orgGrid}>
        {DEPARTMENTS.map((department) => {
          const lead = PERSON_BY_ID[department.id];
          const [director] = directReports(lead.id);
          const [supervisor] = directReports(director.id);
          const [employee] = directReports(supervisor.id);
          return (
            <details key={department.id} className={styles.orgBranch} style={{ "--room": department.color } as CSSProperties}>
              <summary>
                <OfficePortrait personId={lead.id} small />
                <span><strong>{department.room}</strong><small>{lead.name} · {department.mapLabel}</small></span>
                <ChevronDown size={16} />
              </summary>
              <ol className={styles.orgChain}>
                {[lead, director, supervisor, employee].map((person) => (
                  <li key={person.id}><VisitPerson id={person.id} onVisit={onVisit} /></li>
                ))}
              </ol>
            </details>
          );
        })}
      </div>
    </section>
  );
}

export function ChairmanBrief({ requests, live, onVisit, onAssign, onActivity }: {
  requests: readonly HQRequest[];
  live: LiveBriefProps | null;
  onVisit: (id: PersonId) => void;
  onAssign: () => void;
  onActivity: () => void;
}) {
  const { attention, inFlight, briefed } = chairmanSnapshot(requests);
  return (
    <section className={styles.activityBoard} aria-labelledby="hq-brief-heading">
      <div className={styles.activityHeader}>
        <div><h1 id="hq-brief-heading" tabIndex={-1}><Flag size={22} /> CEO brief</h1><p>{live ? "The latest live snapshot and the separate HQ simulation." : "Preview of the HQ simulation. Live operations are available in the staff console."}</p></div>
      </div>
      {live && <LiveBrief {...live} inCeoBrief />}
      <div className={`${styles.activityHeader} ${styles.simulationBriefHeader}`}>
        <div><h2>Simulation brief</h2><p>Scripted department updates and tasks from this session.</p></div>
        <button type="button" className={styles.secondaryButton} onClick={onAssign}><ClipboardList size={17} /> Assign a task</button>
      </div>
      <div className={styles.chiefNote}>
        <OfficePortrait personId="ceo" />
        <div><strong>Michael Scott <small>CEO</small></strong><p>{DEPARTMENTS.length - attention.length} of {DEPARTMENTS.length} departments are on track. I’m keeping an eye on two things: the clinic pilot still needs a signed agreement, and people are having trouble finding the upload button on their phones.</p></div>
      </div>
      <div className={styles.taskColumns}>
        <section className={styles.taskColumn} aria-label="Needs attention">
          <h3>Needs attention <span>{attention.length}</span></h3>
          {attention.map((office) => (
            <article key={office.id} className={styles.taskCard}>
              <VisitPerson id={office.id} onVisit={onVisit} prefix={office.mapLabel} />
              <p>{office.blocker}</p>
            </article>
          ))}
        </section>
        <section className={styles.taskColumn} aria-label="Task results">
          <h3>Task results <span>{briefed.length}</span></h3>
          {briefed.length === 0 && <p className={styles.emptyColumn}>No results yet. They’ll show up here when Michael reports back on your tasks.</p>}
          {briefed.map((task) => (
            <article key={task.id} className={styles.taskCard}>
              <VisitPerson id={task.route[task.route.length - 1]} onVisit={onVisit} prefix="Completed by" />
              <p>{task.text}</p>
              <p className={styles.result}><strong>Result:</strong> {task.outcome ?? "Completed without a note."}</p>
            </article>
          ))}
          {inFlight.length > 0 && <button className={styles.taskToggle} type="button" onClick={onActivity}>View open tasks <ArrowRight size={15} /></button>}
        </section>
      </div>
      <h3 className={styles.sectionLabel}>Department updates</h3>
      <div className={styles.orgGrid}>
        {DEPARTMENTS.map((office) => (
          <article key={office.id} className={styles.executiveReport}>
            <VisitPerson id={office.id} onVisit={onVisit} prefix={office.mapLabel} />
            <p>{office.briefing}</p>
            <span className={styles.status} data-watch={office.status === "Needs attention"}><i /> {office.status}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

export type TaskActions = {
  onAdvance: (task: HQRequest, follow?: boolean) => void;
  outcomeDrafts: Record<string, string>;
  onOutcomeChange: (id: string, value: string) => void;
};

export function TaskCard({ task, actions, onVisit, onDesk, follow = false }: {
  task: HQRequest;
  actions: TaskActions;
  onVisit: (id: PersonId) => void;
  onDesk?: (id: PersonId) => void;
  follow?: boolean;
}) {
  const assignee = PERSON_BY_ID[task.route[task.route.length - 1]];
  const holder = PERSON_BY_ID[task.route[task.step]];
  const done = task.phase === "briefed";
  const ready = task.phase === "delegating" && task.step === task.route.length - 1;
  return (
    <article className={styles.taskCard}>
      <div className={styles.taskMeta}><strong>For {assignee.name}</strong><span>{done ? "In the CEO brief" : task.phase === "reporting" ? "Reporting back" : ready ? "Ready to complete" : "Passing it down"}</span></div>
      <p>{task.text}</p>
      <ol className={styles.requestRoute} aria-label={`Reporting route for task ${task.id}`}>
        {task.route.map((id, index) => (
          <li key={id}><button type="button" aria-current={!done && index === task.step ? "step" : undefined} onClick={() => onVisit(id)}>{PERSON_BY_ID[id].name}</button></li>
        ))}
      </ol>
      {ready && (
        <label className={styles.outcome}>
          Result (optional)
          <textarea rows={2} maxLength={REQUEST_LIMIT} value={actions.outcomeDrafts[task.id] ?? ""} onChange={(event) => actions.onOutcomeChange(task.id, event.currentTarget.value)} placeholder={`What did ${assignee.name.split(" ")[0]} find?`} />
        </label>
      )}
      {task.outcome && <p className={styles.result}><strong>Result:</strong> {task.outcome}</p>}
      <div className={styles.taskActions}>
        <button type="button" className={styles.taskToggle} onClick={() => actions.onAdvance(task, follow)}>{requestAction(task)} <ArrowRight size={15} /></button>
        {!done && onDesk && <button type="button" className={styles.textButton} onClick={() => onDesk(holder.id)}>Go to {holder.name.split(" ")[0]}’s desk <ArrowUpRight size={14} /></button>}
      </div>
    </article>
  );
}

export function ActivityBoard({ requests, actions, onVisit, onDesk, onAssign, onBrief }: {
  requests: readonly HQRequest[];
  actions: TaskActions;
  onVisit: (id: PersonId) => void;
  onDesk: (id: PersonId) => void;
  onAssign: () => void;
  onBrief: () => void;
}) {
  const { inFlight, briefed } = chairmanSnapshot(requests);
  function column(label: string, tasks: HQRequest[]) {
    return (
      <section className={styles.taskColumn} aria-label={label}>
        <h3>{label} <span>{tasks.length}</span></h3>
        {tasks.length === 0 && <p className={styles.emptyColumn}>{label === "Open tasks" ? "No open tasks." : "Nothing in the CEO brief yet."}</p>}
        {tasks.map((task) => <TaskCard key={task.id} task={task} actions={actions} onVisit={onVisit} onDesk={onDesk} />)}
      </section>
    );
  }
  return (
    <section className={styles.activityBoard} aria-labelledby="hq-activity-heading">
      <div className={styles.activityHeader}>
        <div><h1 id="hq-activity-heading" tabIndex={-1}><ClipboardList size={22} /> Task board</h1><p>See who has each task and follow the result back to Michael.</p></div>
        <button type="button" className={styles.secondaryButton} onClick={requests.length ? onAssign : onBrief}>{requests.length ? <ClipboardList size={17} /> : <Flag size={17} />}{requests.length ? "Assign a task" : "Read the CEO brief"}</button>
      </div>
      {requests.length ? (
        <div className={styles.taskColumns}>{column("Open tasks", inFlight)}{column("In the CEO brief", briefed)}</div>
      ) : (
        <div className={styles.emptyState}>
          <div><ClipboardList size={26} /></div>
          <h3>No tasks yet</h3>
          <p>Assign a task through Michael to see how it moves from desk to desk.</p>
          <button type="button" className={styles.secondaryButton} onClick={onAssign}>Assign a task <ArrowRight size={15} /></button>
        </div>
      )}
    </section>
  );
}
