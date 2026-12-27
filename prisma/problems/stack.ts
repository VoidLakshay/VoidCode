import { Reader, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(4);

export const stack: ProblemSeed[] = [
  {
    title: "Valid Parentheses",
    difficulty: "EASY",
    statement:
      "You are given a string made only of the characters ( ) [ ] { }.\n\nPrint true if every opening bracket is closed by the same kind of bracket, in the correct order. Otherwise print false.",
    input: "One line with the string.",
    output: "true or false",
    constraints: "1 <= length <= 50000. The string has only ()[]{} characters.",
    examples: [
      ["()[]{}", "true"],
      ["(]", "false"],
    ],
    hidden: ["()", "([)]", "{[]}", "(((", "]", "([{}])".repeat(5000), "(".repeat(20000)],
    solve: (input) => {
      const opener: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
      const open: string[] = [];
      for (const c of new Reader(input).line()) {
        if (!(c in opener)) open.push(c);
        else if (open.pop() !== opener[c]) return "false";
      }
      return String(open.length === 0);
    },
  },
  {
    title: "Min Stack",
    difficulty: "MEDIUM",
    statement:
      "Build a stack that can also tell its smallest value at any time. It gets these commands:\n\npush x: put x on top\npop: remove the top value\ntop: print the top value\ngetMin: print the smallest value in the stack\n\nTry to make every command take constant time.",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every top and getMin command.",
    constraints:
      "1 <= n <= 10000. -10^9 <= x <= 10^9. pop, top and getMin are never used on an empty stack. There is at least one top or getMin.",
    examples: [
      ["7\npush 6\npush 9\npush 4\ngetMin\npop\ntop\ngetMin", "4\n9\n6"],
      ["2\npush -5\ntop", "-5"],
    ],
    hidden: [
      "8\npush 2\npush 2\npush 1\npush 1\npop\ngetMin\npop\ngetMin",
      "5\npush 3\npop\npush 7\ngetMin\ntop",
      "6\npush -1\npush -2\ngetMin\npop\ngetMin\ntop",
      `10000\n${[...range(1, 5000).map((i) => `push ${-i}`), ...range(1, 2500).flatMap(() => ["getMin", "pop"])].join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const values: number[] = [];
      const lowest: number[] = [];
      const out: number[] = [];
      for (const [command, x] of reader.many(reader.int(), () => reader.words())) {
        if (command === "push") {
          values.push(Number(x));
          lowest.push(Math.min(Number(x), lowest.at(-1) ?? Infinity));
        } else if (command === "pop") {
          values.pop();
          lowest.pop();
        } else {
          out.push((command === "top" ? values : lowest).at(-1)!);
        }
      }
      return out.join("\n");
    },
  },
  {
    title: "Evaluate Reverse Polish Notation",
    difficulty: "MEDIUM",
    statement:
      "In Reverse Polish Notation the operator comes after its two numbers: 3 4 + means 3 + 4, and 2 1 + 3 * means (2 + 1) * 3.\n\nCalculate the value of such an expression. The operators are + - * and /. Division drops the part after the decimal point, so 7 / 2 is 3 and -7 / 2 is -3.",
    input: "One line with the numbers and operators, separated by spaces.",
    output: "One integer.",
    constraints:
      "1 <= number of parts <= 10000. The expression is valid, never divides by zero, and every value on the way fits in a 32-bit integer.",
    examples: [
      ["5 3 + 2 *", "16"],
      ["20 9 4 / -", "18"],
    ],
    hidden: [
      "18",
      "-7 2 /",
      "7 3 1 - 6 * + 2 /",
      "8 4 -3 * 5 + / 12 - 6 *",
      "3 -4 -",
      `0 ${range(1, 4999)
        .map((i) => `${i % 100} ${i % 2 ? "+" : "-"}`)
        .join(" ")}`,
    ],
    solve: (input) => {
      const values: number[] = [];
      for (const word of new Reader(input).words()) {
        if (!["+", "-", "*", "/"].includes(word)) {
          values.push(Number(word));
          continue;
        }
        const b = values.pop()!;
        const a = values.pop()!;
        const result =
          word === "+" ? a + b : word === "-" ? a - b : word === "*" ? a * b : Math.trunc(a / b);
        values.push(result);
      }
      return String(values[0] + 0); // + 0 turns -0 into 0
    },
  },
  {
    title: "Generate Parentheses",
    difficulty: "MEDIUM",
    statement:
      "Print every correct way to write n pairs of round brackets. Correct means that every bracket is closed, and never before it was opened.\n\nPrint them in alphabetical order, where ( comes before ).",
    input: "One integer n.",
    output: "One combination per line.",
    constraints: "1 <= n <= 9.",
    examples: [
      ["1", "()"],
      ["3", "((()))\n(()())\n(())()\n()(())\n()()()"],
    ],
    hidden: ["2", "4", "5", "7", "9"],
    solve: (input) => {
      const n = new Reader(input).int();
      const out: string[] = [];
      const build = (text: string, open: number, close: number) => {
        if (close === n) out.push(text);
        if (open < n) build(`${text}(`, open + 1, close);
        if (close < open) build(`${text})`, open, close + 1);
      };
      build("", 0, 0);
      return out.join("\n");
    },
  },
  {
    title: "Daily Temperatures",
    difficulty: "MEDIUM",
    statement:
      "You are given the temperature of every day. For each day, print how many days you have to wait until it gets warmer than on that day. Print 0 if it never gets warmer.",
    input: "One line with the temperatures, separated by spaces.",
    output: "One line with n integers, separated by spaces.",
    constraints: "1 <= n <= 20000. 1 <= temperature <= 1000.",
    examples: [
      ["15 18 12 14 21 20", "1 3 1 1 0 0"],
      ["25 24 19", "0 0 0"],
    ],
    hidden: [
      "50",
      "30 30 31",
      "61 60 58 63 59 64 62",
      r.ints(20000, 1, 1000).join(" "),
      [...range(1, 19999).map((i) => 1000 - Math.floor(i / 21)), 1000].join(" "),
    ],
    solve: (input) => {
      const temps = new Reader(input).ints();
      const wait: number[] = temps.map(() => 0);
      const colder: number[] = []; // days that still wait for a warmer one
      temps.forEach((temp, day) => {
        while (colder.length > 0 && temps[colder.at(-1)!] < temp) {
          const earlier = colder.pop()!;
          wait[earlier] = day - earlier;
        }
        colder.push(day);
      });
      return wait.join(" ");
    },
  },
  {
    title: "Car Fleet",
    difficulty: "MEDIUM",
    statement:
      "Cars drive on a road with one lane towards the same target. A car cannot overtake: when it catches up with a slower car, it stays behind it at the same speed. Cars that arrive together form one fleet. A car that catches up exactly at the target belongs to the fleet too.\n\nPrint how many fleets arrive at the target. A single car is also a fleet.",
    input:
      "Line 1: the position of the target.\nLine 2: the start positions of the cars.\nLine 3: the speeds of the cars, in the same order.",
    output: "One integer.",
    constraints:
      "1 <= n <= 10000. 0 <= position < target <= 10^6. 1 <= speed <= 1000. All start positions are different.",
    examples: [
      ["20\n14 6 0 11\n2 4 5 1", "2"],
      ["15\n9 4 1\n3 2 1", "3"],
    ],
    hidden: [
      "10\n3\n3",
      "50\n0 10 20\n5 3 1",
      "12\n4 8\n4 2",
      "20\n0 5 10\n1 1 1",
      `1000000\n${r.shuffle(range(1, 10000)).join(" ")}\n${r.ints(10000, 1, 1000).join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const target = reader.int();
      const positions = reader.ints();
      const speeds = reader.ints();
      const cars = positions
        .map((p, i) => ({ distance: target - p, speed: speeds[i] }))
        .sort((a, b) => a.distance - b.distance);
      let fleets = 0;
      let slowest = { distance: 0, speed: 1 };
      for (const car of cars) {
        // Compare arrival times without dividing, so there is no rounding.
        if (car.distance * slowest.speed > slowest.distance * car.speed) {
          fleets++;
          slowest = car;
        }
      }
      return String(fleets);
    },
  },
  {
    title: "Largest Rectangle in Histogram",
    difficulty: "HARD",
    statement:
      "You are given the heights of the bars in a bar chart. Every bar is 1 wide and they stand directly next to each other. Print the area of the largest rectangle that fits completely inside the bars.",
    input: "One line with the heights, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000. 0 <= height <= 10000.",
    examples: [
      ["3 5 4 1 6", "9"],
      ["2 2 7 3 3 3", "12"],
    ],
    hidden: [
      "4",
      "2 4",
      "0 0",
      "1 2 3 4 5",
      "5 4 3 2 1",
      r.ints(20000, 0, 10000).join(" "),
      range(1, 20000)
        .map((i) => Math.ceil(i / 2))
        .join(" "),
    ],
    solve: (input) => {
      const heights = [...new Reader(input).ints(), 0]; // the 0 closes every open bar
      const open: { start: number; height: number }[] = [];
      let best = 0;
      heights.forEach((height, i) => {
        let start = i;
        while (open.length > 0 && open.at(-1)!.height >= height) {
          const bar = open.pop()!;
          best = Math.max(best, bar.height * (i - bar.start));
          start = bar.start;
        }
        open.push({ start, height });
      });
      return String(best);
    },
  },
];
