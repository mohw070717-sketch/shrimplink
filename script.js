// ShrimpLink page logic. The manual forms on index.html and the agent tools in
// site-actions.js call the same App.page methods, so both share one set of rules.
// Everything here is a read-only calculation: nothing is sent anywhere, no account
// is created, and no entry is submitted.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Parse a YYYY-MM-DD date as UTC midnight, or return null. */
function parseDate(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return null;
  // Reject overflow dates such as 2027-02-31.
  if (date.getUTCMonth() !== Number(match[2]) - 1 || date.getUTCDate() !== Number(match[3])) return null;
  return date;
}

/** Format a Date as YYYY-MM-DD (UTC). */
function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

/** Today's date as YYYY-MM-DD in the visitor's local timezone. */
function todayString(now = new Date()) {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60 * 1000);
  return formatDate(local);
}

/** Whole days from one YYYY-MM-DD date to another (negative when past). */
function daysBetween(from, to) {
  return Math.round((parseDate(to) - parseDate(from)) / DAY_MS);
}

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

class ShrimpLinkPage {
  /** The three agents this site publishes, as shown on the page. */
  static AGENTS = [
    {
      id: "competition_scout",
      name: "Competition Scout",
      nameZh: "竞赛侦察",
      emoji: "🔭",
      summary: "Check a competition's eligibility, fee and deadline before you spend time on it.",
      tool: "website_check_competition",
    },
    {
      id: "deadline_guardian",
      name: "Deadline Guardian",
      nameZh: "截止守护",
      emoji: "⏰",
      summary: "Turn one deadline into a countdown and a dated, phased action plan.",
      tool: "website_plan_deadline",
    },
    {
      id: "video_workflow_coach",
      name: "Video Workflow Coach",
      nameZh: "视频教练",
      emoji: "🎬",
      summary: "Turn a topic into a six-step AI short-video workflow with copy-paste prompts.",
      tool: "website_plan_video",
    },
  ];

  /** What this site cannot do, stated plainly for visitors and agents. */
  static NOT_SUPPORTED = [
    "It does not register you for any competition or submit any entry.",
    "It does not look up live competition rules, prizes or deadlines; you supply the facts and it checks them.",
    "It does not generate or upload videos; it writes the workflow and prompts you run yourself.",
    "It stores nothing on a server. The chat uses the LLM provider and key you choose in the settings.",
  ];

  /** Read the site's public facts: agents, tools, limits and today's date. */
  getState() {
    return {
      ok: true,
      site: "ShrimpLink: An Open Agentic Web for Campus Creators",
      author: "Hovan",
      today: todayString(),
      agents: ShrimpLinkPage.AGENTS,
      notSupported: ShrimpLinkPage.NOT_SUPPORTED,
      feeFlagCny: 100,
    };
  }

  /**
   * Competition Scout: check eligibility facts the visitor supplies.
   * Args: name, deadline (YYYY-MM-DD), entryFeeCny (number, optional),
   * excludesChina (boolean), prize (string, optional), today (optional, for tests).
   * Returns a verdict with transparent reasons and a registration checklist,
   * or {ok:false, reason, field} when the input cannot be checked.
   */
  checkCompetition(args = {}) {
    const name = cleanText(args.name, 120);
    if (!name) return { ok: false, reason: "Give the competition name first.", field: "name" };
    if (!parseDate(args.deadline)) {
      return { ok: false, reason: "Give the deadline as YYYY-MM-DD.", field: "deadline" };
    }
    const today = parseDate(args.today) ? args.today : todayString();
    const fee = args.entryFeeCny === undefined || args.entryFeeCny === null || args.entryFeeCny === ""
      ? null
      : Number(args.entryFeeCny);
    if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
      return { ok: false, reason: "The entry fee must be a number of yuan, 0 or more.", field: "entryFeeCny" };
    }
    const excludesChina = args.excludesChina === true;
    const prize = cleanText(args.prize, 120);
    const daysLeft = daysBetween(today, args.deadline);

    const reasons = [];
    let score = 100;
    if (excludesChina) {
      score = 0;
      reasons.push("The rules exclude residents of China, so an entry from China cannot win a prize. Do not enter.");
    }
    if (daysLeft < 0) {
      score = 0;
      reasons.push(`The deadline ${args.deadline} has already passed (${-daysLeft} day(s) ago).`);
    } else if (daysLeft <= 2) {
      score -= 45;
      reasons.push(`Only ${daysLeft} day(s) left: entering now means submitting whatever already exists.`);
    } else if (daysLeft <= 7) {
      score -= 25;
      reasons.push(`${daysLeft} days left: tight, but workable if the project is mostly done.`);
    } else if (daysLeft <= 21) {
      score -= 10;
      reasons.push(`${daysLeft} days left: enough for one focused build-and-polish cycle.`);
    } else {
      reasons.push(`${daysLeft} days left: comfortable runway.`);
    }
    if (fee === null) {
      score -= 10;
      reasons.push("Entry fee not confirmed yet. Check the official rules before registering; this site flags fees over ¥100.");
    } else if (fee > 100) {
      score -= 35;
      reasons.push(`Entry fee ¥${fee} is over this site's ¥100 flag. Only pay it if the prize and fit are clearly worth it.`);
    } else if (fee > 0) {
      reasons.push(`Entry fee ¥${fee} is within the ¥100 flag.`);
    } else {
      reasons.push("Free to enter.");
    }
    if (prize) reasons.push(`Stated prize: ${prize}. Confirm it on the official rules page; prizes are often quoted as a total pool.`);
    score = Math.max(0, Math.min(100, score));

    const verdict = score === 0
      ? "Do not enter"
      : score >= 75
        ? "Worth entering"
        : score >= 45
          ? "Enter only if the project already fits"
          : "Probably skip";

    return {
      ok: true,
      competition: name,
      deadline: args.deadline,
      today,
      daysLeft,
      entryFeeCny: fee,
      excludesChina,
      prize: prize || null,
      score,
      verdict,
      reasons,
      checklist: [
        "Read the official rules page yourself: eligibility countries, age, team size, and who may receive a prize.",
        "Confirm the deadline in your own timezone and set your personal deadline one day earlier.",
        "Confirm the entry fee and what it covers before paying anything.",
        "Check what must be submitted: public URL, screenshots, demo video, source files, and in which language.",
        "Check the AI-use rules: whether AI-generated work is allowed and how it must be labelled.",
        "Save the rules page and your registration confirmation as screenshots.",
      ],
    };
  }

  /**
   * Deadline Guardian: countdown plus a dated phased plan.
   * Args: title, deadline (YYYY-MM-DD), today (optional, for tests).
   */
  planDeadline(args = {}) {
    const title = cleanText(args.title, 120) || "Your deadline";
    if (!parseDate(args.deadline)) {
      return { ok: false, reason: "Give the deadline as YYYY-MM-DD.", field: "deadline" };
    }
    const today = parseDate(args.today) ? args.today : todayString();
    const daysLeft = daysBetween(today, args.deadline);
    if (daysLeft < 0) {
      return {
        ok: true,
        title,
        deadline: args.deadline,
        today,
        daysLeft,
        status: "passed",
        summary: `${title} was due ${args.deadline}, ${-daysLeft} day(s) ago. Check whether a late window or a next edition exists instead of polishing this entry.`,
        phases: [],
      };
    }
    const start = parseDate(today).getTime();
    const at = (fraction) => formatDate(new Date(start + Math.round(daysLeft * fraction) * DAY_MS));
    const phases = [
      { phase: "Research and rules check", from: today, to: at(0.2), tasks: ["Read the official rules end to end", "List every required deliverable and format", "Decide the smallest version that can win"] },
      { phase: "Draft and prototype", from: at(0.2), to: at(0.5), tasks: ["Build the rough end-to-end version", "Write the project description while it is fresh", "Collect screenshots of the rough version"] },
      { phase: "Build and polish", from: at(0.5), to: at(0.8), tasks: ["Finish the core features", "Fix the worst visual and wording problems", "Test on a phone and a desktop browser"] },
      { phase: "Demo and submission pack", from: at(0.8), to: at(0.95), tasks: ["Record the demo video and upload it", "Take final screenshots", "Fill every submission field, then re-read them"] },
      { phase: "Submit early", from: at(0.95), to: args.deadline, tasks: ["Submit at least one day before the deadline", "Screenshot the confirmation", "Keep the remaining time only for fixing a rejected upload"] },
    ];
    const status = daysLeft === 0 ? "due today" : daysLeft <= 2 ? "critical" : daysLeft <= 7 ? "tight" : "on track";
    return {
      ok: true,
      title,
      deadline: args.deadline,
      today,
      daysLeft,
      status,
      summary: `${title} is due ${args.deadline}: ${daysLeft} day(s) left (${status}). Personal submit-by date: ${formatDate(new Date(parseDate(args.deadline).getTime() - DAY_MS))}.`,
      phases,
    };
  }

  /**
   * Video Workflow Coach: six-step workflow plus a five-segment timing plan.
   * Args: topic, durationSeconds (25-45, optional, default 35).
   */
  planVideo(args = {}) {
    const topic = cleanText(args.topic, 160);
    if (!topic) return { ok: false, reason: "Give the video topic first.", field: "topic" };
    let duration = Number(args.durationSeconds);
    if (!Number.isFinite(duration) || duration <= 0) duration = 35;
    duration = Math.max(25, Math.min(45, Math.round(duration)));

    const steps = [
      {
        step: 1,
        name: "Finished result first",
        do: `Show the finished result of "${topic}" in the first 3 seconds, before any explanation.`,
        prompt: `Write 5 opening hooks (under 15 words each) for a vertical short video about "${topic}". Each hook must show the finished result first and promise one clear payoff. Plain spoken language, no jargon.`,
      },
      {
        step: 2,
        name: "Script and voiceover",
        do: "Write the spoken script first; every later shot follows it.",
        prompt: `Write a ${duration}-second spoken script about "${topic}" for a beginner audience. Five parts: 0-3s result and hook, then the painful failure, then step-by-step teaching (each step: what to type, what you get), then failure-vs-success comparison, then a closing call to action. Short spoken sentences only.`,
      },
      {
        step: 3,
        name: "Visuals and generation prompts",
        do: "One visual per script line: clean screen recording plus AI-generated result shots.",
        prompt: `For a vertical 9:16 video about "${topic}", write one image-generation prompt and one video-generation prompt per script part, plus a shared negative prompt (no watermark, no garbled text, no extra fingers, no blurry UI). Clean tech look, bright, uncluttered.`,
      },
      {
        step: 4,
        name: "Voiceover and subtitles",
        do: "Record or generate the voiceover, then bold subtitles that match it word for word.",
        prompt: `Split this script into subtitle lines of at most 12 characters each for a vertical video, keeping the exact wording. Mark the 3 most important words to highlight in colour.`,
      },
      {
        step: 5,
        name: "Post-checks",
        do: "Check the failure-vs-success contrast is real, text is readable on a phone, and nothing is mislabelled.",
        prompt: `Review this short-video plan about "${topic}" against five checks: hook in 3 seconds, one clear failure shown, each teaching step shows input and result, success contrast is honest, closing tells viewers where the prompts are. List only the checks that fail and the smallest fix for each.`,
      },
      {
        step: 6,
        name: "Closing, title and tags",
        do: "Pin the prompts in the comments, ask for saves, and invite the next topic.",
        prompt: `Write 3 titles (under 25 characters), 6 hashtags, and one pinned-comment text for a vertical AI tutorial video about "${topic}". The pinned comment must say where the prompts are and ask viewers which workflow to make next.`,
      },
    ];

    const cuts = [0, 3, 12, 30, 40, 45];
    const names = ["Result + hook", "Painful failure", "Step-by-step teaching", "Failure vs success", "Call to action"];
    const segments = names.map((name, index) => ({
      segment: name,
      fromSecond: Math.round((cuts[index] / 45) * duration),
      toSecond: Math.round((cuts[index + 1] / 45) * duration),
    }));

    return {
      ok: true,
      topic,
      durationSeconds: duration,
      format: "Vertical 9:16, bold subtitles, light tech background music",
      steps,
      segments,
      failureVsSuccess: `Film the honest failure first: doing "${topic}" the manual way, stuck and messy. Then the same task with the full workflow, finished cleanly. Same screen size, same starting point, so the contrast is believable.`,
      checklist: [
        "Finished result visible in the first 3 seconds",
        "Every teaching step shows the exact prompt typed and the result received",
        "Failure clip is real, not staged to look worse than it is",
        "Subtitles readable on a phone at arm's length",
        "AI-generated visuals labelled where the platform requires it",
        "Prompts pinned in the comments before publishing",
      ],
    };
  }
}

export class App {
  static page = new ShrimpLinkPage();
}

// ---- Manual page UI. Guarded so Node tests and the bridge frame can import
// this module without a page. The forms call the same App.page methods the
// agent tools call.
if (typeof document !== "undefined") {
  const $ = (selector) => document.querySelector(selector);

  function renderResult(element, title, lines) {
    element.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = title;
    element.append(heading);
    for (const line of lines) {
      if (line.startsWith("- ")) {
        const item = document.createElement("li");
        item.textContent = line.slice(2);
        let list = element.lastElementChild;
        if (!list || list.tagName !== "UL") {
          list = document.createElement("ul");
          element.append(list);
        }
        list.append(item);
      } else {
        const paragraph = document.createElement("p");
        paragraph.textContent = line;
        element.append(paragraph);
      }
    }
    element.hidden = false;
    element.classList.remove("jelly-in");
    void element.offsetWidth;
    element.classList.add("jelly-in");
  }

  function showError(element, result) {
    renderResult(element, "Needs one more thing", [result.reason]);
  }

  // Agent tabs: switching replays the jelly pop on the cards.
  const tabs = document.querySelectorAll("[data-agent-tab]");
  const panels = document.querySelectorAll("[data-agent-panel]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((other) => other.setAttribute("aria-selected", String(other === tab)));
      panels.forEach((panel) => {
        const active = panel.dataset.agentPanel === tab.dataset.agentTab;
        panel.hidden = !active;
        if (active) {
          panel.querySelectorAll(".jelly-card").forEach((card, index) => {
            card.style.animationDelay = `${index * 70}ms`;
            card.classList.remove("jelly-in");
            void card.offsetWidth;
            card.classList.add("jelly-in");
          });
        }
      });
    });
  });

  $("#scout-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = App.page.checkCompetition({
      name: $("#scout-name").value,
      deadline: $("#scout-deadline").value,
      entryFeeCny: $("#scout-fee").value,
      excludesChina: $("#scout-excludes").checked,
      prize: $("#scout-prize").value,
    });
    const box = $("#scout-result");
    if (!result.ok) return showError(box, result);
    renderResult(box, `${result.verdict} · score ${result.score}/100`, [
      `${result.competition} — deadline ${result.deadline}, ${result.daysLeft} day(s) left.`,
      ...result.reasons.map((reason) => `- ${reason}`),
      "Before you register:",
      ...result.checklist.map((item) => `- ${item}`),
    ]);
  });

  $("#deadline-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = App.page.planDeadline({
      title: $("#deadline-title").value,
      deadline: $("#deadline-date").value,
    });
    const box = $("#deadline-result");
    if (!result.ok) return showError(box, result);
    const lines = [result.summary];
    for (const phase of result.phases) {
      lines.push(`${phase.phase} (${phase.from} → ${phase.to})`);
      lines.push(...phase.tasks.map((task) => `- ${task}`));
    }
    renderResult(box, `${result.daysLeft} day(s) left · ${result.status}`, lines);
  });

  $("#video-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = App.page.planVideo({
      topic: $("#video-topic").value,
      durationSeconds: $("#video-duration").value,
    });
    const box = $("#video-result");
    if (!result.ok) return showError(box, result);
    const lines = [`${result.durationSeconds}s · ${result.format}`];
    for (const step of result.steps) {
      lines.push(`Step ${step.step} · ${step.name}: ${step.do}`);
      lines.push(`- Copy-paste prompt: ${step.prompt}`);
    }
    lines.push("Five segments:");
    lines.push(...result.segments.map((s) => `- ${s.fromSecond}-${s.toSecond}s ${s.segment}`));
    lines.push(`Failure vs success: ${result.failureVsSuccess}`);
    lines.push("Final checks:");
    lines.push(...result.checklist.map((item) => `- ${item}`));
    renderResult(box, `Workflow for "${result.topic}"`, lines);
  });
}
