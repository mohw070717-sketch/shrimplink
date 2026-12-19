// Registers ShrimpLink's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Every action is a read-only calculation wrapping the same App.page methods the
// manual forms use. Nothing here registers, submits, pays or stores anything.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    for (const definition of SiteActions.definitions()) {
      actions.register(definition);
    }
  }

  /** All action definitions, shared with bridge/bridge-actions.js. */
  static definitions() {
    return [
      {
        name: "get_site_state",
        description: "Read ShrimpLink's public facts: the three agents and their tools, what the site cannot do, the entry-fee flag in yuan, and today's date. Call it before answering what this site offers or whether it can do something.",
        effect: "read",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: () => App.page.getState(),
      },
      {
        name: "check_competition",
        description: "Check one competition from facts the visitor supplies: name, deadline, entry fee in yuan, whether the rules exclude residents of China, and the stated prize. Returns days left, a transparent 0-100 score, a verdict with reasons, and a registration checklist. It does not look up live rules and does not register the visitor. Ask for any missing fact instead of guessing it.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["name", "deadline", "excludesChina"],
          properties: {
            name: { type: "string", minLength: 1, maxLength: 120, description: "Competition name as the visitor gave it." },
            deadline: { type: "string", format: "date", description: "Submission deadline, YYYY-MM-DD." },
            entryFeeCny: { type: "number", minimum: 0, description: "Entry fee in yuan. Omit only when the visitor does not know it yet." },
            excludesChina: { type: "boolean", description: "True only when the official rules exclude residents of China." },
            prize: { type: "string", maxLength: 120, description: "Stated prize, exactly as the visitor gave it." },
          },
        },
        execute: (args) => App.page.checkCompetition(args),
      },
      {
        name: "plan_deadline",
        description: "Turn one deadline into a countdown and a dated five-phase action plan (research, draft, build, demo pack, submit early). Returns days left, a status, a personal submit-by date one day before the deadline, and each phase with its dates and tasks.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["deadline"],
          properties: {
            title: { type: "string", maxLength: 120, description: "What is due, in the visitor's words." },
            deadline: { type: "string", format: "date", description: "Deadline, YYYY-MM-DD." },
          },
        },
        execute: (args) => App.page.planDeadline(args),
      },
      {
        name: "plan_video",
        description: "Turn a topic into a six-step AI short-video workflow (finished result first, script, visuals, voiceover and subtitles, post-checks, closing with title and tags), each step with a copy-paste prompt, plus a five-segment timing plan for a 25-45 second vertical video and an honest failure-vs-success plan. It writes the plan only; it does not generate or upload a video.",
        effect: "read",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          required: ["topic"],
          properties: {
            topic: { type: "string", minLength: 1, maxLength: 160, description: "The video topic." },
            durationSeconds: { type: "integer", minimum: 25, maximum: 45, description: "Target length in seconds, 25 to 45. Default 35." },
          },
        },
        execute: (args) => App.page.planVideo(args),
      },
    ];
  }
}

export const actionDefinitions = SiteActions.definitions;
export const registerActions = SiteActions.registerActions;
