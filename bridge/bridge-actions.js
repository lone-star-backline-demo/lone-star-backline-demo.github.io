// What Lone Star Backline shares with other agent sites:
// - get_catalog: public listing, every site may read it ("*");
// - reserve_gear: a reservation made in this shop's own window, only for StageClear.
import { CATALOG_DESCRIPTION, DATE_SCHEMA, readCatalog } from "../site-actions.js";
import { WriteWindow } from "./write-window.js";

export function registerActions(actions) {
  actions.register({ name: "get_catalog", description: CATALOG_DESCRIPTION, effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: DATE_SCHEMA, execute: readCatalog });
  actions.register(WriteWindow.definition());
}
