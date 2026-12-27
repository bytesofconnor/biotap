/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as atlas from "../atlas.js";
import type * as auth from "../auth.js";
import type * as dailyPuzzles from "../dailyPuzzles.js";
import type * as lifeList from "../lifeList.js";
import type * as dailyRuns from "../dailyRuns.js";
import type * as groupRuns from "../groupRuns.js";
import type * as groups from "../groups.js";
import type * as modeRuns from "../modeRuns.js";
import type * as playerProfiles from "../playerProfiles.js";
import type * as rankings from "../rankings.js";
import type * as runs from "../runs.js";
import type * as species from "../species.js";
import type * as speciesStats from "../speciesStats.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  atlas: typeof atlas;
  auth: typeof auth;
  dailyPuzzles: typeof dailyPuzzles;
  dailyRuns: typeof dailyRuns;
  lifeList: typeof lifeList;
  groupRuns: typeof groupRuns;
  groups: typeof groups;
  modeRuns: typeof modeRuns;
  playerProfiles: typeof playerProfiles;
  rankings: typeof rankings;
  runs: typeof runs;
  species: typeof species;
  speciesStats: typeof speciesStats;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
