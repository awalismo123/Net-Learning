export type DifficultyLevel = "beginner" | "intermediate" | "advanced";

export interface Module {
  id: string;
  title: string;
  what_is_it: string;
  why_we_need_it: string;
  how_it_works: string;
  difficulty_level: DifficultyLevel;
  order_index: number;
  created_at?: string;
}

/** Loose shape of a React Flow topology stored in labs.initial_topology_json */
export interface TopologyJson {
  nodes?: unknown[];
  edges?: unknown[];
  [key: string]: unknown;
}

export type LabType = "guided" | "sandbox" | "challenge";

export interface Lab {
  id: string;
  module_id: string;
  title: string;
  initial_topology_json: TopologyJson;
  success_criteria: string;
  /** Phase 3A/3B: how the lab is presented. Defaults to 'guided' when absent. */
  lab_type?: LabType | string;
  /** Phase 3B: short goal in simple English (challenges). */
  mission?: string | null;
  /** Phase 3B: device id that should send the ping. */
  target_source_id?: string | null;
  /** Phase 3B: device id that should receive the ping. */
  target_destination_id?: string | null;
  /** Phase 3B: simple-English hints, revealed one at a time. */
  hints?: string[] | null;
  created_at?: string;
  modules?: Pick<Module, "id" | "title" | "order_index" | "difficulty_level"> | null;
}

export interface UserProgress {
  user_id: string;
  module_id: string;
  is_completed: boolean;
  last_visited: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  example: string | null;
  order_index: number;
}

export const DIFFICULTY_LABEL: Record<DifficultyLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
