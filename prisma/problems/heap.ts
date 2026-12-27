import { Reader, byNumber, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(8);

export const heap: ProblemSeed[] = [
  {
    title: "Kth Largest Element in a Stream",
    difficulty: "EASY",
    statement:
      "You start with a list of numbers. Then more numbers arrive, one after the other. After every new number, print the k-th largest of all numbers so far (k = 1 is the largest). Equal numbers count separately.",
    input: "Line 1: k.\nLine 2: the first numbers.\nLine 3: the numbers that arrive, in order.",
    output: "One line for every number that arrives.",
    constraints:
      "1 <= k <= length of the first list. At most 5000 numbers in each list. -10^4 <= value <= 10^4.",
    examples: [
      ["2\n6 1 4\n5 9 2", "5\n6\n6"],
      ["1\n4\n3 9", "4\n9"],
    ],
    hidden: [
      "3\n7 7 1 6\n2 8 12 7",
      "2\n0 0\n-1 1 2",
      `100\n${r.ints(5000, -10000, 10000).join(" ")}\n${r.ints(5000, -10000, 10000).join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const k = reader.int();
      let top = reader
        .ints()
        .sort((a, b) => b - a)
        .slice(0, k);
      return reader
        .ints()
        .map((n) => {
          top = [...top, n].sort((a, b) => b - a).slice(0, k);
          return top[k - 1];
        })
        .join("\n");
    },
  },
  {
    title: "Last Stone Weight",
    difficulty: "EASY",
    statement:
      "You have a bag of stones. Again and again, take the two heaviest stones and smash them together. If they weigh the same, both are gone. If not, the lighter one is gone and the heavier one loses the weight of the lighter one, and goes back into the bag.\n\nPrint the weight of the last stone, or 0 if none is left.",
    input: "One line with the weights, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 1000. 1 <= weight <= 10000.",
    examples: [
      ["5 9 3 4", "3"],
      ["3 8", "5"],
    ],
    hidden: ["5", "4 4", "6 11 2 9 5 5", "12 4 7 7 1", r.ints(1000, 1, 10000).join(" ")],
    solve: (input) => {
      const stones = new Reader(input).ints();
      while (stones.length > 1) {
        stones.sort(byNumber);
        stones.push(stones.pop()! - stones.pop()!);
      }
      return String(stones[0]);
    },
  },
  {
    title: "K Closest Points to Origin",
    difficulty: "MEDIUM",
    statement:
      "You are given points on a map. Print the k points that are closest to (0, 0), the closest first. If two points are equally far away, the one with the smaller x comes first, then the one with the smaller y.",
    input: "Line 1: n, the number of points, and k.\nNext n lines: x and y of one point.",
    output: "k lines: x and y of one point.",
    constraints: "1 <= k <= n <= 5000. -10^4 <= x, y <= 10^4.",
    examples: [
      ["2 1\n4 1\n1 3", "1 3"],
      ["3 2\n5 5\n0 3\n3 0", "0 3\n3 0"],
    ],
    hidden: [
      "1 1\n5 5",
      "3 2\n6 2\n-1 4\n4 -3",
      "4 4\n1 0\n0 1\n-1 0\n0 -1",
      `5000 300\n${rowsText(range(1, 5000).map(() => r.ints(2, -10000, 10000)))}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, k] = reader.ints();
      const points = reader.many(n, () => reader.ints());
      points.sort(
        ([ax, ay], [bx, by]) => ax * ax + ay * ay - bx * bx - by * by || ax - bx || ay - by,
      );
      return rowsText(points.slice(0, k));
    },
  },
  {
    title: "Kth Largest Element in an Array",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers and a number k. Print the k-th largest number (k = 1 is the largest). Equal numbers count separately.\n\nTry to do it without sorting the whole list.",
    input: "Line 1: the integers, separated by spaces.\nLine 2: k.",
    output: "One integer.",
    constraints: "1 <= k <= n <= 20000. -10^4 <= value <= 10^4.",
    examples: [
      ["6 1 9 4\n2", "6"],
      ["8 3 8 5 1\n3", "5"],
    ],
    hidden: ["1\n1", "7 7 7\n3", "-1 -2 -3\n1", `${r.ints(20000, -10000, 10000).join(" ")}\n7000`],
    solve: (input) => {
      const reader = new Reader(input);
      const sorted = reader.ints().sort((a, b) => b - a);
      return String(sorted[reader.int() - 1]);
    },
  },
  {
    title: "Task Scheduler",
    difficulty: "MEDIUM",
    statement:
      "A computer has to run tasks. Every task has a kind, written as a letter, and takes 1 unit of time. Between two tasks of the same kind there must be at least n units of time, in which other tasks can run or the computer waits. You choose the order.\n\nPrint the smallest total time to finish all tasks, waiting included.",
    input: "Line 1: the tasks as one word of uppercase letters.\nLine 2: n.",
    output: "One integer.",
    constraints: "1 <= number of tasks <= 10000. 0 <= n <= 100.",
    examples: [
      ["PPQ\n2", "4"],
      ["KKKLM\n2", "7"],
    ],
    hidden: [
      "A\n5",
      "CCCDDDD\n2",
      "CCCDDDD\n0",
      "AAABBBCCD\n2",
      `${r.text(10000, "ABCDEFGHIJ")}\n12`,
      `${"A".repeat(500)}${r.text(3000, "BCDEFG")}\n4`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const left = new Map<string, number>();
      for (const c of reader.line()) left.set(c, (left.get(c) ?? 0) + 1);
      const pause = reader.int();
      const readyAt = new Map<string, number>();
      let time = 0;
      // Play it through: always run the ready kind with the most tasks left.
      while (left.size > 0) {
        time++;
        const ready = [...left].filter(([kind]) => (readyAt.get(kind) ?? 0) <= time);
        if (ready.length === 0) continue;
        const [kind, count] = ready.reduce((a, b) => (b[1] > a[1] ? b : a));
        if (count === 1) left.delete(kind);
        else left.set(kind, count - 1);
        readyAt.set(kind, time + pause + 1);
      }
      return String(time);
    },
  },
  {
    title: "Design Twitter",
    difficulty: "MEDIUM",
    statement:
      "Build a small version of Twitter. It gets these commands:\n\npost user tweet: the user writes a tweet with this number\nfollow a b: user a follows user b\nunfollow a b: user a stops following user b\nfeed user: print the numbers of the 10 newest tweets written by the user or by people the user follows, the newest first. Print empty if there are none.\n\nFollowing someone twice, or unfollowing someone you do not follow, changes nothing.",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output: "One line for every feed command, tweets separated by spaces.",
    constraints:
      "1 <= n <= 10000. 1 <= user <= 500. All tweet numbers are different. Nobody follows themselves. There is at least one feed.",
    examples: [
      [
        "7\npost 3 31\npost 4 41\nfeed 3\nfollow 3 4\nfeed 3\nunfollow 3 4\nfeed 3",
        "31\n41 31\n31",
      ],
      ["1\nfeed 5", "empty"],
    ],
    hidden: [
      `13\n${range(1, 12)
        .map((i) => `post 1 ${i}`)
        .join("\n")}\nfeed 1`,
      "6\nfollow 1 2\nfollow 1 2\nunfollow 1 2\npost 2 9\nfeed 1\nfeed 2",
      `10000\n${range(1, 10000)
        .map((i) => {
          const a = r.int(1, 499);
          const kind = r.int(1, 10);
          if (kind <= 5) return `post ${a} ${i}`;
          if (kind <= 7) return `follow ${a} ${a + 1}`;
          return kind === 8 ? `unfollow ${a} ${a + 1}` : `feed ${a}`;
        })
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const tweets: { user: string; id: string }[] = [];
      const follows = new Set<string>();
      const out: string[] = [];
      for (const [command, a, b] of reader.many(reader.int(), () => reader.words())) {
        if (command === "post") tweets.unshift({ user: a, id: b });
        else if (command === "follow") follows.add(`${a} ${b}`);
        else if (command === "unfollow") follows.delete(`${a} ${b}`);
        else {
          const feed = tweets.filter((t) => t.user === a || follows.has(`${a} ${t.user}`));
          out.push(
            feed
              .slice(0, 10)
              .map((t) => t.id)
              .join(" ") || "empty",
          );
        }
      }
      return out.join("\n");
    },
  },
  {
    title: "Find Median From Data Stream",
    difficulty: "HARD",
    statement:
      "Numbers arrive one after the other, and sometimes you are asked for the median of all numbers so far: the middle number in sorted order, or the average of the two middle numbers when the count is even. The commands are:\n\nadd x: a new number arrives\nmedian: print the median",
    input: "Line 1: n, the number of commands.\nNext n lines: one command each.",
    output:
      "One line for every median command, with exactly one digit after the point, for example 2.0 or 2.5",
    constraints:
      "1 <= n <= 20000. -10^5 <= x <= 10^5. The first command is an add. There is at least one median.",
    examples: [
      ["5\nadd 6\nadd 9\nmedian\nadd 2\nmedian", "7.5\n6.0"],
      ["2\nadd 8\nmedian", "8.0"],
    ],
    hidden: [
      "2\nadd -4\nmedian",
      "6\nadd 5\nadd 5\nmedian\nadd -9\nadd -8\nmedian",
      `20000\n${range(1, 10000)
        .map(() => `add ${r.int(-100000, 100000)}\nmedian`)
        .join("\n")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const sorted: number[] = [];
      const out: string[] = [];
      for (const [command, x] of reader.many(reader.int(), () => reader.words())) {
        if (command === "add") {
          let low = 0;
          let high = sorted.length;
          while (low < high) {
            const middle = (low + high) >> 1;
            if (sorted[middle] < Number(x)) low = middle + 1;
            else high = middle;
          }
          sorted.splice(low, 0, Number(x));
        } else {
          const half = sorted.length >> 1;
          const median = sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
          out.push(median.toFixed(1));
        }
      }
      return out.join("\n");
    },
  },
];
