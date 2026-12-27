import { Reader, byNumber, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(5);

const rotate = (list: number[], by: number) => [...list.slice(by), ...list.slice(0, by)];

export const binarySearch: ProblemSeed[] = [
  {
    title: "Binary Search",
    difficulty: "EASY",
    statement:
      "You are given a list of different integers, sorted from small to large, and a target. Print the position of the target (counted from 0), or -1 if it is not in the list.\n\nTry to look at only a few numbers instead of all of them.",
    input: "Line 1: the sorted integers, separated by spaces.\nLine 2: the target.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. -10^9 <= value <= 10^9.",
    examples: [
      ["-6 -1 3 8 12\n8", "3"],
      ["-6 -1 3 8 12\n5", "-1"],
    ],
    hidden: [
      "5\n5",
      "5\n-5",
      "1 3\n3",
      "1 3 5\n1",
      `${range(1, 20000)
        .map((i) => i * 3)
        .join(" ")}\n59997`,
      `${range(1, 20000)
        .map((i) => i * 3)
        .join(" ")}\n100`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      return String(nums.indexOf(reader.int()));
    },
  },
  {
    title: "Search a 2D Matrix",
    difficulty: "MEDIUM",
    statement:
      "You are given a grid of integers. Every row is sorted from left to right, and the first number of a row is larger than the last number of the row above.\n\nPrint true if the target is in the grid, otherwise print false.",
    input:
      "Line 1: the number of rows and the number of columns.\nNext lines: one row each, numbers separated by spaces.\nLast line: the target.",
    output: "true or false",
    constraints: "1 <= rows, columns <= 100. -10^6 <= value <= 10^6.",
    examples: [
      ["2 3\n3 6 9\n12 15 20\n12", "true"],
      ["2 3\n3 6 9\n12 15 20\n10", "false"],
    ],
    hidden: [
      "1 1\n1\n1",
      "1 1\n1\n2",
      "2 1\n1\n3\n3",
      "1 3\n2 6 8\n7",
      ...[19998, 777].map(
        (target) =>
          `100 100\n${rowsText(range(0, 99).map((i) => range(1, 100).map((j) => (i * 100 + j) * 2)))}\n${target}`,
      ),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows] = reader.ints();
      const all = reader.many(rows, () => reader.ints()).flat();
      return String(all.includes(reader.int()));
    },
  },
  {
    title: "Koko Eating Bananas",
    difficulty: "MEDIUM",
    statement:
      "Koko has several piles of bananas and h hours. She picks a speed of k bananas per hour. Every hour she chooses one pile and eats k bananas from it. If the pile has fewer than k, she eats what is there and does nothing else in that hour.\n\nPrint the smallest speed k that lets her finish all piles within h hours.",
    input: "Line 1: the pile sizes, separated by spaces.\nLine 2: h.",
    output: "One integer.",
    constraints: "1 <= number of piles <= 10000. 1 <= pile <= 10^9. number of piles <= h <= 10^9.",
    examples: [
      ["5 8 2\n6", "3"],
      ["12 7 9\n3", "12"],
    ],
    hidden: [
      "1\n1",
      "4 9 5 14\n9",
      "28 13 6 17\n6",
      "1000000000\n2",
      "5 5\n1000",
      `${r.ints(10000, 1, 1000000000).join(" ")}\n25000`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const piles = reader.ints();
      const hours = reader.int();
      let low = 1;
      let high = Math.max(...piles);
      while (low < high) {
        const speed = Math.floor((low + high) / 2);
        const needed = piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0);
        if (needed <= hours) high = speed;
        else low = speed + 1;
      }
      return String(low);
    },
  },
  {
    title: "Find Minimum in Rotated Sorted Array",
    difficulty: "MEDIUM",
    statement:
      "A list of different integers was sorted from small to large. Then some numbers from the front were moved to the back, keeping their order (maybe none). For example 1 2 3 4 5 can become 4 5 1 2 3.\n\nPrint the smallest number. Try to do it in logarithmic time.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. -10^6 <= value <= 10^6. All values are different.",
    examples: [
      ["8 11 15 2 5", "2"],
      ["6 9 -4 0 3", "-4"],
    ],
    hidden: [
      "7",
      "2 1",
      "1 2",
      "-3 -2 -1 -9",
      rotate(range(-5000, 14999), 13333).join(" "),
      range(1, 20000).join(" "),
    ],
    solve: (input) => String(Math.min(...new Reader(input).ints())),
  },
  {
    title: "Search in Rotated Sorted Array",
    difficulty: "MEDIUM",
    statement:
      "A sorted list of different integers was rotated: some numbers from the front were moved to the back, keeping their order (maybe none). You also get a target.\n\nPrint the position of the target in the rotated list (counted from 0), or -1 if it is not there. Try to do it in logarithmic time.",
    input: "Line 1: the rotated list, separated by spaces.\nLine 2: the target.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. -10^6 <= value <= 10^6. All values are different.",
    examples: [
      ["8 11 15 2 5\n2", "3"],
      ["8 11 15 2 5\n9", "-1"],
    ],
    hidden: [
      "1\n0",
      "1\n1",
      "3 1\n1",
      "5 1 3\n5",
      `${rotate(range(1, 20000), 7000).join(" ")}\n6999`,
      `${rotate(
        range(1, 20000).map((i) => i * 2),
        15000,
      ).join(" ")}\n30001`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nums = reader.ints();
      return String(nums.indexOf(reader.int()));
    },
  },
  {
    title: "Time Based Key-Value Store",
    difficulty: "MEDIUM",
    statement:
      "Build a store that remembers every value a key ever had. It gets these commands:\n\nset key value time: from this time on, the key has this value\nget key time: print the value the key had at this time, which is the one with the largest set time that is not later than the asked time. Print none if there is no such value.",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every get command.",
    constraints:
      "1 <= n <= 20000. Keys and values are words of lowercase letters and digits. 1 <= time <= 10^7. The times of the set commands only go up. There is at least one get.",
    examples: [
      ["5\nset lamp on 2\nget lamp 2\nget lamp 4\nset lamp off 7\nget lamp 8", "on\non\noff"],
      ["2\nset a x 5\nget a 4", "none"],
    ],
    hidden: [
      "1\nget nobody 10",
      "6\nset a one 10\nset a two 20\nget a 5\nget a 10\nget a 15\nget a 25",
      "5\nset a x 1\nset b y 2\nget b 1\nget a 9\nget b 9",
      `20000\n${[
        ...range(1, 10000).map((i) => `set key v${i} ${i * 10}`),
        ...range(1, 10000).map(() => `get key ${r.int(1, 110000)}`),
      ].join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const store = new Map<string, { time: number; value: string }[]>();
      const out: string[] = [];
      for (const [command, key, a, b] of reader.many(reader.int(), () => reader.words())) {
        const history = store.get(key) ?? [];
        if (command === "set") {
          history.push({ value: a, time: Number(b) });
          store.set(key, history);
        } else {
          out.push(history.findLast((entry) => entry.time <= Number(a))?.value ?? "none");
        }
      }
      return out.join("\n");
    },
  },
  {
    title: "Median of Two Sorted Arrays",
    difficulty: "HARD",
    statement:
      "You are given two sorted lists of integers. Print the median of all their numbers together: the middle number, or the average of the two middle numbers when the total count is even.\n\nA linear solution is accepted, but try to find the logarithmic one.",
    input: "Line 1: the first sorted list.\nLine 2: the second sorted list.",
    output: "The median with exactly one digit after the point, for example 2.0 or 2.5",
    constraints: "1 <= length of each list <= 10000. -10^6 <= value <= 10^6.",
    examples: [
      ["4 9\n6", "6.0"],
      ["1 8\n3 6", "4.5"],
    ],
    hidden: [
      "1\n1",
      "1 2 3 4 5\n100",
      "-5 -3\n-2 -1",
      "10 20\n1 2",
      `${r.ints(10000, -1000000, 1000000).sort(byNumber).join(" ")}\n${r.ints(9999, -1000000, 1000000).sort(byNumber).join(" ")}`,
      `${range(1, 10000).join(" ")}\n${range(10001, 20000).join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const all = [...reader.ints(), ...reader.ints()].sort(byNumber);
      const middle = all.length / 2;
      const median = all.length % 2 ? all[Math.floor(middle)] : (all[middle - 1] + all[middle]) / 2;
      return median.toFixed(1);
    },
  },
];
