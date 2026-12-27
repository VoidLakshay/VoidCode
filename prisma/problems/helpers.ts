// Small tools shared by the problem files: reading input, making tests, binary trees.

/** Reads the input line by line, like a student's program would. */
export class Reader {
  private readonly lines: string[];
  private at = 0;

  constructor(input: string) {
    this.lines = input.split("\n");
  }

  line(): string {
    return (this.lines[this.at++] ?? "").trim();
  }

  words(): string[] {
    return this.line().split(/\s+/).filter(Boolean);
  }

  ints(): number[] {
    return this.words().map(Number);
  }

  int(): number {
    return Number(this.line());
  }

  /** The next `count` lines, each one read by `parse`. */
  many<T>(count: number, parse: () => T): T[] {
    return Array.from({ length: count }, parse);
  }
}

/** Numbers that look random but are the same on every run, so the tests never change. */
export function random(seed: number) {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));

  return {
    int,
    ints: (count: number, min: number, max: number) =>
      Array.from({ length: count }, () => int(min, max)),
    text: (length: number, letters: string) =>
      Array.from({ length }, () => letters[int(0, letters.length - 1)]).join(""),
    shuffle: <T>(items: T[]): T[] => {
      const result = [...items];
      for (let i = result.length - 1; i > 0; i--) {
        const j = int(0, i);
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    },
  };
}

/** 1, 2, 3 ... or any other range, both ends included. */
export const range = (from: number, to: number) =>
  Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export const byNumber = (a: number, b: number) => a - b;

/** Rows of numbers as text, one row per line. */
export const rowsText = (rows: (number | string)[][]) => rows.map((r) => r.join(" ")).join("\n");

/** Compares two lists like words in a dictionary: a list comes before its own extensions. */
export function compareLists(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}

export interface TreeNode {
  value: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

/** "1 2 3 null 4" (level by level, null = no child) -> the root of the tree. */
export function parseTree(words: string[]): TreeNode | null {
  const node = (word: string | undefined): TreeNode | null =>
    word === undefined || word === "null" ? null : { value: Number(word), left: null, right: null };

  const root = node(words[0]);
  const queue = root ? [root] : [];
  let i = 1;

  for (const parent of queue) {
    parent.left = node(words[i++]);
    parent.right = node(words[i++]);
    if (parent.left) queue.push(parent.left);
    if (parent.right) queue.push(parent.right);
  }

  return root;
}

/** The opposite of parseTree. The nulls at the very end are left out. */
export function treeText(root: TreeNode | null): string {
  const words: string[] = [];
  const queue: (TreeNode | null)[] = [root];

  for (const node of queue) {
    words.push(node ? String(node.value) : "null");
    if (node) queue.push(node.left, node.right);
  }

  while (words.at(-1) === "null") words.pop();
  return words.join(" ");
}

/** Inserts the values one by one into a binary search tree (equal values are skipped). */
export function searchTree(values: number[]): TreeNode | null {
  let root: TreeNode | null = null;

  for (const value of values) {
    const added: TreeNode = { value, left: null, right: null };
    if (!root) {
      root = added;
      continue;
    }
    let node: TreeNode = root;
    while (value !== node.value) {
      const side = value < node.value ? "left" : "right";
      const child: TreeNode | null = node[side];
      if (!child) {
        node[side] = added;
        break;
      }
      node = child;
    }
  }

  return root;
}

export const TREE_INPUT =
  "the tree, level by level from left to right, values separated by spaces. The word null marks a missing child. Nulls at the end are left out.";
