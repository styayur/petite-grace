import type { Teacher } from "../../course/types";
export type * from "../../course/types";

export interface XiaoyaVisitData {
  id?: string;
  name?: string;
  site_id?: string | number;
  teachers?: Teacher[];
  [key: string]: unknown;
}
