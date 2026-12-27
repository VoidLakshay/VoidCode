import { Reader, byNumber, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(2);

export const twoPointers: ProblemSeed[] = [
  {
    title: "Valid Palindrome",
    difficulty: "EASY",
    statement:
      "You are given a line of text. Look only at its letters and digits, and treat uppercase and lowercase as the same. Print true if the text reads the same forwards and backwards, otherwise print false.",
    input: "One line of text. It can have spaces and punctuation.",
    output: "true or false",
    constraints:
      "1 <= length <= 50000. The text has at least one letter or digit, and only normal keyboard characters.",
    examples: [
      ["Step on no pets!", "true"],
      ["not the same", "false"],
    ],
    hidden: [
      "z",
      "8b",
      "No lemon, no melon!",
      "12:21",
      "xy_x",
      `${"xY, ".repeat(6000)}m${" ,Yx".repeat(6000)}`,
      `${"a".repeat(30000)}b${"a".repeat(19999)}`,
    ],
    solve: (input) => {
      const clean = new Reader(input)
        .line()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      return String(clean === [...clean].reverse().join(""));
    },
  },
  {
    title: "Two Sum II - Input Array Is Sorted",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers that is already sorted from small to large, and a target. Exactly one pair of different positions adds up to the target.\n\nPrint the two positions, counted from 1, smaller first. Try to use only constant extra memory.",
    input: "Line 1: the sorted integers, separated by spaces.\nLine 2: the target.",
    output: "Two integers i and j with i < j, counted from 1.",
    constraints: "2 <= n <= 20000. -10^6 <= value <= 10^6. Exactly one valid pair exists.",
    examples: [
      ["3 5 9 14\n19", "2 4"],
      ["1 4 6 11\n10", "2 3"],
    ],
    hidden: [
      "-3 0\n-3",
      "-8 -5 1 9\n4",
      "5 5\n10",
      "1 2 5 10 20\n30",
      `${range(1, 20000)
        .map((i) => i * 2)
        .join(" ")}\n6`,
      `${range(1, 20000).join(" ")}\n39999`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      const target = reader.int();
      let i = 0;
      let j = nums.length - 1;
      while (nums[i] + nums[j] !== target) {
        if (i >= j) throw new Error("Two Sum II test has no answer");
        if (nums[i] + nums[j] < target) i++;
        else j--;
      }
      return `${i + 1} ${j + 1}`;
    },
  },
  {
    title: "3Sum",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers. Find all different triplets of values, taken from three different positions, that add up to 0. The same three values count only once.\n\nPrint every triplet from small to large, and order the triplets by their first value, then by their second.",
    input: "One line with the integers, separated by spaces.",
    output: "One triplet per line, separated by spaces. Print none if there is no triplet.",
    constraints: "3 <= n <= 1000. -10^5 <= value <= 10^5.",
    examples: [
      ["-3 1 2 0 3 -3", "-3 0 3\n-3 1 2"],
      ["1 2 -4", "none"],
    ],
    hidden: [
      "0 0 0",
      "0 0 0 0",
      "-6 3 3 1 5",
      "1 2 3 4",
      "-5 -5 -1 0 1 2 3 3 5 5 6 10",
      r.ints(1000, -20000, 20000).join(" "),
    ],
    solve: (input) => {
      const nums = new Reader(input).ints().sort(byNumber);
      const found = new Set<string>();
      for (let i = 0; i < nums.length; i++) {
        let left = i + 1;
        let right = nums.length - 1;
        while (left < right) {
          const sum = nums[i] + nums[left] + nums[right];
          if (sum === 0) found.add(`${nums[i]} ${nums[left]} ${nums[right]}`);
          if (sum <= 0) left++;
          else right--;
        }
      }
      // The numbers are sorted, so the triplets were found in the right order.
      return [...found].join("\n") || "none";
    },
  },
  {
    title: "Container With Most Water",
    difficulty: "MEDIUM",
    statement:
      "You are given the heights of vertical lines standing next to each other, one step apart. Choose two lines so that, together with the ground, they hold as much water as possible. The water can only be as high as the shorter line.\n\nPrint the largest amount of water (distance between the lines times the height of the shorter one).",
    input: "One line with the heights, separated by spaces.",
    output: "One integer.",
    constraints: "2 <= n <= 20000. 0 <= height <= 10000.",
    examples: [
      ["2 6 3 9 4 7 1", "24"],
      ["3 3", "3"],
    ],
    hidden: [
      "0 5",
      "6 1 1 6",
      "2 5 2",
      "2 3 10 5 7 8 9",
      r.ints(20000, 0, 10000).join(" "),
      range(1, 20000)
        .map((i) => Math.min(i, 10000))
        .join(" "),
    ],
    solve: (input) => {
      const heights = new Reader(input).ints();
      let left = 0;
      let right = heights.length - 1;
      let best = 0;
      while (left < right) {
        best = Math.max(best, (right - left) * Math.min(heights[left], heights[right]));
        if (heights[left] < heights[right]) left++;
        else right--;
      }
      return String(best);
    },
  },
  {
    title: "Trapping Rain Water",
    difficulty: "HARD",
    statement:
      "You are given the heights of blocks in a wall, seen from the side. Every block is 1 wide. After heavy rain, water stays in the gaps between higher blocks.\n\nPrint how many units of water stay in total.",
    input: "One line with the heights, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. 0 <= height <= 10000.",
    examples: [
      ["3 0 1 4 0 2", "7"],
      ["5 1 3 0 4", "8"],
    ],
    hidden: ["3", "1 2 3 4", "5 0 5", "5 4 1 2", "2 0 2 0 1", r.ints(20000, 0, 10000).join(" ")],
    solve: (input) => {
      const heights = new Reader(input).ints();
      const highestSoFar = (list: number[]) => {
        let max = 0;
        return list.map((h) => (max = Math.max(max, h)));
      };
      const left = highestSoFar(heights);
      const right = highestSoFar([...heights].reverse()).reverse();
      return String(heights.reduce((sum, h, i) => sum + Math.min(left[i], right[i]) - h, 0));
    },
  },
];
