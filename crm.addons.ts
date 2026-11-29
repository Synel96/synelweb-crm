/*
 * ─── ÜGYFÉLSPECIFIKUS BŐVÍTMÉNYEK ────────────────────────────────────────
 * A Synelweb tartalomtípusai (modules/synelweb): a weboldal Django-
 * backendjének sémája szerint. Bekapcsolás: crm.config.ts → addons.
 */
import type { CrmAddon } from "./src/crm/addons";
import { synelwebAddons } from "./modules/synelweb";

export default function clientAddons(): CrmAddon[] {
  return synelwebAddons();
}
