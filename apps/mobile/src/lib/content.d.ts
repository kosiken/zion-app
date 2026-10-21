// Shared signature for the platform-split content.native.ts / content.web.ts.
import type { Content } from "../types";

export { todaysDevotional, verseOfMoment } from "./content.shared";
export declare function loadContent(): Promise<Content>;
