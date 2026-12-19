// The actions ShrimpLink shares with other agent sites, through its action bridge.
// When another site's assistant calls this network, the bridge loads this module in a
// hidden frame on this site's origin, which has no page. All four actions are
// read-only calculations over facts the caller supplies; they return only what the
// public page itself computes, hold no visitor data, and change nothing, so every
// site may call them.
import { actionDefinitions } from "../site-actions.js";

class BridgeActions {
  static registerActions(actions) {
    for (const definition of actionDefinitions()) {
      actions.register({
        ...definition,
        availability: "bridge",
        callerOrigins: ["*"],
      });
    }
  }
}

export const registerActions = BridgeActions.registerActions;
