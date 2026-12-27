import { Reader, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(17);

const GRID_INPUT =
  "Line 1: the number of rows and the number of columns.\nNext lines: one row each, numbers separated by spaces.";

const randomGrid = (rows: number, cols: number, min: number, max: number) =>
  rowsText(range(1, rows).map(() => r.ints(cols, min, max)));

const readGrid = (reader: Reader) => {
  const [rows] = reader.ints();
  return reader.many(rows, () => reader.ints());
};

export const mathAndGeometry: ProblemSeed[] = [
  {
    title: "Rotate Image",
    difficulty: "MEDIUM",
    statement:
      "You are given a square grid of numbers. Turn it by 90 degrees clockwise and print it. Try to do it inside the same grid, without a second one.",
    input: "Line 1: n, the size of the grid.\nNext n lines: n numbers, separated by spaces.",
    output: "The turned grid, one row per line.",
    constraints: "1 <= n <= 50. -1000 <= number <= 1000.",
    examples: [
      ["2\n6 2\n9 5", "9 6\n5 2"],
      ["3\n4 8 1\n3 7 2\n6 5 9", "6 3 4\n5 7 8\n9 2 1"],
    ],
    hidden: [
      "1\n5",
      "4\n8 2 7 1\n0 5 -3 6\n9 4 12 10\n3 11 -8 13",
      `50\n${randomGrid(50, 50, -1000, 1000)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const grid = reader.many(reader.int(), () => reader.ints());
      return rowsText(grid.map((_, col) => grid.map((row) => row[col]).reverse()));
    },
  },
  {
    title: "Spiral Matrix",
    difficulty: "MEDIUM",
    statement:
      "You are given a grid of numbers. Start in the top left corner and walk around the border clockwise, then around the next inner ring, and so on, until you have seen every number. Print the numbers in this order.",
    input: GRID_INPUT,
    output: "One line with all numbers, separated by spaces.",
    constraints: "1 <= rows, columns <= 50. -1000 <= number <= 1000.",
    examples: [
      ["2 3\n6 1 8\n4 9 2", "6 1 8 2 9 4"],
      ["3 3\n5 2 7\n1 9 4\n8 3 6", "5 2 7 4 6 3 8 1 9"],
    ],
    hidden: [
      "1 1\n7",
      "1 4\n1 2 3 4",
      "3 1\n1\n2\n3",
      "4 3\n1 2 3\n4 5 6\n7 8 9\n10 11 12",
      `50 37\n${randomGrid(50, 37, -1000, 1000)}`,
    ],
    solve: (input) => {
      let grid = readGrid(new Reader(input));
      const out: number[] = [];
      while (grid.length > 0 && grid[0].length > 0) {
        out.push(...grid.shift()!);
        // Turn the rest to the left, so the next side is on top.
        grid = (grid[0] ?? []).map((_, col) => grid.map((row) => row[col])).reverse();
      }
      return out.join(" ");
    },
  },
  {
    title: "Set Matrix Zeroes",
    difficulty: "MEDIUM",
    statement:
      "You are given a grid of numbers. For every 0 in it, set the whole row and the whole column of that 0 to 0. Only the zeroes of the original grid count. Print the new grid.\n\nTry to do it with constant extra memory.",
    input: GRID_INPUT,
    output: "The new grid, one row per line.",
    constraints: "1 <= rows, columns <= 100. -1000 <= number <= 1000.",
    examples: [
      ["2 3\n4 0 7\n5 6 8", "0 0 0\n5 0 8"],
      ["3 3\n1 2 3\n4 5 6\n7 8 0", "1 2 0\n4 5 0\n0 0 0"],
    ],
    hidden: [
      "1 1\n0",
      "1 3\n1 2 3",
      "3 4\n6 0 3 1\n2 5 4 8\n0 7 9 2",
      `100 100\n${randomGrid(100, 100, 0, 200)}`,
    ],
    solve: (input) => {
      const grid = readGrid(new Reader(input));
      const emptyRow = grid.map((row) => row.includes(0));
      const emptyCol = grid[0].map((_, col) => grid.some((row) => row[col] === 0));
      return rowsText(
        grid.map((row, a) => row.map((n, b) => (emptyRow[a] || emptyCol[b] ? 0 : n))),
      );
    },
  },
  {
    title: "Happy Number",
    difficulty: "EASY",
    statement:
      "Take a number and replace it by the sum of the squares of its digits. For 19 this is 1 + 81 = 82. Repeat this again and again. If you reach 1, the number is happy. Some numbers never reach 1 and run in a circle forever.\n\nPrint true if the number is happy, otherwise print false.",
    input: "One integer n.",
    output: "true or false",
    constraints: "1 <= n <= 2147483647.",
    examples: [
      ["23", "true"],
      ["20", "false"],
    ],
    hidden: ["1", "4", "7", "19", "89", "2147483647", "1111111"],
    solve: (input) => {
      let n = new Reader(input).int();
      const seen = new Set<number>();
      while (!seen.has(n)) {
        seen.add(n);
        n = [...String(n)].reduce((sum, digit) => sum + Number(digit) ** 2, 0);
      }
      return String(n === 1);
    },
  },
  {
    title: "Plus One",
    difficulty: "EASY",
    statement:
      "A large whole number is given as a list of digits, the first digit first. Add 1 to the number and print the new digits.",
    input: "One line with the digits, separated by spaces.",
    output: "The digits of the result, separated by spaces.",
    constraints: "1 <= number of digits <= 100. The number does not start with 0, except 0 itself.",
    examples: [
      ["2 0 7", "2 0 8"],
      ["9 9", "1 0 0"],
    ],
    hidden: [
      "0",
      "9",
      "4 9 9",
      "8 9 9 9 0",
      "9 ".repeat(100).trim(),
      "1 2 3 4 5 6 7 8 9 0 ".repeat(10).trim(),
    ],
    solve: (input) => [...String(BigInt(new Reader(input).words().join("")) + BigInt(1))].join(" "),
  },
  {
    title: "Pow(x, n)",
    difficulty: "MEDIUM",
    statement:
      "Calculate x to the power of n. n can be negative: x to the power of -2 is 1 / (x * x).\n\nTry to write it yourself instead of using a built-in function. With very large n, multiplying n times is too slow.",
    input: "One line: the decimal number x and the integer n.",
    output: "The result with exactly 5 digits after the point.",
    constraints:
      "-100 < x < 100. -2^31 <= n <= 2^31 - 1. x is not 0 when n is negative. The result is between -10^4 and 10^4.",
    examples: [
      ["3.00000 4", "81.00000"],
      ["1.50000 4", "5.06250"],
    ],
    hidden: [
      "4.00000 -2",
      "5.00000 0",
      "-2.50000 5",
      "-1.00000 2147483647",
      "1.00000 -2147483648",
      "0.99999 100000",
      "2.00000 -2147483648",
    ],
    solve: (input) => {
      const [x, n] = new Reader(input).ints();
      return (x ** n).toFixed(5);
    },
  },
  {
    title: "Multiply Strings",
    difficulty: "MEDIUM",
    statement:
      "You are given two whole numbers that can be too large for normal number types. Multiply them the way you do it on paper, digit by digit, and print the result.\n\nTry not to use a big number library, or the big numbers of Python.",
    input: "Line 1: the first number.\nLine 2: the second number.",
    output: "The product, without zeroes at the front.",
    constraints:
      "1 <= digits of each number <= 200. The numbers are not negative and do not start with 0, except 0 itself.",
    examples: [
      ["7\n8", "56"],
      ["46\n305", "14030"],
    ],
    hidden: [
      "0\n12345",
      "99\n99",
      "314159265\n271828182",
      `${"9".repeat(200)}\n${"9".repeat(200)}`,
      `1${r.text(199, "0123456789")}\n7${r.text(150, "0123456789")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      return String(BigInt(reader.line()) * BigInt(reader.line()));
    },
  },
  {
    title: "Detect Squares",
    difficulty: "MEDIUM",
    statement:
      "Points arrive on a map, and you count squares. The commands are:\n\nadd x y: a new point arrives. The same point can arrive several times, and then counts as several points.\ncount x y: print in how many ways you can choose three of the points so that they form a square together with (x, y). The sides of the square must be parallel to the axes, and it cannot have the size 0.",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every count command.",
    constraints: "1 <= n <= 2000. 0 <= x, y <= 1000. There is at least one count.",
    examples: [
      ["5\nadd 0 0\nadd 4 0\nadd 0 4\ncount 4 4\ncount 1 1", "1\n0"],
      ["5\nadd 2 5\nadd 6 1\nadd 2 1\nadd 6 1\ncount 6 5", "2"],
    ],
    hidden: [
      "1\ncount 0 0",
      "3\nadd 5 5\nadd 5 5\ncount 5 5",
      "8\nadd 1 0\nadd 0 1\nadd 1 1\nadd 2 1\nadd 1 2\nadd 2 2\ncount 0 0\ncount 1 1",
      `2000\n${range(1, 2000)
        .map((i) => `${i % 4 ? "add" : "count"} ${r.int(0, 12)} ${r.int(0, 12)}`)
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const points = new Map<string, number>();
      const at = (x: number, y: number) => points.get(`${x} ${y}`) ?? 0;
      const out: number[] = [];
      for (const [command, a, b] of reader.many(reader.int(), () => reader.words())) {
        if (command === "add") {
          points.set(`${a} ${b}`, at(Number(a), Number(b)) + 1);
          continue;
        }
        const [x, y] = [Number(a), Number(b)];
        let squares = 0;
        for (const [point, times] of points) {
          const [px, py] = point.split(" ").map(Number); // the opposite corner
          if (px !== x && Math.abs(px - x) === Math.abs(py - y))
            squares += times * at(px, y) * at(x, py);
        }
        out.push(squares);
      }
      return out.join("\n");
    },
  },
];
