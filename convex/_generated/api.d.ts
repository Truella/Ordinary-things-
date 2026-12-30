/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as appearance from "../appearance.js";
import type * as assembly from "../assembly.js";
import type * as community from "../community.js";
import type * as monitoring from "../monitoring.js";
import type * as myFunctions from "../myFunctions.js";
import type * as rooms from "../rooms.js";
import type * as sentry from "../sentry.js";
import type * as transcription from "../transcription.js";
import type * as uploads from "../uploads.js";
import type * as validation from "../validation.js";
import type * as visitors from "../visitors.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  appearance: typeof appearance;
  assembly: typeof assembly;
  community: typeof community;
  monitoring: typeof monitoring;
  myFunctions: typeof myFunctions;
  rooms: typeof rooms;
  sentry: typeof sentry;
  transcription: typeof transcription;
  uploads: typeof uploads;
  validation: typeof validation;
  visitors: typeof visitors;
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

export declare const components: {
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
};
