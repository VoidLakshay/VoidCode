import { Reader, byNumber, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(6);

const LIST = "the values of the list, separated by spaces.";

export const linkedList: ProblemSeed[] = [
  {
    title: "Reverse Linked List",
    difficulty: "EASY",
    statement:
      "You are given the values of a linked list. Build the list, reverse it by changing the links, and print its values from the new head to the end.",
    input: `One line: ${LIST}`,
    output: "The reversed list, values separated by spaces.",
    constraints: "1 <= n <= 5000. -5000 <= value <= 5000.",
    examples: [
      ["4 8 1 6", "6 1 8 4"],
      ["3 9", "9 3"],
    ],
    hidden: ["5", "1 1 2", "-1 -2 -3", r.ints(5000, -5000, 5000).join(" ")],
    solve: (input) => new Reader(input).words().reverse().join(" "),
  },
  {
    title: "Merge Two Sorted Lists",
    difficulty: "EASY",
    statement:
      "You are given two linked lists that are sorted from small to large. Join them into one sorted list by linking the existing nodes together, and print it.",
    input: "Line 1: the values of the first list.\nLine 2: the values of the second list.",
    output: "The merged list, values separated by spaces.",
    constraints: "1 <= length of each list <= 5000. -10^4 <= value <= 10^4.",
    examples: [
      ["2 5 9\n1 5 7", "1 2 5 5 7 9"],
      ["7\n0", "0 7"],
    ],
    hidden: [
      "1\n1",
      "1 2 3\n4 5 6",
      "5 6\n-3 -2 9 10",
      `${r.ints(5000, -10000, 10000).sort(byNumber).join(" ")}\n${r.ints(4000, -10000, 10000).sort(byNumber).join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      return [...reader.ints(), ...reader.ints()].sort(byNumber).join(" ");
    },
  },
  {
    title: "Linked List Cycle",
    difficulty: "EASY",
    statement:
      "Nodes are numbered from 0 to n - 1, and node 0 is the head of a linked list. For every node you know the number of the node it links to, or -1 if it links to nothing. Not every node has to be part of the list.\n\nPrint true if you would walk in a circle forever when you start at the head, and false if you reach an end.\n\nTry to solve it with constant extra memory.",
    input: "One line with n integers: the next node of node 0, of node 1, and so on.",
    output: "true or false",
    constraints: "1 <= n <= 10000. Every number is -1 or a valid node.",
    examples: [
      ["1 2 3 4 2", "true"],
      ["1 2 3 -1", "false"],
    ],
    hidden: [
      "-1",
      "0",
      "1 -1 2",
      "2 0 1",
      "3 2 1 -1",
      [...range(1, 9999), -1].join(" "),
      [...range(1, 9999), 5000].join(" "),
    ],
    solve: (input) => {
      const next = new Reader(input).ints();
      const seen = new Set<number>();
      let node = 0;
      while (node !== -1) {
        if (seen.has(node)) return "true";
        seen.add(node);
        node = next[node];
      }
      return "false";
    },
  },
  {
    title: "Reorder List",
    difficulty: "MEDIUM",
    statement:
      "You are given a linked list. Rearrange its nodes like this: the first node, the last node, the second node, the second to last node, and so on. Print the new list.\n\nTry to do it by changing links, without copying the values into an array.",
    input: `One line: ${LIST}`,
    output: "The reordered list, values separated by spaces.",
    constraints: "1 <= n <= 10000. 1 <= value <= 10000.",
    examples: [
      ["5 1 7 3", "5 3 1 7"],
      ["9 4 6 2 8", "9 8 4 2 6"],
    ],
    hidden: ["1", "1 2", "1 2 3", range(1, 10000).join(" "), range(1, 9999).join(" ")],
    solve: (input) => {
      const values = new Reader(input).words();
      const out: string[] = [];
      while (values.length > 0) {
        out.push(values.shift()!);
        if (values.length > 0) out.push(values.pop()!);
      }
      return out.join(" ");
    },
  },
  {
    title: "Remove Nth Node From End of List",
    difficulty: "MEDIUM",
    statement:
      "You are given a linked list and a number n. Remove the n-th node counted from the end (n = 1 is the last node) and print the list.\n\nTry to do it by walking through the list only once.",
    input: `Line 1: ${LIST}\nLine 2: n.`,
    output: "The remaining list, values separated by spaces. Print empty if nothing is left.",
    constraints: "1 <= n <= length of the list <= 5000. 0 <= value <= 1000.",
    examples: [
      ["6 2 9 4\n3", "6 9 4"],
      ["5\n1", "empty"],
    ],
    hidden: ["1 2\n1", "1 2\n2", "1 2 3 4 5\n5", `${r.ints(5000, 0, 1000).join(" ")}\n4321`],
    solve: (input) => {
      const reader = new Reader(input);
      const values = reader.words();
      values.splice(values.length - reader.int(), 1);
      return values.join(" ") || "empty";
    },
  },
  {
    title: "Copy List With Random Pointer",
    difficulty: "MEDIUM",
    statement:
      "Every node of this linked list has a value, a link to the next node, and a second link that points to any node of the list, or to nothing.\n\nMake a full copy with new nodes only: both links in the copy must point to nodes of the copy. Then walk through the copy, and for each node print its value and the value of the node its second link points to.\n\nThe judge only sees what you print, so be honest with yourself: no link of the copy may lead back into the original.",
    input:
      "Line 1: n, the number of nodes.\nNext n lines: the value of the node, and the position (counted from 0) of the node its second link points to, or null.",
    output: "n lines: the value of the node, and the value behind its second link, or null.",
    constraints: "1 <= n <= 1000. -10^4 <= value <= 10^4.",
    examples: [
      ["3\n8 2\n6 null\n2 0", "8 2\n6 null\n2 8"],
      ["1\n9 0", "9 9"],
    ],
    hidden: [
      "1\n1 null",
      "2\n1 1\n2 1",
      "3\n4 null\n4 2\n4 0",
      `1000\n${range(1, 1000)
        .map(() => `${r.int(-10000, 10000)} ${r.int(0, 9) ? r.int(0, 999) : "null"}`)
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const nodes = reader.many(reader.int(), () => reader.words());
      return nodes
        .map(([value, to]) => `${value} ${to === "null" ? "null" : nodes[Number(to)][0]}`)
        .join("\n");
    },
  },
  {
    title: "Add Two Numbers",
    difficulty: "MEDIUM",
    statement:
      "Two whole numbers are stored as linked lists, one digit per node, with the LAST digit first. So 321 is stored as 1 2 3. Add the two numbers and print the sum in the same way.",
    input:
      "Line 1: the digits of the first number, last digit first.\nLine 2: the digits of the second number, last digit first.",
    output: "The digits of the sum, last digit first, separated by spaces.",
    constraints: "1 <= digits of each number <= 1000. No number starts with 0, except 0 itself.",
    examples: [
      ["7 1 4\n2 5 3", "9 6 7"],
      ["8\n6", "4 1"],
    ],
    hidden: [
      "0\n0",
      "6 8 1\n7 5 2",
      "9 9 9 9\n1",
      "5\n5 9 9",
      `${"9 ".repeat(1000).trim()}\n${"9 ".repeat(999).trim()}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const number = () => BigInt(reader.words().reverse().join(""));
      return [...String(number() + number())].reverse().join(" ");
    },
  },
  {
    title: "Find the Duplicate Number",
    difficulty: "MEDIUM",
    statement:
      "A list has n + 1 integers, and every one is between 1 and n. Exactly one value appears more than once (it can appear many times). Print that value.\n\nTry to do it without changing the list and with constant extra memory.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 20000.",
    examples: [
      ["4 1 3 5 3 2", "3"],
      ["2 1 2 2", "2"],
    ],
    hidden: [
      "1 1",
      "5 2 1 5 4 3",
      "2 2 2 2 2",
      r.shuffle([...range(1, 20000), 12345]).join(" "),
      r.shuffle([...range(1, 10000), ...range(1, 10001).map(() => 77)]).join(" "),
    ],
    solve: (input) => {
      const seen = new Set<number>();
      for (const n of new Reader(input).ints()) {
        if (seen.has(n)) return String(n);
        seen.add(n);
      }
      throw new Error("No duplicate in the test");
    },
  },
  {
    title: "LRU Cache",
    difficulty: "MEDIUM",
    statement:
      "Build a cache that holds a limited number of keys. When it is full and a new key arrives, the key that was not used for the longest time is thrown out. It gets these commands:\n\nput key value: store the value. If the key exists, replace its value.\nget key: print the value of the key, or -1 if it is not in the cache.\n\nBoth put and get count as using the key. Try to make both take constant time.",
    input: "Line 1: the capacity, and n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every get command.",
    constraints:
      "1 <= capacity <= 1000. 1 <= n <= 20000. 0 <= key, value <= 10000. There is at least one get.",
    examples: [
      ["2 6\nput 4 40\nput 7 70\nget 4\nput 9 90\nget 7\nget 4", "40\n-1\n40"],
      ["1 3\nput 5 1\nput 5 2\nget 5", "2"],
    ],
    hidden: [
      "1 1\nget 4",
      "3 9\nput 1 5\nput 2 6\nput 3 7\nget 1\nput 4 8\nget 2\nget 3\nput 5 9\nget 1",
      "2 6\nput 1 1\nput 2 2\nput 1 9\nput 3 3\nget 1\nget 2",
      `500 20000\n${range(1, 20000)
        .map(() =>
          r.int(0, 1) ? `put ${r.int(0, 900)} ${r.int(0, 10000)}` : `get ${r.int(0, 900)}`,
        )
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [capacity, n] = reader.ints();
      const cache = new Map<string, string>(); // a Map keeps the order: oldest first
      const out: string[] = [];
      for (const [command, key, value] of reader.many(n, () => reader.words())) {
        const current = command === "put" ? value : cache.get(key);
        if (command === "get") out.push(current ?? "-1");
        if (current === undefined) continue;
        cache.delete(key);
        cache.set(key, current);
        if (cache.size > capacity) cache.delete(cache.keys().next().value!);
      }
      return out.join("\n");
    },
  },
  {
    title: "Merge K Sorted Lists",
    difficulty: "HARD",
    statement:
      "You are given k linked lists. Each one is sorted from small to large. Join all of them into one sorted list and print it.",
    input: "Line 1: k, the number of lists.\nNext k lines: the values of one list each.",
    output: "The merged list, values separated by spaces.",
    constraints:
      "1 <= k <= 1000. Every list has at least one value. At most 20000 values in total. -10^4 <= value <= 10^4.",
    examples: [
      ["3\n2 8\n1 5 9\n4 5", "1 2 4 5 5 8 9"],
      ["1\n7 8", "7 8"],
    ],
    hidden: [
      "2\n5\n1",
      "3\n-3 -2\n0\n-5 9",
      `1000\n${range(1, 1000)
        .map(() => r.ints(20, -10000, 10000).sort(byNumber).join(" "))
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      return reader
        .many(reader.int(), () => reader.ints())
        .flat()
        .sort(byNumber)
        .join(" ");
    },
  },
  {
    title: "Reverse Nodes in K-Group",
    difficulty: "HARD",
    statement:
      "You are given a linked list and a number k. Reverse the first k nodes, then the next k nodes, and so on. If fewer than k nodes are left at the end, they stay as they are. Print the new list.\n\nTry to do it by changing links, with constant extra memory.",
    input: `Line 1: ${LIST}\nLine 2: k.`,
    output: "The new list, values separated by spaces.",
    constraints: "1 <= k <= n <= 5000. 0 <= value <= 1000.",
    examples: [
      ["9 4 7 2 5 8\n3", "7 4 9 8 5 2"],
      ["3 1 8 6 2\n2", "1 3 6 8 2"],
    ],
    hidden: ["1\n1", "1 2 3\n1", "1 2 3 4 5\n3", "1 2\n2", `${r.ints(5000, 0, 1000).join(" ")}\n7`],
    solve: (input) => {
      const reader = new Reader(input);
      const values = reader.words();
      const k = reader.int();
      const out: string[] = [];
      for (let i = 0; i < values.length; i += k) {
        const group = values.slice(i, i + k);
        out.push(...(group.length === k ? group.reverse() : group));
      }
      return out.join(" ");
    },
  },
];
