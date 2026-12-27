import { Reader, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(10);

const word = (min: number, max: number, letters = "abcd") => r.text(r.int(min, max), letters);

export const tries: ProblemSeed[] = [
  {
    title: "Implement Trie (Prefix Tree)",
    difficulty: "MEDIUM",
    statement:
      "A trie stores words letter by letter, so that words with the same beginning share their first nodes. Build one that understands these commands:\n\ninsert word: store the word\nsearch word: print true if exactly this word was stored, otherwise false\nstartsWith text: print true if any stored word begins with this text, otherwise false",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every search and startsWith command.",
    constraints:
      "1 <= n <= 10000. 1 <= length of a word <= 100. Lowercase English letters only. There is at least one search or startsWith.",
    examples: [
      [
        "6\ninsert cart\nsearch cart\nsearch car\nstartsWith car\ninsert car\nsearch car",
        "true\nfalse\ntrue\ntrue",
      ],
      ["1\nsearch a", "false"],
    ],
    hidden: [
      "4\ninsert a\nstartsWith a\nstartsWith ab\nsearch a",
      "5\ninsert planet\ninsert plan\nsearch plane\nstartsWith plane\nsearch planet",
      `10000\n${range(1, 10000)
        .map(() => `${["insert", "search", "startsWith"][r.int(0, 2)]} ${word(1, 8)}`)
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const words = new Set<string>();
      const beginnings = new Set<string>();
      const out: boolean[] = [];
      for (const [command, text] of reader.many(reader.int(), () => reader.words())) {
        if (command === "insert") {
          words.add(text);
          for (let i = 1; i <= text.length; i++) beginnings.add(text.slice(0, i));
        } else {
          out.push((command === "search" ? words : beginnings).has(text));
        }
      }
      return out.join("\n");
    },
  },
  {
    title: "Design Add and Search Words Data Structure",
    difficulty: "MEDIUM",
    statement:
      "Build a dictionary with a joker. It understands these commands:\n\nadd word: store the word\nsearch pattern: print true if a stored word fits the pattern, otherwise false. A dot in the pattern fits any single letter.",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every search command.",
    constraints:
      "1 <= n <= 5000. 1 <= length <= 20. Lowercase English letters, and at most 2 dots in a pattern. There is at least one search.",
    examples: [
      [
        "6\nadd pen\nadd pan\nsearch pin\nsearch p.n\nsearch pa.\nsearch .e.",
        "false\ntrue\ntrue\ntrue",
      ],
      ["2\nadd a\nsearch ..", "false"],
    ],
    hidden: [
      "1\nsearch .",
      "5\nadd to\nadd tin\nsearch t\nsearch .to\nsearch ti.",
      "4\nadd abc\nsearch ab\nsearch .bc\nsearch abc.",
      `5000\n${range(1, 5000)
        .map(() => {
          if (r.int(0, 1)) return `add ${word(2, 7)}`;
          const letters = [...word(2, 7)];
          for (let i = 0; i < 2; i++) if (r.int(0, 1)) letters[r.int(0, letters.length - 1)] = ".";
          return `search ${letters.join("")}`;
        })
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const words = new Set<string>();
      const out: boolean[] = [];
      for (const [command, text] of reader.many(reader.int(), () => reader.words())) {
        if (command === "add") words.add(text);
        else out.push([...words].some((w) => new RegExp(`^${text}$`).test(w)));
      }
      return out.join("\n");
    },
  },
  {
    title: "Word Search II",
    difficulty: "HARD",
    statement:
      "You are given a grid of letters and a list of words. A word is in the grid if you can spell it by starting at any cell and always moving to a neighbour cell (up, down, left or right), without using a cell twice for the same word.\n\nPrint all words of the list that are in the grid, in alphabetical order.",
    input:
      "Line 1: the number of rows and the number of columns.\nNext lines: one row each, letters without spaces.\nNext line: n, the number of words.\nNext n lines: one word each.",
    output: "One word per line. Print none if no word is in the grid.",
    constraints:
      "1 <= rows, columns <= 12. 1 <= n <= 2000. 1 <= length of a word <= 10. Lowercase English letters only. All words are different.",
    examples: [
      ["2 4\nlamp\nedit\n4\nlamp\nmap\ntip\nlead", "lamp"],
      ["2 2\nxo\nxo\n1\nxoxo", "none"],
    ],
    hidden: [
      "1 1\na\n1\na",
      "2 2\nab\ncd\n4\nabdc\nabcd\nac\ndb",
      "3 4\nstor\nrane\nkeym\n5\nstare\nmoney\nark\nrot\nyen",
      (() => {
        const rows = range(1, 12).map(() => r.text(12, "abcdefgh"));
        const words = new Set(range(1, 2300).map(() => word(3, 7, "abcdefgh")));
        const list = [...words].slice(0, 2000);
        return `12 12\n${rows.join("\n")}\n${list.length}\n${list.join("\n")}`;
      })(),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [rows] = reader.ints();
      const grid = reader.many(rows, () => [...reader.line()]);
      const spell = (row: number, col: number, text: string): boolean => {
        if (text === "") return true;
        if (grid[row]?.[col] !== text[0]) return false;
        grid[row][col] = "";
        const rest = text.slice(1);
        const found =
          spell(row + 1, col, rest) ||
          spell(row - 1, col, rest) ||
          spell(row, col + 1, rest) ||
          spell(row, col - 1, rest);
        grid[row][col] = text[0];
        return found;
      };
      return (
        reader
          .many(reader.int(), () => reader.line())
          .filter((text) => grid.some((line, row) => line.some((_, col) => spell(row, col, text))))
          .sort()
          .join("\n") || "none"
      );
    },
  },
];
