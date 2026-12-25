/*
 * A Synelweb tartalomtípusai, a weboldal Django-backendjének sémája szerint.
 * Regisztrálva: crm.addons.ts; bekapcsolva: crm.config.ts → addons.
 */
import articles from "./articles";
import certificates from "./certificates";
import merengo from "./merengo";
import news from "./news";
import packages from "./packages";
import portfolio from "./portfolio";
import reviews from "./reviews";
import sitechecks from "./sitechecks";

export const synelwebAddons = () => [
  packages,
  portfolio,
  articles,
  certificates,
  reviews,
  news,
  sitechecks,
  merengo,
];
