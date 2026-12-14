"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent } from "react";
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight, CircleCheck,
  CircleHelp, ClipboardList, Flag, Layers3, LayoutGrid, MapPin, MessageCircle, Network, Search, Send, X,
} from "lucide-react";
import { webApi } from "@/lib/api/client";
import { ActivityBoard, ChairmanBrief, OfficePortrait, OrgChart, TaskCard, VisitPerson, type TaskActions } from "./boardroom";
import { LiveAnalysis } from "./live-brief";
import { loadLiveBrief } from "./live-brief-data";
import { createLiveBriefSession } from "./live-brief-session";
import { OfficeMap } from "./office-map";
import { WebsiteDeskPages, WebsiteDirectory } from "./website-directory";
import {
  advanceRequest, chairmanSnapshot, createRequest, DEPARTMENTS, directReports, findPeople, FLOORS, inferTopic, OFFICE_BY_ID, OFFICES,
  officeReply, PEOPLE, PERSON_BY_ID, personalFocus, PROMPTS, reportingChain, requestText, REQUEST_LIMIT, WEBSITE_PROMPT,
  type BriefingTopic, type FloorId, type HQRequest, type PersonId,
} from "./offices";
import styles from "./hq.module.css";

type Message = { id: string; speaker: "user" | "office"; text: string };
type Threads = Partial<Record<PersonId, Message[]>>;
type Mode = "ask" | "assign";
type View = "map" | "org" | "brief" | "analysis" | "activity";
type Assignee = Exclude<PersonId, "chair">;
type DeskTab = "conversation" | "people" | "tasks";
const VIEW_HEADINGS: Record<View, string> = {
  map: "hq-map-heading", org: "hq-org-heading", brief: "hq-brief-heading", analysis: "hq-analysis-heading", activity: "hq-activity-heading",
};

function OfficeDesk({ selected, messages, requests, onSelect, onSend, onActivity, onBrief, onOrg, headingRef, initialMode, tab, setTab, actions }: {
  selected: PersonId;
  messages: Message[];
  requests: HQRequest[];
  onSelect: (id: PersonId) => void;
  onSend: (text: string, mode: Mode, assignee: Assignee, topic?: BriefingTopic) => void;
  onActivity: () => void;
  onBrief: () => void;
  onOrg: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  initialMode: Mode;
  tab: DeskTab;
  setTab: (tab: DeskTab) => void;
  actions: TaskActions;
}) {
  const person = PERSON_BY_ID[selected];
  const office = OFFICE_BY_ID[person.officeId];
  const [mode, setMode] = useState<Mode>(initialMode);
  const [assignee, setAssignee] = useState<Assignee>(selected === "chair" ? "ceo" : selected);
  const [draft, setDraft] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const assigneeId = useId();
  const manager = person.reportsTo;
  const reports = directReports(selected);
  const chain = reportingChain(selected);
  const prompts = office.pages ? [WEBSITE_PROMPT, ...PROMPTS] : PROMPTS;

  useEffect(() => {
    if (history.current && messages.length) history.current.scrollTop = history.current.scrollHeight;
  }, [messages.length, tab]);

  useEffect(() => {
    if (initialMode === "assign") input.current?.focus();
  }, [initialMode]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = requestText(draft);
    if (!text) return;
    onSend(text, mode, assignee);
    setDraft("");
  }

  return (
    <aside className={styles.inspector} aria-labelledby="hq-office-heading">
      <div className={styles.identity}>
        <OfficePortrait personId={selected} />
        <div>
          <h2 id="hq-office-heading" tabIndex={-1} ref={headingRef}>{person.name}</h2>
          <p>{person.title}{selected === "chair" ? " · You" : ""}</p>
        </div>
      </div>
      <div className={styles.officeMeta}>
        <span className={styles.roomChip}><MapPin size={13} /> {office.room}</span>
        {selected !== "chair" && <span className={styles.status} data-watch={office.status === "Needs attention"}><i /> {office.status}</span>}
      </div>
      {office.pages && <WebsiteDeskPages pages={office.pages} />}
      <div className={styles.deskTabs} role="group" aria-label="Desk views">
        <button type="button" aria-pressed={tab === "conversation"} onClick={() => setTab("conversation")}><MessageCircle size={16} /> {selected === "chair" ? "My office" : "Chat"}</button>
        <button type="button" aria-pressed={tab === "people"} onClick={() => setTab("people")}><Network size={16} /> Team</button>
        <button type="button" aria-pressed={tab === "tasks"} onClick={() => setTab("tasks")}><ClipboardList size={16} /> Tasks {requests.length > 0 && <span>{requests.length}</span>}</button>
      </div>
      {tab === "people" && <div className={styles.officeBody}>
        <h3 className={styles.deskHeading}>Reporting line</h3>
        <ol className={styles.deskChain} aria-label="Chain of command">
          {chain.map((id) => {
            const member = PERSON_BY_ID[id];
            const label = member.level === "Executive" ? OFFICE_BY_ID[member.officeId].mapLabel : member.level;
            return <li key={id}>{id === selected ? <span aria-current="location">{label}</span> : <button type="button" onClick={() => onSelect(id)} title={member.name}>{label}</button>}</li>;
          })}
        </ol>
        <div className={styles.deskPeople}>
          {manager && <VisitPerson id={manager} onVisit={onSelect} prefix="Reports to" />}
          {reports.length <= 1 && reports.map((report) => <VisitPerson key={report.id} id={report.id} onVisit={onSelect} prefix="Direct report" />)}
          {reports.length > 1 && <button className={styles.briefLink} type="button" onClick={onOrg}><Network size={16} /> See Michael’s direct reports <ArrowUpRight size={15} /></button>}
        </div>
        {selected !== "chair" && <button type="button" className={styles.handoff} onClick={() => onSelect(office.next)}>
          <span className={styles.handoffIcon}><ArrowDownRight size={17} /></span>
          <span><small>Working with</small><strong>{OFFICE_BY_ID[office.next].room}</strong></span>
          <ChevronRight className={styles.handoffArrow} size={16} />
        </button>}
      </div>}
      {tab === "tasks" && <div className={styles.officeBody} aria-label="Tasks at this desk">
        {requests.length ? <>
          <p className={styles.deskHint}>Follow a task to the next desk as you pass it along.</p>
          {requests.map((task) => <TaskCard key={task.id} task={task} actions={actions} onVisit={onSelect} follow />)}
        </> : <p className={styles.deskHint}>No tasks are waiting at this desk.</p>}
        <button className={styles.textButton} type="button" onClick={onActivity}>Open task board <ArrowUpRight size={15} /></button>
      </div>}
      {tab === "conversation" && <>
      <div className={styles.officeBody}>
        {(selected === "ceo" || selected === "chair") && <button className={styles.briefLink} type="button" onClick={onBrief}><Flag size={16} /> Read the CEO brief <ArrowUpRight size={15} /></button>}
        <div className={styles.conversation} ref={history} role="log" aria-label={`${person.name} conversation`}>
          <div className={styles.chatLine}>
            <div className={styles.bubble}><strong>{selected === "chair" ? "Your desk" : "Today"}</strong><p>{selected === office.id ? office.briefing : personalFocus(person)}</p></div>
          </div>
          {messages.map((message) => (
            <div key={message.id} className={styles.chatLine} data-user={message.speaker === "user"}>
              {message.speaker === "office" && <OfficePortrait personId={selected} small />}
              <div className={styles.bubble}><strong>{message.speaker === "user" ? "You" : person.name.split(" ")[0]}</strong><p>{message.text}</p></div>
            </div>
          ))}
        </div>
        {selected !== "chair" && <div className={styles.prompts} aria-label="Suggested questions">
          {prompts.map(({ label, topic }) => (
            <button type="button" key={topic} onClick={() => onSend(label, "ask", assignee, topic)}>{label}</button>
          ))}
        </div>}
        <div className={styles.metric}><Activity size={17} /><div><strong>{office.metric.value}</strong><span>{office.metric.label}</span></div></div>
        {selected === "chair" && <VisitPerson id="ceo" onVisit={onSelect} prefix="Your direct report" />}
      </div>
      {selected !== "chair" && <form className={styles.compose} onSubmit={submit}>
        <div className={styles.composeTop}>
          <div className={styles.composeModes} role="group" aria-label="Message type">
            <button type="button" aria-pressed={mode === "ask"} onClick={() => { setMode("ask"); input.current?.focus(); }}><MessageCircle size={15} /> Ask a question</button>
            <button type="button" aria-pressed={mode === "assign"} onClick={() => { setMode("assign"); input.current?.focus(); }}><ClipboardList size={15} /> Assign a task</button>
          </div>
        </div>
        {mode === "assign" && (
          <div className={styles.assignee}>
            <label htmlFor={assigneeId}>Assign to</label>
            <select id={assigneeId} value={assignee} onChange={(event) => setAssignee(event.target.value as Assignee)}>
              <option value="ceo">Michael Scott · CEO</option>
              {DEPARTMENTS.map((department) => (
                <optgroup key={department.id} label={`${department.mapLabel} · ${department.room}`}>
                  {PEOPLE.filter((entry) => entry.officeId === department.id).map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {entry.level}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
        <div className={styles.inputRow}>
          <input
            ref={input}
            aria-label={mode === "ask" ? "Your question" : "Task description"}
            placeholder={mode === "ask" ? `Ask ${person.name.split(" ")[0]}…` : "What should they do?"}
            maxLength={REQUEST_LIMIT}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          <button type="submit" disabled={!draft.trim()} aria-label={mode === "ask" ? "Send question" : "Send task to Michael"}><Send size={18} /></button>
        </div>
        {mode === "assign" && <p className={styles.composeNote}>Michael gets every task first, then passes it down to the right person.</p>}
      </form>}
      </>}
    </aside>
  );
}

function FindPerson({ onVisit }: { onVisit: (id: PersonId) => void }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const matches = findPeople(query);

  function choose(id: PersonId) {
    setQuery("");
    onVisit(id);
  }

  return (
    <div className={styles.findPerson} onKeyDown={(event) => {
      if (event.key === "Escape" && query) {
        event.preventDefault();
        setQuery("");
        search.current?.focus();
      }
    }}>
      <form className={styles.findInput} role="search" aria-label="Find a person" onSubmit={(event) => {
        event.preventDefault();
        if (matches[0]) choose(matches[0].id);
      }}>
        <Search size={17} />
        <input ref={search} aria-label="Search by name, role, team, or web address" placeholder="Find a person or URL…" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
        {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); search.current?.focus(); }}><X size={17} /></button>}
      </form>
      {query.trim() && <div className={styles.findResults}>
        <p role="status">{matches.length ? `${matches.length} ${matches.length === 1 ? "match" : "matches"}` : "No matches. Try Pam, CFO, or /clinic-demo."}</p>
        {matches.slice(0, 6).map((person) => <VisitPerson key={person.id} id={person.id} onVisit={choose} />)}
        {matches.length > 6 && <p>Showing the first 6. Type more to narrow the results.</p>}
      </div>}
    </div>
  );
}

export function ClaimSaverHQ({ preview = false }: { preview?: boolean }) {
  const [selected, setSelected] = useState<PersonId>("ceo");
  const [view, setView] = useState<View>("map");
  const [liveSession] = useState(() => createLiveBriefSession((signal) =>
    loadLiveBrief((path) => webApi.get(path, { cache: "no-store", signal }))));
  const liveSnapshot = useSyncExternalStore(liveSession.subscribe, liveSession.getSnapshot, liveSession.getSnapshot);
  useEffect(() => liveSession.cancel, [liveSession]);
  const live = preview ? null : { snapshot: liveSnapshot, onRefresh: () => { void liveSession.refresh(); } };
  const [deskMode, setDeskMode] = useState<Mode>("ask");
  const [deskTab, setDeskTab] = useState<DeskTab>("conversation");
  const [routes, setRoutes] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [threads, setThreads] = useState<Threads>({});
  const [requests, setRequests] = useState<HQRequest[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [notice, setNotice] = useState<{ text: string; link: "tasks" | "brief" } | null>(null);
  const [outcomeDrafts, setOutcomeDrafts] = useState<Record<string, string>>({});
  const sequence = useRef(0);
  const taskSequence = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const markerId = `hq-handoff${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { attention, inFlight } = chairmanSnapshot(requests);
  const person = PERSON_BY_ID[selected];
  const floor = FLOORS.find((item) => item.id === OFFICE_BY_ID[person.officeId].floor)!;
  const floorOffices = OFFICES.filter((office) => office.floor === floor.id);

  function showView(destination: View) {
    if (destination === "brief" && live) void liveSession.refresh("if-idle");
    if (view === destination) return;
    setView(destination);
    requestAnimationFrame(() => {
      const target = document.getElementById(VIEW_HEADINGS[destination]);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "nearest" });
    });
  }

  function openLiveAnalysis() {
    live?.onRefresh();
    showView("analysis");
  }

  function focusDesk() {
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  }

  function visit(id: PersonId, source: "map" | "panel" | "lift", tab: DeskTab = "conversation") {
    if (OFFICE_BY_ID[PERSON_BY_ID[id].officeId].floor !== floor.id) setZoom(1);
    setSelected(id);
    setDeskMode("ask");
    setDeskTab(tab);
    setView("map");
    if (source === "panel") focusDesk();
  }

  function selectFloor(id: FloorId) {
    if (id === floor.id) return;
    const first = id === "executive" ? "ceo" : OFFICES.find((office) => office.floor === id)?.id;
    if (first) visit(first, "lift");
  }

  function openAssignment() {
    visit("ceo", "lift");
    setDeskMode("assign");
  }

  function send(text: string, mode: Mode, assignee: Assignee, topic?: BriefingTopic) {
    if (mode === "assign") {
      const task = createRequest(String(++taskSequence.current), text, assignee);
      setRequests((current) => [task, ...current]);
      setNotice({ text: assignee === "ceo" ? "Michael has your task." : `Michael has your task for ${PERSON_BY_ID[assignee].name}.`, link: "tasks" });
      visit("ceo", "panel", "tasks");
      return;
    }
    const id = String(++sequence.current);
    const reply = officeReply(selected, topic ?? inferTopic(text), requests);
    setThreads((current) => ({
      ...current,
      [selected]: [...(current[selected] ?? []), { id: `${id}-ask`, speaker: "user", text }, { id: `${id}-reply`, speaker: "office", text: reply }],
    }));
  }

  function moveInstruction(task: HQRequest, follow = false) {
    const next = advanceRequest(task, outcomeDrafts[task.id]);
    setRequests((current) => current.map((entry) => entry.id === task.id ? next : entry));
    if (outcomeDrafts[task.id] !== undefined) setOutcomeDrafts((current) => {
      const drafts = { ...current };
      delete drafts[task.id];
      return drafts;
    });
    if (next.phase === "briefed") {
      setNotice({ text: "Michael added the result to your brief.", link: "brief" });
      if (follow) focusDesk();
    } else {
      const holder = next.route[next.step];
      setAnnouncement(`Task ${task.id} is now with ${PERSON_BY_ID[holder].name}.`);
      if (follow) visit(holder, "panel", "tasks");
    }
  }

  const tasksHere = requests.filter((task) => task.phase !== "briefed" && task.route[task.step] === selected);
  const actions: TaskActions = {
    onAdvance: moveInstruction,
    outcomeDrafts,
    onOutcomeChange: (id, value) => setOutcomeDrafts((current) => ({ ...current, [id]: value })),
  };

  return (
    <div className={`${styles.hq} ${preview ? styles.preview : ""}`}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <span className={styles.brandMark}>
              <Image src="/images/brand/claimsaver-plus-mark.png" alt="" width={128} height={125} priority />
            </span>
            <div><strong>ClaimSaver<span>+</span></strong><small>Company HQ</small></div>
          </div>
          <nav className={styles.nav} aria-label="HQ views">
            <button type="button" aria-pressed={view === "map"} onClick={() => showView("map")}><LayoutGrid size={16} /> Office map</button>
            <button type="button" aria-pressed={view === "org"} onClick={() => showView("org")}><Network size={16} /> Org chart</button>
            <button type="button" aria-pressed={view === "brief"} onClick={() => showView("brief")}><Flag size={16} /> CEO brief</button>
            <button type="button" className={styles.liveNav} aria-pressed={view === "analysis"} onClick={openLiveAnalysis}><Activity size={16} /> Live analysis</button>
            <button type="button" aria-pressed={view === "activity"} onClick={() => showView("activity")}><ClipboardList size={16} /> Tasks {inFlight.length > 0 && <span>{inFlight.length}</span>}</button>
          </nav>
          <div className={styles.headerRight}>
            {!preview && <Link className={styles.adminLink} href="/admin"><ArrowLeft size={14} /> Admin</Link>}
            <span className={styles.demoBadge}><i /> Simulation</span>
          </div>
        </div>
      </header>
      <div className={styles.body}>
        {view === "map" && <div className={styles.hero}>
          <div>
            <div className={styles.heroEyebrow}>{PERSON_BY_ID.chair.name} · Chairman</div>
            <h1 id="hq-map-heading" tabIndex={-1}>Welcome to HQ</h1>
            <p>Walk the floor, talk to your team, or ask Michael what needs your attention.</p>
          </div>
          <div className={styles.heroStats} aria-label="Simulation snapshot">
            <div><strong>{DEPARTMENTS.length}</strong><span>Departments</span></div>
            <button type="button" onClick={() => showView("brief")}><strong>{attention.length}</strong><span>Need attention</span></button>
            <button type="button" onClick={() => showView("activity")}><strong>{inFlight.length}</strong><span>Open tasks</span></button>
          </div>
        </div>}
        <div className={styles.srOnly} role="status">{announcement}</div>
        {notice && <div className={styles.notice}>
          <CircleCheck size={18} />
          <p role="status">{notice.text}</p>
          <button type="button" className={styles.textButton} onClick={() => { showView(notice.link === "tasks" ? "activity" : "brief"); setNotice(null); }}>{notice.link === "tasks" ? "Open task board" : "Read the CEO brief"} <ArrowRight size={15} /></button>
          <button type="button" className={styles.dismiss} aria-label="Dismiss update" onClick={() => setNotice(null)}><X size={17} /></button>
        </div>}
        {view === "map" ? (
          <div className={styles.layout}>
            <section className={styles.mapCard} aria-labelledby="hq-floor-heading">
              <div className={styles.mapHeader}>
                <div className={styles.mapHeaderIcon}><Layers3 size={24} /></div>
                <div><h2 id="hq-floor-heading">{floor.label} floor</h2><p>{floor.description}</p></div>
                <FindPerson onVisit={(id) => visit(id, "panel")} />
              </div>
              <div className={styles.elevator} role="group" aria-label="Elevator">
                <span><Layers3 size={15} /> Elevator</span>
                {FLOORS.map((item) => <button key={item.id} type="button" aria-pressed={item.id === floor.id} onClick={() => selectFloor(item.id)}><b>{item.number}</b>{item.label}</button>)}
              </div>
              {floor.id === "website" && <WebsiteDirectory offices={floorOffices} onVisit={(id) => visit(id, "panel")} />}
              <OfficeMap floor={floor.id} floorNumber={floor.number} offices={floorOffices} selected={person} onSelect={(id) => visit(id, "map")} onTalk={focusDesk} routes={routes} onToggleRoutes={() => setRoutes((current) => !current)} zoom={zoom} setZoom={setZoom} markerId={markerId} />
              <div className={styles.walkBar}>
                <div><p><MapPin size={15} /> {OFFICE_BY_ID[person.officeId].room}</p><small>Select an office or use the arrow keys to walk.</small></div>
                <button className={styles.secondaryButton} type="button" onClick={focusDesk}>{selected === "chair" ? "Open my desk" : `Open ${person.name.split(" ")[0]}’s desk`} <ArrowRight size={16} /></button>
              </div>
              <div className={styles.directory} role="group" aria-label="Office directory">
                {floorOffices.map((office) => (
                  <button type="button" key={office.id} onClick={() => visit(office.id, "map")} aria-pressed={office.id === person.officeId} style={{ "--room": office.color } as CSSProperties}>
                    <i /><span>{office.room}</span>{office.status === "Needs attention" && <span className={styles.srOnly}> — Needs attention</span>}
                  </button>
                ))}
              </div>
              <div className={styles.suite}>
                <h3 className={styles.deskHeading}>People in this office</h3>
                <div className={styles.suitePeople}>
                  {PEOPLE.filter((member) => member.officeId === person.officeId).map((member) => (
                    <button className={styles.suitePerson} key={member.id} type="button" aria-pressed={member.id === selected} onClick={() => visit(member.id, "panel")}>
                      <OfficePortrait personId={member.id} small /><span><strong>{member.name}</strong><small>{member.level}</small></span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
            <OfficeDesk key={`${selected}-${deskMode}`} selected={selected} initialMode={deskMode} messages={threads[selected] ?? []} requests={tasksHere} onSelect={(id) => visit(id, "panel")} onSend={send} onActivity={() => showView("activity")} onBrief={() => showView("brief")} onOrg={() => showView("org")} headingRef={heading} tab={deskTab} setTab={setDeskTab} actions={actions} />
          </div>
        ) : view === "org" ? <OrgChart onVisit={(id) => visit(id, "panel")} />
          : view === "brief" ? <ChairmanBrief requests={requests} live={live} onVisit={(id) => visit(id, "panel")} onAssign={openAssignment} onActivity={() => showView("activity")} />
          : view === "analysis" ? <LiveAnalysis live={live} onBrief={() => showView("brief")} />
          : <ActivityBoard requests={requests} actions={actions} onVisit={(id) => visit(id, "panel")} onDesk={(id) => visit(id, "panel", "tasks")} onAssign={openAssignment} onBrief={() => showView("brief")} />}
        <p className={styles.footer}><CircleHelp size={16} /> An unofficial Office-themed simulation. Tasks and chats reset when you leave HQ.</p>
      </div>
    </div>
  );
}
