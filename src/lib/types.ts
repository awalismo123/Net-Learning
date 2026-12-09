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

export interface Lab {
  id: string;
  module_id: string;
  title: string;
  initial_topology_json: TopologyJson;
  success_criteria: string;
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
