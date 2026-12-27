import {
  Reader,
  TREE_INPUT,
  parseTree,
  random,
  range,
  searchTree,
  treeText,
  type TreeNode,
} from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(7);

// Search trees built from shuffled numbers: big, but not deep enough to break recursion.
const bigSearchTree = treeText(searchTree(r.shuffle(range(1, 3000))));
const mirrored = (node: TreeNode | null): TreeNode | null =>
  node && { value: node.value, left: mirrored(node.right), right: mirrored(node.left) };

// A random shape with random values.
const randomTree = (size: number, min: number, max: number) => {
  const relabel = (node: TreeNode | null): TreeNode | null =>
    node && { value: r.int(min, max), left: relabel(node.left), right: relabel(node.right) };
  return treeText(relabel(searchTree(r.shuffle(range(1, size)))));
};

// Every node has only a right child: 1 -> 2 -> 3 ...
const chain = (size: number) => [1, ...range(2, size).flatMap((i) => ["null", i])].join(" ");

const readTree = (reader: Reader) => parseTree(reader.words());
const depth = (node: TreeNode | null): number =>
  node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0;
const inOrder = (node: TreeNode | null): number[] =>
  node ? [...inOrder(node.left), node.value, ...inOrder(node.right)] : [];

function levels(root: TreeNode | null): number[][] {
  const result: number[][] = [];
  let row = root ? [root] : [];
  while (row.length > 0) {
    result.push(row.map((node) => node.value));
    row = row.flatMap((node) => [node.left, node.right]).filter((node) => node !== null);
  }
  return result;
}

const firstTree = bigSearchTree.split(" ");
const lastValueChanged = [...firstTree.slice(0, -1), "9999"].join(" ");

const ONE_TREE = `One line: ${TREE_INPUT}`;
const SIZE = "1 <= number of nodes <= 3000. The tree is at most 500 levels deep.";

export const trees: ProblemSeed[] = [
  {
    title: "Invert Binary Tree",
    difficulty: "EASY",
    statement:
      "You are given a binary tree. Mirror it: at every node, swap the left and the right child. Print the new tree.",
    input: ONE_TREE,
    output: "The mirrored tree, in the same format as the input.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["8 3 9 1 5 null 12", "8 9 3 12 null 5 1"],
      ["3 2", "3 null 2"],
    ],
    hidden: ["1", "1 2 null 3", "6 1 9 null 2 7", chain(300), randomTree(3000, -1000, 1000)],
    solve: (input) => treeText(mirrored(readTree(new Reader(input)))),
  },
  {
    title: "Maximum Depth of Binary Tree",
    difficulty: "EASY",
    statement:
      "You are given a binary tree. Print its depth: the number of nodes on the longest way from the root down to a leaf.",
    input: ONE_TREE,
    output: "One integer.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["6 4 9 null 5 null null 7", "4"],
      ["5", "1"],
    ],
    hidden: ["1 null 2", "2 7 1 null null 8 4", chain(500), randomTree(3000, -1000, 1000)],
    solve: (input) => String(depth(readTree(new Reader(input)))),
  },
  {
    title: "Diameter of Binary Tree",
    difficulty: "EASY",
    statement:
      "You are given a binary tree. Print the length of the longest path between any two nodes, counted in links. The path does not have to go through the root.",
    input: ONE_TREE,
    output: "One integer.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["4 2 9 1 3 null null null null 5", "4"],
      ["6 1 8", "2"],
    ],
    hidden: [
      "1",
      "1 2",
      "7 null 3 9 2 5",
      "1 2 null 3 4 5 null null 6 7 null null 8",
      chain(500),
      randomTree(3000, -1000, 1000),
    ],
    solve: (input) => {
      let best = 0;
      const walk = (node: TreeNode | null): number => {
        if (!node) return 0;
        const left = walk(node.left);
        const right = walk(node.right);
        best = Math.max(best, left + right);
        return 1 + Math.max(left, right);
      };
      walk(readTree(new Reader(input)));
      return String(best);
    },
  },
  {
    title: "Balanced Binary Tree",
    difficulty: "EASY",
    statement:
      "A binary tree is balanced when, at every node, the depth of the left side and the depth of the right side differ by at most 1. Print true if the given tree is balanced, otherwise print false.",
    input: ONE_TREE,
    output: "true or false",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["8 3 6 1", "true"],
      ["8 3 6 1 null null null 4", "false"],
    ],
    hidden: [
      "1",
      "1 2",
      "1 null 2 null 3",
      "5 1 1 2 null null 2 9 null null 9",
      range(1, 2047).join(" "),
      randomTree(3000, -1000, 1000),
    ],
    solve: (input) => {
      const balanced = (node: TreeNode | null): boolean =>
        !node ||
        (Math.abs(depth(node.left) - depth(node.right)) <= 1 &&
          balanced(node.left) &&
          balanced(node.right));
      return String(balanced(readTree(new Reader(input))));
    },
  },
  {
    title: "Same Binary Tree",
    difficulty: "EASY",
    statement:
      "You are given two binary trees. Print true if they have the same shape and the same value at every place, otherwise print false.",
    input: `Two lines, one tree each. A tree is written like this: ${TREE_INPUT}`,
    output: "true or false",
    constraints: `${SIZE} -10000 <= value <= 10000.`,
    examples: [
      ["6 2 9\n6 2 9", "true"],
      ["4 7\n4 null 7", "false"],
    ],
    hidden: [
      "1\n1",
      "1\n2",
      "1 2 3\n1 3 2",
      "1 2 3\n1 2",
      `${bigSearchTree}\n${bigSearchTree}`,
      `${bigSearchTree}\n${lastValueChanged}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      return String(treeText(readTree(reader)) === treeText(readTree(reader)));
    },
  },
  {
    title: "Subtree of Another Tree",
    difficulty: "EASY",
    statement:
      "You are given a big tree and a small tree. Print true if some node of the big tree, together with everything below it, looks exactly like the small tree. Otherwise print false.",
    input: `Line 1: the big tree.\nLine 2: the small tree.\nA tree is written like this: ${TREE_INPUT}`,
    output: "true or false",
    constraints: `${SIZE} -10000 <= value <= 10000.`,
    examples: [
      ["8 3 6 1 9\n3 1 9", "true"],
      ["8 3 6 1 9 null null 4\n3 1 9", "false"],
    ],
    hidden: [
      "1\n1",
      "1 2\n2",
      "12\n2",
      "7 5 2 6 null 9\n7 6 9",
      `${bigSearchTree}\n${treeText(parseTree(firstTree)!.right)}`,
      `${bigSearchTree}\n${lastValueChanged}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const big = readTree(reader);
      const small = treeText(readTree(reader));
      const found = (node: TreeNode | null): boolean =>
        node !== null && (treeText(node) === small || found(node.left) || found(node.right));
      return String(found(big));
    },
  },
  {
    title: "Lowest Common Ancestor of a Binary Search Tree",
    difficulty: "MEDIUM",
    statement:
      "You are given a binary search tree and two values p and q that are both in it. Print the value of the lowest node that has both of them below it. A node also counts as being below itself.",
    input: `Line 1: ${TREE_INPUT}\nLine 2: p and q.`,
    output: "One integer.",
    constraints: `2 <= number of nodes <= 3000. All values are different. p and q are different.`,
    examples: [
      ["10 4 15 2 7 12 20\n2 7", "4"],
      ["10 4 15 2 7 12 20\n7 12", "10"],
    ],
    hidden: [
      "2 1\n2 1",
      "20 9 30 5 14 25 33 null null 11 17\n17 9",
      "20 9 30 5 14 25 33 null null 11 17\n33 5",
      `${bigSearchTree}\n2900 2950`,
      `${bigSearchTree}\n1 2`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      let node = readTree(reader)!;
      const [p, q] = reader.ints();
      while ((p < node.value && q < node.value) || (p > node.value && q > node.value)) {
        node = (p < node.value ? node.left : node.right)!;
      }
      return String(node.value);
    },
  },
  {
    title: "Binary Tree Level Order Traversal",
    difficulty: "MEDIUM",
    statement:
      "You are given a binary tree. Print its values level by level, from the root down. Every level gets its own line, from left to right.",
    input: ONE_TREE,
    output: "One line per level, values separated by spaces.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["5 1 8 null 2 6 9", "5\n1 8\n2 6 9"],
      ["4 7 3 null null 10", "4\n7 3\n10"],
    ],
    hidden: ["1", "1 2 null 3 null 4", chain(100), randomTree(3000, -1000, 1000)],
    solve: (input) =>
      levels(readTree(new Reader(input)))
        .map((row) => row.join(" "))
        .join("\n"),
  },
  {
    title: "Binary Tree Right Side View",
    difficulty: "MEDIUM",
    statement:
      "You stand on the right side of a binary tree. On every level you only see the node that is furthest to the right. Print the values you see, from top to bottom.",
    input: ONE_TREE,
    output: "One line with the values, separated by spaces.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["6 2 9 4", "6 9 4"],
      ["5 1 8 null 3", "5 8 3"],
    ],
    hidden: ["1", "1 2 null 3", "4 6 1 null 9 null 2", chain(100), randomTree(3000, -1000, 1000)],
    solve: (input) =>
      levels(readTree(new Reader(input)))
        .map((row) => row.at(-1))
        .join(" "),
  },
  {
    title: "Count Good Nodes in Binary Tree",
    difficulty: "MEDIUM",
    statement:
      "A node is good when no node on the way from the root to it has a larger value. The root is always good. Print how many good nodes the tree has.",
    input: ONE_TREE,
    output: "One integer.",
    constraints: `${SIZE} -10000 <= value <= 10000.`,
    examples: [
      ["4 6 2 1 7 5", "4"],
      ["3 -1 3 0", "2"],
    ],
    hidden: ["7", "5 5 null 8 1", "9 8 7 6", chain(300), randomTree(3000, -10000, 10000)],
    solve: (input) => {
      const count = (node: TreeNode | null, highest: number): number =>
        node
          ? Number(node.value >= highest) +
            count(node.left, Math.max(highest, node.value)) +
            count(node.right, Math.max(highest, node.value))
          : 0;
      return String(count(readTree(new Reader(input)), -Infinity));
    },
  },
  {
    title: "Validate Binary Search Tree",
    difficulty: "MEDIUM",
    statement:
      "In a binary search tree, all values on the left side of a node are smaller than the node, and all values on the right side are larger. This has to be true at every node, for the whole side and not only for the direct child.\n\nPrint true if the given tree is a binary search tree, otherwise print false.",
    input: ONE_TREE,
    output: "true or false",
    constraints: `${SIZE} -10000 <= value <= 10000. Equal values are not allowed in a search tree.`,
    examples: [
      ["6 2 9", "true"],
      ["4 7 5", "false"],
    ],
    hidden: [
      "1",
      "2 2 2",
      "10 5 14 null null 8 20",
      "9 2 7 null null 5 12",
      "3 1 5 0 2 4 6",
      bigSearchTree,
      lastValueChanged,
    ],
    solve: (input) => {
      const values = inOrder(readTree(new Reader(input)));
      return String(values.every((value, i) => i === 0 || values[i - 1] < value));
    },
  },
  {
    title: "Kth Smallest Element in a BST",
    difficulty: "MEDIUM",
    statement:
      "You are given a binary search tree and a number k. Print the k-th smallest value in the tree (k = 1 is the smallest).",
    input: `Line 1: ${TREE_INPUT}\nLine 2: k.`,
    output: "One integer.",
    constraints: "1 <= k <= number of nodes <= 3000. All values are different.",
    examples: [
      ["7 3 9 1\n2", "3"],
      ["6 4 8\n3", "8"],
    ],
    hidden: [
      "1\n1",
      "9 6 12 4 7 null null 2\n4",
      `${bigSearchTree}\n1777`,
      `${bigSearchTree}\n3000`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const values = inOrder(readTree(reader));
      return String(values[reader.int() - 1]);
    },
  },
  {
    title: "Construct Binary Tree From Preorder and Inorder Traversal",
    difficulty: "MEDIUM",
    statement:
      "The values of a binary tree were written down in two ways. Preorder: the node itself, then its left side, then its right side. Inorder: the left side, then the node itself, then the right side.\n\nBuild the tree again from these two lists and print it level by level.",
    input: "Line 1: the values in preorder.\nLine 2: the values in inorder.",
    output: `One line: ${TREE_INPUT}`,
    constraints: "1 <= number of nodes <= 1000. All values are different.",
    examples: [
      ["6 2 9 4\n2 6 4 9", "6 2 9 null null 4"],
      ["5\n5", "5"],
    ],
    hidden: [
      "1 2\n2 1",
      "1 2\n1 2",
      "8 1 6 2 5\n1 8 2 6 5",
      (() => {
        const root = searchTree(r.shuffle(range(1, 1000)));
        const preorder = (node: TreeNode | null): number[] =>
          node ? [node.value, ...preorder(node.left), ...preorder(node.right)] : [];
        return `${preorder(root).join(" ")}\n${inOrder(root).join(" ")}`;
      })(),
      `${range(1, 400).join(" ")}\n${range(1, 400).reverse().join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const preorder = reader.ints();
      const inorder = reader.ints();
      const build = (low: number, high: number): TreeNode | null => {
        if (low > high) return null;
        const value = preorder.shift()!;
        const at = inorder.indexOf(value);
        return { value, left: build(low, at - 1), right: build(at + 1, high) };
      };
      return treeText(build(0, inorder.length - 1));
    },
  },
  {
    title: "Binary Tree Maximum Path Sum",
    difficulty: "HARD",
    statement:
      "A path in a binary tree goes from node to node along the links and never visits a node twice. It can start and end anywhere and does not have to go through the root. It has at least one node.\n\nPrint the largest sum of values that a path can have.",
    input: ONE_TREE,
    output: "One integer.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["4 7 5", "16"],
      ["-8 6 11 null null 9 3", "23"],
    ],
    hidden: ["-3", "2 -1", "-20 4 13 null null 6 8", "-2 -1 -3", randomTree(3000, -1000, 1000)],
    solve: (input) => {
      let best = -Infinity;
      // The best sum of a path that starts at this node and goes down.
      const down = (node: TreeNode | null): number => {
        if (!node) return 0;
        const left = Math.max(0, down(node.left));
        const right = Math.max(0, down(node.right));
        best = Math.max(best, node.value + left + right);
        return node.value + Math.max(left, right);
      };
      down(readTree(new Reader(input)));
      return String(best);
    },
  },
  {
    title: "Serialize and Deserialize Binary Tree",
    difficulty: "HARD",
    statement:
      "A tree has to be turned into one line of text, and back into a tree. Use this text format: write the node, then its whole left side, then its whole right side, with # for every missing child.\n\nExample: a root 1 with only a left child 2 becomes 1 2 # # #\n\nYour program must do both directions.",
    input: `Line 1: the word serialize or deserialize.\nLine 2: for serialize, the tree level by level. For deserialize, the text in the # format.\nLevel by level means: ${TREE_INPUT}`,
    output: "For serialize: the text in the # format.\nFor deserialize: the tree level by level.",
    constraints: `${SIZE} -1000 <= value <= 1000.`,
    examples: [
      ["serialize\n7 4 9 null null 8", "7 4 # # 9 8 # # #"],
      ["deserialize\n1 2 # # #", "1 2"],
    ],
    hidden: [
      "serialize\n-7",
      "deserialize\n5 # #",
      "deserialize\n1 # 2 # 3 # #",
      `serialize\n${randomTree(3000, -1000, 1000)}`,
      `deserialize\n${range(1, 400).join(" ")}${" #".repeat(401)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      if (reader.line() === "serialize") {
        const write = (node: TreeNode | null): string =>
          node ? `${node.value} ${write(node.left)} ${write(node.right)}` : "#";
        return write(readTree(reader));
      }
      const words = reader.words();
      let at = 0;
      const read = (): TreeNode | null => {
        const word = words[at++];
        return word === "#" ? null : { value: Number(word), left: read(), right: read() };
      };
      return treeText(read());
    },
  },
];
