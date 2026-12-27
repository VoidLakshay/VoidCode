import { Reader, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(16);

const INTERVALS =
  "Line 1: n, the number of intervals.\nNext n lines: start and end of one interval.";
const MEETINGS = "Line 1: n, the number of meetings.\nNext n lines: start and end of one meeting.";

const randomIntervals = (count: number, maxStart: number, maxLength: number) =>
  range(1, count).map(() => {
    const start = r.int(0, maxStart);
    return [start, start + r.int(1, maxLength)];
  });

const readIntervals = (reader: Reader) => reader.many(reader.int(), () => reader.ints());

function merge(intervals: number[][]): number[][] {
  const merged: number[][] = [];
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

export const intervals: ProblemSeed[] = [
  {
    title: "Insert Interval",
    difficulty: "MEDIUM",
    statement:
      "You are given intervals that are sorted by their start and do not overlap, and one new interval. Add the new interval, and merge everything that overlaps with it. Intervals that only touch (like 1 3 and 3 5) are merged too. Print the result, sorted by start.",
    input: `${INTERVALS}\nLast line: start and end of the new interval.`,
    output: "One interval per line: start and end.",
    constraints: "1 <= n <= 5000. 0 <= start <= end <= 10^6.",
    examples: [
      ["3\n2 4\n6 9\n12 14\n8 11", "2 4\n6 11\n12 14"],
      ["2\n1 3\n10 12\n5 7", "1 3\n5 7\n10 12"],
    ],
    hidden: [
      "1\n5 7\n1 2",
      "1\n1 5\n2 3",
      "5\n0 1\n4 6\n8 9\n11 15\n20 22\n5 12",
      "2\n1 2\n5 6\n2 5",
      `5000\n${rowsText(range(0, 4999).map((i) => [i * 100, i * 100 + r.int(1, 90)]))}\n123456 345678`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      return rowsText(merge([...readIntervals(reader), reader.ints()]));
    },
  },
  {
    title: "Merge Intervals",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of intervals. Merge all intervals that overlap (touching at an end point counts as overlapping) and print the result sorted by start.",
    input: INTERVALS,
    output: "The merged intervals, one per line: start and end.",
    constraints: "1 <= n <= 5000. 0 <= start <= end <= 10^6. The intervals are not sorted.",
    examples: [
      ["4\n5 9\n1 3\n8 12\n20 25", "1 3\n5 12\n20 25"],
      ["2\n2 6\n6 7", "2 7"],
    ],
    hidden: [
      "2\n1 4\n0 4",
      "2\n1 4\n2 3",
      "4\n3 4\n6 8\n10 11\n2 15",
      "1\n5 5",
      `5000\n${rowsText(randomIntervals(5000, 100000, 50))}`,
    ],
    solve: (input) => rowsText(merge(readIntervals(new Reader(input)))),
  },
  {
    title: "Non-Overlapping Intervals",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of intervals. Print the smallest number of intervals you have to remove so that the rest do not overlap. Intervals that only touch (like 1 2 and 2 3) do not overlap.",
    input: INTERVALS,
    output: "One integer.",
    constraints: "1 <= n <= 5000. -50000 <= start < end <= 50000.",
    examples: [
      ["4\n1 4\n3 6\n5 8\n8 9", "1"],
      ["2\n3 5\n5 9", "0"],
    ],
    hidden: [
      "1\n0 1",
      "3\n1 2\n1 2\n1 2",
      "4\n1 10\n2 3\n4 5\n6 7",
      "3\n-5 0\n-1 1\n0 2",
      `5000\n${rowsText(randomIntervals(5000, 40000, 300))}`,
    ],
    solve: (input) => {
      const all = readIntervals(new Reader(input)).sort((a, b) => a[1] - b[1]);
      let kept = 0;
      let end = -Infinity;
      for (const interval of all) {
        if (interval[0] < end) continue;
        kept++;
        end = interval[1];
      }
      return String(all.length - kept);
    },
  },
  {
    title: "Meeting Rooms",
    difficulty: "EASY",
    statement:
      "You are given the start and end times of your meetings. Print true if you can go to all of them, and false if two of them overlap. A meeting can start at the moment another one ends.",
    input: MEETINGS,
    output: "true or false",
    constraints: "1 <= n <= 5000. 0 <= start < end <= 10^6.",
    examples: [
      ["3\n9 12\n2 5\n4 7", "false"],
      ["2\n10 11\n3 6", "true"],
    ],
    hidden: [
      "1\n1 2",
      "2\n8 10\n5 8",
      "2\n1 5\n1 5",
      `5000\n${rowsText(r.shuffle(range(0, 4999).map((i) => [i * 10, i * 10 + 10])))}`,
      `5000\n${rowsText(r.shuffle(range(0, 4999).map((i) => [i * 10, i * 10 + (i === 2500 ? 11 : 10)])))}`,
    ],
    solve: (input) => {
      const all = readIntervals(new Reader(input)).sort((a, b) => a[0] - b[0]);
      return String(all.every((meeting, i) => i === 0 || all[i - 1][1] <= meeting[0]));
    },
  },
  {
    title: "Meeting Rooms II",
    difficulty: "MEDIUM",
    statement:
      "You are given the start and end times of meetings. Two meetings that overlap need different rooms. A room is free again at the moment its meeting ends. Print the smallest number of rooms that is enough for all meetings.",
    input: MEETINGS,
    output: "One integer.",
    constraints: "1 <= n <= 5000. 0 <= start < end <= 10^6.",
    examples: [
      ["4\n1 6\n2 4\n5 9\n3 8", "3"],
      ["1\n4 9", "1"],
    ],
    hidden: [
      "2\n1 5\n5 9",
      "3\n1 9\n2 9\n3 9",
      "4\n1 3\n2 4\n3 5\n4 6",
      `5000\n${rowsText(randomIntervals(5000, 100000, 2000))}`,
    ],
    solve: (input) => {
      const all = readIntervals(new Reader(input));
      // At the same time, the meeting that ends (-1) comes before the one that starts (+1).
      const events = all.flatMap(([start, end]) => [
        [start, 1],
        [end, -1],
      ]);
      events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      let [rooms, most] = [0, 0];
      for (const [, change] of events) most = Math.max(most, (rooms += change));
      return String(most);
    },
  },
  {
    title: "Minimum Interval to Include Each Query",
    difficulty: "HARD",
    statement:
      "You are given intervals and some numbers. The size of an interval is end - start + 1. For every number, print the size of the smallest interval that contains it (the end points belong to the interval), or -1 if no interval does.",
    input: `${INTERVALS}\nLast line: the numbers, separated by spaces.`,
    output: "One line with the answers in the order of the numbers, separated by spaces.",
    constraints:
      "1 <= n <= 3000. At most 3000 numbers. 1 <= start <= end <= 10^7. 1 <= number <= 10^7.",
    examples: [
      ["3\n2 9\n4 6\n8 15\n5 8 3 20", "3 8 8 -1"],
      ["1\n4 4\n4 5", "1 -1"],
    ],
    hidden: [
      "4\n5 9\n7 8\n1 7\n8 8\n6 7 8 9",
      "4\n10 14\n12 13\n3 30\n40 41\n13 35 4 41",
      `3000\n${rowsText(randomIntervals(3000, 90000, 500).map(([a, b]) => [a + 1, b + 1]))}\n${r.ints(3000, 1, 95000).join(" ")}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const all = readIntervals(reader)
        .map(([start, end]) => ({ start, end, size: end - start + 1 }))
        .sort((a, b) => a.size - b.size);
      return reader
        .ints()
        .map((n) => all.find(({ start, end }) => start <= n && n <= end)?.size ?? -1)
        .join(" ");
    },
  },
];
