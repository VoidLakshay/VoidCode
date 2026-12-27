import { Reader, byNumber, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(11);

const GRID_INPUT =
  "Line 1: the number of rows and the number of columns.\nNext lines: one row each,";
const EDGE_INPUT =
  "Line 1: n, the number of nodes, and m, the number of links.\nNext m lines: two nodes that are linked.";

const grid = (rows: number, cols: number, letters: string) =>
  `${rows} ${cols}\n${range(1, rows)
    .map(() => r.text(cols, letters))
    .join("\n")}`;

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** All cells you can reach from the start cells. `canEnter` gets the new and the old cell. */
function reach(
  start: [number, number][],
  canEnter: (row: number, col: number, fromRow: number, fromCol: number) => boolean,
): [number, number][] {
  const seen = new Set(start.map(([row, col]) => `${row} ${col}`));
  const cells = [...start];
  for (const [row, col] of cells) {
    for (const [dr, dc] of SIDES) {
      const key = `${row + dr} ${col + dc}`;
      if (!seen.has(key) && canEnter(row + dr, col + dc, row, col)) {
        seen.add(key);
        cells.push([row + dr, col + dc]);
      }
    }
  }
  return cells;
}

function islandSizes(input: string): number[] {
  const reader = new Reader(input);
  const [rows] = reader.ints();
  const land = reader.many(rows, () => [...reader.line()]);
  const sizes: number[] = [];
  land.forEach((line, row) =>
    line.forEach((cell, col) => {
      if (cell !== "1") return;
      const island = reach([[row, col]], (a, b) => land[a]?.[b] === "1");
      for (const [a, b] of island) land[a][b] = "0";
      sizes.push(island.length);
    }),
  );
  return sizes;
}

/** Steps from the nearest start cell to every cell, or undefined if it cannot be reached. */
function distances(
  rows: number,
  cols: number,
  start: [number, number][],
  isOpen: (row: number, col: number) => boolean,
) {
  const steps: (number | undefined)[][] = range(1, rows).map(() => Array(cols).fill(undefined));
  for (const [row, col] of start) steps[row][col] = 0;
  const queue = [...start];
  for (const [row, col] of queue) {
    for (const [dr, dc] of SIDES) {
      const [a, b] = [row + dr, col + dc];
      if (a < 0 || b < 0 || a >= rows || b >= cols) continue;
      if (steps[a][b] !== undefined || !isOpen(a, b)) continue;
      steps[a][b] = steps[row][col]! + 1;
      queue.push([a, b]);
    }
  }
  return steps;
}

const cellsOf = (table: string[][], value: string) =>
  table.flatMap((line, row) =>
    line.flatMap((cell, col): [number, number][] => (cell === value ? [[row, col]] : [])),
  );

/** Groups of linked nodes. join() returns false when the two were connected already. */
function groups(size: number) {
  const parent = range(0, size);
  const find = (node: number): number => {
    while (parent[node] !== node) node = parent[node];
    return node;
  };
  return {
    find,
    join: (a: number, b: number) => {
      const [x, y] = [find(a), find(b)];
      parent[x] = y;
      return x !== y;
    },
  };
}

/** Always takes the smallest course that is possible. Shorter than n when there is a circle. */
function courseOrder(input: string): { n: number; order: number[] } {
  const reader = new Reader(input);
  const [n, m] = reader.ints();
  const rules = reader.many(m, () => reader.ints());
  const waiting = range(0, n - 1).map(() => 0);
  const unlocks: number[][] = waiting.map(() => []);
  for (const [course, before] of rules) {
    waiting[course]++;
    unlocks[before].push(course);
  }
  const ready = range(0, n - 1).filter((course) => waiting[course] === 0);
  const order: number[] = [];
  while (ready.length > 0) {
    ready.sort(byNumber);
    const course = ready.shift()!;
    order.push(course);
    for (const next of unlocks[course]) if (--waiting[next] === 0) ready.push(next);
  }
  return { n, order };
}

const COURSE_INPUT =
  "Line 1: n, the number of courses, and m, the number of rules.\nNext m lines: two courses a and b, meaning you must finish b before you can take a.";

// Rules without a circle: every course only needs courses with a smaller number.
const goodRules = (n: number, m: number) => {
  const rules = new Set<string>();
  while (rules.size < m) {
    const a = r.int(1, n - 1);
    rules.add(`${a} ${r.int(0, a - 1)}`);
  }
  return [...rules];
};
const bigRules = goodRules(1000, 3000);
const shuffledNames = r.shuffle(range(0, 999));
const renamedRules = bigRules.map((rule) =>
  rule
    .split(" ")
    .map((course) => shuffledNames[Number(course)])
    .join(" "),
);

// Node i is linked to some earlier node, so everything is one tree.
const treeLinks = (from: number, to: number) =>
  range(from + 1, to).map((i) => `${i} ${r.int(from, i - 1)}`);

const fourLetterWords = [...new Set(range(1, 900).map(() => r.text(4, "abcdefg")))];

export const graphs: ProblemSeed[] = [
  {
    title: "Number of Islands",
    difficulty: "MEDIUM",
    statement:
      "You are given a map: 1 is land and 0 is water. Land cells that touch each other up, down, left or right belong to the same island. Print the number of islands.",
    input: `${GRID_INPUT} made of 0 and 1 without spaces.`,
    output: "One integer.",
    constraints: "1 <= rows, columns <= 100.",
    examples: [
      ["3 4\n1100\n0001\n1011", "3"],
      ["2 3\n111\n101", "1"],
    ],
    hidden: [
      "1 1\n0",
      "1 1\n1",
      "3 3\n101\n010\n101",
      grid(100, 100, "01"),
      grid(100, 100, "0111"),
    ],
    solve: (input) => String(islandSizes(input).length),
  },
  {
    title: "Max Area of Island",
    difficulty: "MEDIUM",
    statement:
      "You are given a map: 1 is land and 0 is water. Land cells that touch each other up, down, left or right belong to the same island. Print the number of cells of the largest island, or 0 if there is no land.",
    input: `${GRID_INPUT} made of 0 and 1 without spaces.`,
    output: "One integer.",
    constraints: "1 <= rows, columns <= 100.",
    examples: [
      ["3 5\n11010\n01011\n00001", "4"],
      ["1 4\n0000", "0"],
    ],
    hidden: ["1 1\n1", "2 3\n110\n001", grid(100, 100, "01"), grid(100, 100, "011")],
    solve: (input) => String(Math.max(0, ...islandSizes(input))),
  },
  {
    title: "Clone Graph",
    difficulty: "MEDIUM",
    statement:
      "You are given a network of nodes, numbered from 1. Links go in both directions. Starting at node 1, make a full copy of every node you can reach: new nodes, linked to each other in the same way.\n\nThen print the copy: for every node, from the smallest number to the largest, its number and the numbers of its neighbours from small to large.\n\nThe judge only sees what you print, so make sure that no link of your copy leads back into the original.",
    input: EDGE_INPUT,
    output:
      "One line per copied node, in the form 1: 2 4. A node without neighbours is printed as 1:",
    constraints: "1 <= n <= 1000. 0 <= m <= 3000. No link appears twice.",
    examples: [
      ["4 3\n1 3\n3 4\n1 4", "1: 3 4\n3: 1 4\n4: 1 3"],
      ["1 0", "1:"],
    ],
    hidden: [
      "4 4\n1 2\n2 3\n3 4\n4 1",
      "4 2\n1 3\n2 4",
      `1000 998\n${[...treeLinks(1, 600), ...treeLinks(601, 1000)].join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, m] = reader.ints();
      const links: number[][] = range(0, n).map(() => []);
      for (const [a, b] of reader.many(m, () => reader.ints())) {
        links[a].push(b);
        links[b].push(a);
      }
      const reached = new Set([1]);
      for (const node of reached) for (const next of links[node]) reached.add(next);
      return [...reached]
        .sort(byNumber)
        .map((node) => `${node}: ${links[node].sort(byNumber).join(" ")}`.trim())
        .join("\n");
    },
  },
  {
    title: "Islands and Treasure",
    difficulty: "MEDIUM",
    statement:
      "You are given a map. -1 is water that you cannot cross, 0 is a treasure chest, and INF is empty land. You move up, down, left or right.\n\nReplace every INF by the number of steps to the nearest treasure chest. Leave INF if no chest can be reached.",
    input: `${GRID_INPUT} with -1, 0 or INF, separated by spaces.`,
    output: "The new map: one row per line, values separated by spaces.",
    constraints: "1 <= rows, columns <= 100.",
    examples: [
      ["3 3\nINF 0 INF\n-1 -1 INF\nINF INF INF", "1 0 1\n-1 -1 2\n5 4 3"],
      ["2 2\n0 -1\n-1 INF", "0 -1\n-1 INF"],
    ],
    hidden: [
      "1 1\nINF",
      "1 5\n0 INF INF INF 0",
      `100 100\n${rowsText(
        range(1, 100).map(() =>
          range(1, 100).map(() => {
            const kind = r.int(1, 100);
            return kind <= 30 ? "-1" : kind === 31 ? "0" : "INF";
          }),
        ),
      )}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const map = reader.many(rows, () => reader.words());
      const steps = distances(rows, cols, cellsOf(map, "0"), (a, b) => map[a][b] === "INF");
      return rowsText(map.map((line, a) => line.map((cell, b) => steps[a][b] ?? cell)));
    },
  },
  {
    title: "Rotting Oranges",
    difficulty: "MEDIUM",
    statement:
      "A box has cells: 0 is empty, 1 is a fresh orange, 2 is a rotten orange. Every minute, each fresh orange that touches a rotten one (up, down, left or right) becomes rotten too.\n\nPrint how many minutes it takes until no orange is fresh, or -1 if some oranges stay fresh forever.",
    input: `${GRID_INPUT} made of 0, 1 and 2 without spaces.`,
    output: "One integer.",
    constraints: "1 <= rows, columns <= 100.",
    examples: [
      ["2 4\n2110\n0111", "4"],
      ["2 3\n201\n110", "-1"],
    ],
    hidden: [
      "1 1\n0",
      "1 1\n1",
      "1 2\n02",
      "3 4\n1211\n1010\n1112",
      grid(100, 100, "11111112"),
      `100 100\n2${"1".repeat(99)}\n${`${"1".repeat(100)}\n`.repeat(99).trim()}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const box = reader.many(rows, () => [...reader.line()]);
      const steps = distances(rows, cols, cellsOf(box, "2"), (a, b) => box[a][b] === "1");
      const times = cellsOf(box, "1").map(([a, b]) => steps[a][b]);
      return String(times.includes(undefined) ? -1 : Math.max(0, ...times.map((t) => t ?? 0)));
    },
  },
  {
    title: "Pacific Atlantic Water Flow",
    difficulty: "MEDIUM",
    statement:
      "You are given the heights of an island as a grid. The Pacific Ocean touches the top and the left side, and the Atlantic Ocean touches the bottom and the right side. Rain water flows from a cell to a neighbour (up, down, left or right) that is equally high or lower, and from a border cell into the ocean next to it.\n\nPrint all cells from which water can reach both oceans.",
    input: `${GRID_INPUT} heights separated by spaces.`,
    output:
      "One cell per line: its row and its column, counted from 0. Smaller rows first, then smaller columns.",
    constraints: "1 <= rows, columns <= 60. 0 <= height <= 1000.",
    examples: [
      ["2 3\n2 6 1\n4 3 5", "0 1\n0 2\n1 0\n1 2"],
      ["1 1\n7", "0 0"],
    ],
    hidden: [
      "2 2\n1 1\n1 1",
      "4 4\n3 1 4 2\n2 5 5 6\n7 4 1 3\n2 8 2 1",
      "3 3\n9 9 9\n9 1 9\n9 9 9",
      `60 60\n${rowsText(range(1, 60).map(() => r.ints(60, 0, 6)))}`,
      `60 60\n${rowsText(range(1, 60).map((i) => range(1, 60).map((j) => i + j)))}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const height = reader.many(rows, () => reader.ints());
      const all = range(0, rows - 1).flatMap((a) =>
        range(0, cols - 1).map((b): [number, number] => [a, b]),
      );
      // Walk uphill, from each ocean into the island.
      const uphill = (a: number, b: number, fromA: number, fromB: number) =>
        height[a]?.[b] >= height[fromA][fromB];
      const names = (cells: [number, number][]) => new Set(cells.map((cell) => cell.join(" ")));
      const pacific = names(
        reach(
          all.filter(([a, b]) => a === 0 || b === 0),
          uphill,
        ),
      );
      const atlantic = names(
        reach(
          all.filter(([a, b]) => a === rows - 1 || b === cols - 1),
          uphill,
        ),
      );
      return all
        .map((cell) => cell.join(" "))
        .filter((cell) => pacific.has(cell) && atlantic.has(cell))
        .join("\n");
    },
  },
  {
    title: "Surrounded Regions",
    difficulty: "MEDIUM",
    statement:
      "You are given a board with the letters X and O. O cells that touch each other up, down, left or right form a region. A region is captured when none of its cells lies on the border of the board.\n\nChange all O cells of captured regions into X and print the board.",
    input: `${GRID_INPUT} made of X and O without spaces.`,
    output: "The new board, one row per line.",
    constraints: "1 <= rows, columns <= 100.",
    examples: [
      ["4 5\nXXXXX\nXOOXO\nXXOXX\nXOXXX", "XXXXX\nXXXXO\nXXXXX\nXOXXX"],
      ["3 3\nXOX\nXOX\nXXX", "XOX\nXOX\nXXX"],
    ],
    hidden: [
      "1 1\nO",
      "2 2\nOO\nOO",
      "3 3\nXXX\nXOX\nXXX",
      grid(100, 100, "XO"),
      grid(100, 100, "XXO"),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows, cols] = reader.ints();
      const board = reader.many(rows, () => reader.line());
      const border = cellsOf(
        board.map((line) => [...line]),
        "O",
      ).filter(([a, b]) => a === 0 || b === 0 || a === rows - 1 || b === cols - 1);
      const result = board.map(() => Array<string>(cols).fill("X"));
      for (const [a, b] of reach(border, (a, b) => board[a]?.[b] === "O")) result[a][b] = "O";
      return result.map((line) => line.join("")).join("\n");
    },
  },
  {
    title: "Course Schedule",
    difficulty: "MEDIUM",
    statement:
      "There are n courses, numbered from 0 to n - 1. Some courses need another course to be finished first. Print true if it is possible to finish all courses, otherwise print false.",
    input: COURSE_INPUT,
    output: "true or false",
    constraints: "1 <= n <= 1000. 0 <= m <= 5000. No rule appears twice.",
    examples: [
      ["3 2\n2 0\n1 2", "true"],
      ["2 2\n0 1\n1 0", "false"],
    ],
    hidden: [
      "1 0",
      "1 1\n0 0",
      "5 4\n4 1\n1 3\n4 2\n2 3",
      "4 3\n1 2\n2 3\n3 1",
      `1000 3000\n${renamedRules.join("\n")}`,
      `1000 1000\n${range(0, 999)
        .map((i) => `${i} ${(i + 1) % 1000}`)
        .join("\n")}`,
    ],
    solve: (input) => {
      const { n, order } = courseOrder(input);
      return String(order.length === n);
    },
  },
  {
    title: "Course Schedule II",
    difficulty: "MEDIUM",
    statement:
      "There are n courses, numbered from 0 to n - 1. Some courses need another course to be finished first. Print an order in which you can take all courses.\n\nThere can be many correct orders. Print this one: at every step, take the course with the smallest number that you are allowed to take.",
    input: COURSE_INPUT,
    output:
      "One line with the n courses, separated by spaces. Print impossible if there is no order.",
    constraints: "1 <= n <= 1000. 0 <= m <= 5000. No rule appears twice.",
    examples: [
      ["4 3\n0 3\n2 0\n1 3", "3 0 1 2"],
      ["3 3\n0 1\n1 2\n2 0", "impossible"],
    ],
    hidden: [
      "1 0",
      "2 1\n0 1",
      "5 4\n4 1\n1 3\n4 2\n2 3",
      "5 3\n0 4\n1 4\n2 3",
      `1000 3000\n${renamedRules.join("\n")}`,
    ],
    solve: (input) => {
      const { n, order } = courseOrder(input);
      return order.length === n ? order.join(" ") : "impossible";
    },
  },
  {
    title: "Graph Valid Tree",
    difficulty: "MEDIUM",
    statement:
      "You are given n nodes, numbered from 0 to n - 1, and links between them that go in both directions. Print true if they form a tree: all nodes are connected, and there is no circle. Otherwise print false.",
    input: EDGE_INPUT,
    output: "true or false",
    constraints:
      "1 <= n <= 2000. 0 <= m <= 5000. No link appears twice, and no node links to itself.",
    examples: [
      ["4 3\n2 0\n2 1\n2 3", "true"],
      ["4 4\n0 1\n1 2\n2 0\n2 3", "false"],
    ],
    hidden: [
      "1 0",
      "2 0",
      "4 3\n0 1\n1 2\n2 0",
      `2000 1999\n${treeLinks(0, 1999).join("\n")}`,
      `2000 1998\n${treeLinks(0, 1998).join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, m] = reader.ints();
      const { join } = groups(n);
      const noCircle = reader.many(m, () => reader.ints()).every(([a, b]) => join(a, b));
      return String(noCircle && m === n - 1);
    },
  },
  {
    title: "Number of Connected Components in an Undirected Graph",
    difficulty: "MEDIUM",
    statement:
      "You are given n nodes, numbered from 0 to n - 1, and links between them that go in both directions. Nodes that can reach each other form a group. Print the number of groups. A node without links is a group of its own.",
    input: EDGE_INPUT,
    output: "One integer.",
    constraints:
      "1 <= n <= 2000. 0 <= m <= 5000. No link appears twice, and no node links to itself.",
    examples: [
      ["5 2\n0 3\n1 4", "3"],
      ["4 3\n0 1\n1 2\n2 3", "1"],
    ],
    hidden: [
      "1 0",
      "5 0",
      "4 4\n0 1\n1 2\n2 3\n3 0",
      `2000 1500\n${[...treeLinks(0, 700), ...treeLinks(1000, 1800)].join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, m] = reader.ints();
      const { join } = groups(n);
      return String(n - reader.many(m, () => reader.ints()).filter(([a, b]) => join(a, b)).length);
    },
  },
  {
    title: "Redundant Connection",
    difficulty: "MEDIUM",
    statement:
      "A tree with n nodes, numbered from 1 to n, got one extra link. Now it has n links and exactly one circle. Print the link that can be removed so that it is a tree again. If several links are possible, print the one that comes last in the input.",
    input: "Line 1: n.\nNext n lines: two nodes that are linked.",
    output: "The two nodes of the link, in the same order as in the input.",
    constraints: "3 <= n <= 1000. No link appears twice.",
    examples: [
      ["4\n1 4\n4 3\n2 3\n1 3", "1 3"],
      ["5\n5 1\n1 2\n2 5\n3 2\n4 3", "2 5"],
    ],
    hidden: [
      "3\n1 2\n2 3\n1 3",
      "3\n3 1\n2 3\n1 2",
      (() => {
        // A long line 1-2-...-1000 with one link that closes a circle in the middle.
        const links = range(1, 999).map((i) => `${i} ${i + 1}`);
        return `1000\n${r.shuffle([...links, "200 700"]).join("\n")}`;
      })(),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const n = reader.int();
      const { join } = groups(n);
      return reader
        .many(n, () => reader.ints())
        .find(([a, b]) => !join(a, b))!
        .join(" ");
    },
  },
  {
    title: "Word Ladder",
    difficulty: "HARD",
    statement:
      "You want to turn a start word into an end word. In every step you change exactly one letter, and every new word has to be in the given list. The start word does not have to be in the list, but the end word does.\n\nPrint the number of words in the shortest chain, including the start and the end word. Print 0 if it is not possible.",
    input:
      "Line 1: the start word.\nLine 2: the end word.\nLine 3: n, the number of words in the list.\nNext n lines: one word each.",
    output: "One integer.",
    constraints:
      "1 <= length of a word <= 10, all words are equally long. 1 <= n <= 1000. Lowercase English letters only. The start and the end word are different.",
    examples: [
      ["pig\nrat\n5\npit\nbig\npat\nrat\nrag", "4"],
      ["pig\nrat\n3\nbig\npit\nrat", "0"],
    ],
    hidden: [
      "a\nc\n3\na\nb\nc",
      "cold\nwarm\n6\ncord\ncard\nward\nwarm\nword\nwarp",
      "abc\nxyz\n2\nabz\nxyz",
      `${fourLetterWords[0]}\n${fourLetterWords[500]}\n${fourLetterWords.length}\n${fourLetterWords.join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const start = reader.line();
      const end = reader.line();
      const left = new Set(reader.many(reader.int(), () => reader.line()));
      let words = [start];
      for (let length = 1; words.length > 0; length++) {
        if (words.includes(end)) return String(length);
        words = [...left].filter((next) =>
          words.some((word) => [...word].filter((c, i) => c !== next[i]).length === 1),
        );
        for (const word of words) left.delete(word);
      }
      return "0";
    },
  },
];
