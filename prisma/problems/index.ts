import { advancedGraphs } from "./advanced-graphs";
import { arraysAndHashing } from "./arrays-hashing";
import { backtracking } from "./backtracking";
import { binarySearch } from "./binary-search";
import { bitManipulation } from "./bit-manipulation";
import { dp1d } from "./dp-1d";
import { dp2d } from "./dp-2d";
import { graphs } from "./graphs";
import { greedy } from "./greedy";
import { heap } from "./heap";
import { intervals } from "./intervals";
import { linkedList } from "./linked-list";
import { mathAndGeometry } from "./math-geometry";
import { slidingWindow } from "./sliding-window";
import { stack } from "./stack";
import { trees } from "./trees";
import { tries } from "./tries";
import { twoPointers } from "./two-pointers";
import type { ProblemSeed } from "./types";

// The 150 problems of the NeetCode 150 list, in a good order to learn them. The statements, the
// input formats, the tests and the solutions are our own.
export const PROBLEMS: ProblemSeed[] = [
  ...arraysAndHashing,
  ...twoPointers,
  ...slidingWindow,
  ...stack,
  ...binarySearch,
  ...linkedList,
  ...trees,
  ...heap,
  ...backtracking,
  ...tries,
  ...graphs,
  ...advancedGraphs,
  ...dp1d,
  ...dp2d,
  ...greedy,
  ...intervals,
  ...mathAndGeometry,
  ...bitManipulation,
];
