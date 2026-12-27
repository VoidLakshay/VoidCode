import { Reader, byNumber, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(15);

export const greedy: ProblemSeed[] = [
  {
    title: "Maximum Subarray",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers. Choose a part of the list without gaps, with at least one number, so that its sum is as large as possible. Print that sum.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. -10^4 <= value <= 10^4.",
    examples: [
      ["3 -5 6 -1 4 -9 2", "9"],
      ["-7 -4", "-4"],
    ],
    hidden: [
      "6 3 -2 5 1",
      "-3 -2 -5",
      "-4 2 -1 7 -3 6 -8 5",
      r.ints(20000, -10000, 10000).join(" "),
    ],
    solve: (input) => {
      let [best, current] = [-Infinity, 0];
      for (const n of new Reader(input).ints()) {
        current = Math.max(n, current + n);
        best = Math.max(best, current);
      }
      return String(best);
    },
  },
  {
    title: "Jump Game",
    difficulty: "MEDIUM",
    statement:
      "You stand on the first number of a list. The number under you says how far you can jump forward at most. Print true if you can reach the last number, otherwise print false.",
    input: "One line with the numbers, separated by spaces.",
    output: "true or false",
    constraints: "1 <= n <= 10000. 0 <= number <= 1000.",
    examples: [
      ["2 0 3 0 1", "true"],
      ["1 1 0 4", "false"],
    ],
    hidden: [
      "0",
      "0 1",
      "3 0 0 0",
      "4 2 1 1 0 7",
      [...range(1, 9998).map(() => r.int(1, 5)), 0, 0].join(" "),
      [...range(1, 9000).map(() => r.int(1, 3)), 0, 0, 0, ...r.ints(900, 1, 9)].join(" "),
    ],
    solve: (input) => {
      const nums = new Reader(input).ints();
      let furthest = 0;
      for (let i = 0; i < nums.length && i <= furthest; i++)
        furthest = Math.max(furthest, i + nums[i]);
      return String(furthest >= nums.length - 1);
    },
  },
  {
    title: "Jump Game II",
    difficulty: "MEDIUM",
    statement:
      "You stand on the first number of a list. The number under you says how far you can jump forward at most. Print the smallest number of jumps to reach the last number. It is always possible.",
    input: "One line with the numbers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 5000. 0 <= number <= 1000.",
    examples: [
      ["3 1 4 1 1 2", "2"],
      ["1 2 1 3", "2"],
    ],
    hidden: ["0", "1 0", "2 4 1 1 1 5", "1 1 1 1", r.ints(5000, 1, 20).join(" ")],
    solve: (input) => {
      const nums = new Reader(input).ints();
      const jumps = nums.map((_, i) => (i === 0 ? 0 : Infinity));
      nums.forEach((far, i) => {
        for (let j = i + 1; j <= Math.min(i + far, nums.length - 1); j++) {
          jumps[j] = Math.min(jumps[j], jumps[i] + 1);
        }
      });
      if (jumps.at(-1) === Infinity) throw new Error("Jump Game II test has no answer");
      return String(jumps.at(-1));
    },
  },
  {
    title: "Gas Station",
    difficulty: "MEDIUM",
    statement:
      "Gas stations stand in a circle. At station i you can fill in gas[i] litres, and the way to the next station uses cost[i] litres. You start with an empty tank at a station of your choice.\n\nPrint the number of the station (counted from 0) from which you can drive around the whole circle once, or -1 if there is none.",
    input: "Line 1: the values of gas.\nLine 2: the values of cost.",
    output: "One integer.",
    constraints:
      "1 <= n <= 10000. 0 <= gas, cost <= 1000. There is never more than one correct station.",
    examples: [
      ["3 1 6 2\n4 3 2 2", "2"],
      ["2 4 1\n3 2 4", "-1"],
    ],
    hidden: [
      "5\n4",
      "2 1 7 3\n3 4 2 4",
      "4 1 3\n2 5 2",
      `${range(1, 10000)
        .map((i) => (i === 6997 ? 1000 : 1))
        .join(" ")}\n${range(1, 10000)
        .map((i) => (i % 11 === 0 ? 2 : 1))
        .join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const gas = reader.ints();
      const cost = reader.ints();
      const n = gas.length;
      const works = (start: number) => {
        let tank = 0;
        for (let i = 0; i < n; i++) {
          const at = (start + i) % n;
          tank += gas[at] - cost[at];
          if (tank < 0) return false;
        }
        return true;
      };
      const stations = range(0, n - 1).filter(works);
      if (stations.length > 1) throw new Error("Gas Station test has more than one answer");
      return String(stations[0] ?? -1);
    },
  },
  {
    title: "Hand of Straights",
    difficulty: "MEDIUM",
    statement:
      "You have cards with numbers. Print true if you can put all cards into groups of the same size k, so that every group has consecutive numbers (like 4 5 6). Otherwise print false.",
    input: "Line 1: the numbers on the cards, separated by spaces.\nLine 2: k.",
    output: "true or false",
    constraints: "1 <= k <= n <= 5000. 0 <= number <= 10^6.",
    examples: [
      ["5 3 4 8 7 6\n3", "true"],
      ["2 3 4 6 7 9\n3", "false"],
    ],
    hidden: [
      "8\n1",
      "1 2 3\n2",
      "4 5 6 5 6 7 10 11 12\n3",
      "1 1 2 2\n2",
      `${r.shuffle(range(1, 1000).flatMap((i) => range(i * 2, i * 2 + 4))).join(" ")}\n5`,
      `${r.shuffle([...range(1, 998), 5000, 5002]).join(" ")}\n5`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const cards = reader.ints().sort(byNumber);
      const k = reader.int();
      const left = new Map<number, number>();
      for (const card of cards) left.set(card, (left.get(card) ?? 0) + 1);
      for (const card of cards) {
        if (!left.get(card)) continue;
        for (let next = card; next < card + k; next++) {
          if (!left.get(next)) return "false";
          left.set(next, left.get(next)! - 1);
        }
      }
      return "true";
    },
  },
  {
    title: "Merge Triplets to Form Target Triplet",
    difficulty: "MEDIUM",
    statement:
      "You are given groups of three numbers, and a target group. You can merge two groups: the result has the larger first number, the larger second number and the larger third number of the two. The result replaces one of them, and you can merge as often as you like.\n\nPrint true if you can get the target group, otherwise print false.",
    input:
      "Line 1: n, the number of groups.\nNext n lines: three numbers each.\nLast line: the three numbers of the target.",
    output: "true or false",
    constraints: "1 <= n <= 5000. 1 <= number <= 1000.",
    examples: [
      ["2\n4 1 6\n2 5 3\n4 5 6", "true"],
      ["2\n3 7 2\n1 2 5\n3 6 5", "false"],
    ],
    hidden: [
      "1\n3 3 3\n3 3 3",
      "3\n6 2 1\n3 9 3\n5 4 8\n6 4 8",
      "2\n6 3 4\n7 7 2\n6 1 4",
      `5000\n${rowsText(range(1, 5000).map(() => r.ints(3, 1, 1000)))}\n900 900 900`,
      `5000\n${rowsText([...range(1, 4997).map(() => r.ints(3, 1, 1000)), [500, 1, 1], [2, 600, 3], [4, 4, 700]])}\n500 600 700`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const groups = reader.many(reader.int(), () => reader.ints());
      const target = reader.ints();
      const usable = groups.filter((group) => group.every((n, i) => n <= target[i]));
      return String(target.every((n, i) => usable.some((group) => group[i] === n)));
    },
  },
  {
    title: "Partition Labels",
    difficulty: "MEDIUM",
    statement:
      "Cut a string into as many parts as possible, so that no letter appears in more than one part. Print the length of every part, from left to right.",
    input: "One line with the string.",
    output: "The lengths, separated by spaces.",
    constraints: "1 <= length <= 5000. Lowercase English letters only.",
    examples: [
      ["pqpprsrt", "4 3 1"],
      ["mnomno", "6"],
    ],
    hidden: [
      "a",
      "abc",
      "ghghiigkmkmnlnop",
      "tuuvwwxt",
      `${r.text(2000, "abcd")}${r.text(1500, "efg")}${r.text(1500, "hijkl")}`,
    ],
    solve: (input) => {
      const text = new Reader(input).line();
      const sizes: number[] = [];
      let [start, end] = [0, 0];
      for (let i = 0; i < text.length; i++) {
        end = Math.max(end, text.lastIndexOf(text[i]));
        if (i === end) {
          sizes.push(end - start + 1);
          start = i + 1;
        }
      }
      return sizes.join(" ");
    },
  },
  {
    title: "Valid Parenthesis String",
    difficulty: "MEDIUM",
    statement:
      "You are given a string made of ( and ) and *. Every star can stand for an opening bracket, for a closing bracket, or for nothing.\n\nPrint true if the stars can be chosen so that all brackets are closed correctly, otherwise print false.",
    input: "One line with the string.",
    output: "true or false",
    constraints: "1 <= length <= 1000.",
    examples: [
      ["(*()", "true"],
      ["((*", "false"],
    ],
    hidden: [
      "*",
      ")(",
      "(*)",
      "(*))",
      "*(",
      "((*)(*))((*",
      `${"(*".repeat(300)}${")".repeat(400)}`,
      `${"(".repeat(400)}${"*".repeat(399)}`,
    ],
    solve: (input) => {
      let open = new Set([0]); // every possible number of open brackets
      for (const c of new Reader(input).line()) {
        const changes = c === "(" ? [1] : c === ")" ? [-1] : [-1, 0, 1];
        open = new Set(
          [...open].flatMap((n) => changes.map((change) => n + change)).filter((n) => n >= 0),
        );
      }
      return String(open.has(0));
    },
  },
];
