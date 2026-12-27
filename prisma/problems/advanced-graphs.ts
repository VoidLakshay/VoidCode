import { Reader, random, range, rowsText } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(12);

// Different one-way links with a price, between nodes numbered from `first`.
function pricedLinks(n: number, m: number, first: number, maxPrice: number): string {
  const links = new Map<string, number>();
  while (links.size < m) {
    const a = r.int(first, first + n - 1);
    const b = r.int(first, first + n - 1);
    if (a !== b) links.set(`${a} ${b}`, r.int(1, maxPrice));
  }
  return [...links].map(([link, price]) => `${link} ${price}`).join("\n");
}

const AIRPORTS = ["JFK", ...new Set(range(1, 40).map(() => r.text(3, "ABCDEFGH")))];

export const advancedGraphs: ProblemSeed[] = [
  {
    title: "Network Delay Time",
    difficulty: "MEDIUM",
    statement:
      "A network has n computers, numbered from 1 to n. Signals travel along one-way cables, and every cable takes some time. A signal starts at computer k and is passed on through all cables at once.\n\nPrint the time until every computer has got the signal, or -1 if some computer never gets it.",
    input:
      "Line 1: n, the number of cables m, and k.\nNext m lines: from, to and the time of one cable.",
    output: "One integer.",
    constraints: "1 <= n <= 100. 1 <= m <= 5000. 1 <= time <= 100. No cable appears twice.",
    examples: [
      ["4 4 2\n2 1 3\n2 3 6\n1 3 2\n3 4 1", "6"],
      ["3 2 2\n1 2 1\n2 3 1", "-1"],
    ],
    hidden: [
      "2 1 1\n1 2 7",
      "4 3 3\n3 1 5\n3 4 2\n4 2 6",
      "3 3 1\n1 2 1\n2 3 2\n1 3 4",
      `100 1500 7\n${pricedLinks(100, 1500, 1, 100)}`,
      `100 5000 50\n${pricedLinks(100, 5000, 1, 100)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, m, k] = reader.ints();
      const cables = reader.many(m, () => reader.ints());
      const time = range(0, n).map((node) => (node === k ? 0 : Infinity));
      for (let round = 1; round < n; round++) {
        for (const [from, to, t] of cables) time[to] = Math.min(time[to], time[from] + t);
      }
      const last = Math.max(...time.slice(1));
      return String(last === Infinity ? -1 : last);
    },
  },
  {
    title: "Reconstruct Itinerary",
    difficulty: "HARD",
    statement:
      "You found a pile of flight tickets, all from the same trip. The trip started at the airport JFK, and every ticket was used exactly once. Print the airports in the order they were visited.\n\nIf several trips are possible, print the one that comes first in alphabetical order: compare the first airport that differs.",
    input:
      "Line 1: n, the number of tickets.\nNext n lines: the airports from and to, each with 3 uppercase letters.",
    output: "One line with n + 1 airports, separated by spaces.",
    constraints:
      "1 <= n <= 300. The same ticket can appear more than once. There is always at least one possible trip.",
    examples: [
      ["4\nLIM OSL\nJFK LIM\nOSL JFK\nJFK DEL", "JFK LIM OSL JFK DEL"],
      ["3\nJFK BOM\nCPT JFK\nJFK CPT", "JFK CPT JFK BOM"],
    ],
    hidden: [
      "1\nJFK ABC",
      "5\nJFK ROM\nJFK CAI\nROM CAI\nCAI JFK\nCAI ROM",
      "4\nJFK ANU\nANU JFK\nJFK ANU\nANU ABC",
      (() => {
        // Really travel around, then mix up the tickets.
        const trip = ["JFK"];
        while (trip.length <= 300) {
          const next = AIRPORTS[r.int(0, AIRPORTS.length - 1)];
          if (next !== trip.at(-1)) trip.push(next);
        }
        const tickets = range(0, 299).map((i) => `${trip[i]} ${trip[i + 1]}`);
        return `300\n${r.shuffle(tickets).join("\n")}`;
      })(),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const flights = new Map<string, string[]>();
      for (const [from, to] of reader.many(reader.int(), () => reader.words())) {
        flights.set(from, [...(flights.get(from) ?? []), to].sort());
      }
      const trip: string[] = [];
      const visit = (airport: string) => {
        const next = flights.get(airport) ?? [];
        while (next.length > 0) visit(next.shift()!);
        trip.unshift(airport);
      };
      visit("JFK");
      return trip.join(" ");
    },
  },
  {
    title: "Min Cost to Connect All Points",
    difficulty: "MEDIUM",
    statement:
      "You are given points on a map. Connecting two points costs the difference of their x values plus the difference of their y values. Connect the points so that you can get from every point to every other one, maybe through other points. Print the smallest total cost.",
    input: "Line 1: n, the number of points.\nNext n lines: x and y of one point.",
    output: "One integer.",
    constraints: "1 <= n <= 500. -10^6 <= x, y <= 10^6. All points are different.",
    examples: [
      ["4\n1 1\n4 1\n4 6\n0 3", "11"],
      ["2\n0 0\n3 -4", "7"],
    ],
    hidden: [
      "1\n5 5",
      "5\n1 0\n3 5\n8 2\n-4 6\n2 2",
      "3\n6 9\n-3 4\n-1 -2",
      `500\n${rowsText(range(1, 500).map((i) => [i * 3, r.int(-1000000, 1000000)]))}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const points = reader.many(reader.int(), () => reader.ints());
      const cost = points.map((_, i) => (i === 0 ? 0 : Infinity));
      const left = new Set(points.keys());
      let total = 0;
      while (left.size > 0) {
        const nearest = [...left].reduce((a, b) => (cost[b] < cost[a] ? b : a));
        left.delete(nearest);
        total += cost[nearest];
        const [x, y] = points[nearest];
        for (const i of left) {
          cost[i] = Math.min(cost[i], Math.abs(points[i][0] - x) + Math.abs(points[i][1] - y));
        }
      }
      return String(total);
    },
  },
  {
    title: "Swim in Rising Water",
    difficulty: "HARD",
    statement:
      "You are given a square grid with the height of every cell. It rains, and at time t the water is t high everywhere. You can swim from a cell to a neighbour (up, down, left or right) when both cells are at most t high. Swimming takes no time.\n\nYou start in the top left corner. Print the earliest time at which you can be in the bottom right corner.",
    input: "Line 1: n, the size of the grid.\nNext n lines: n heights, separated by spaces.",
    output: "One integer.",
    constraints:
      "1 <= n <= 50. The heights are the numbers from 0 to n * n - 1, each exactly once.",
    examples: [
      ["2\n1 3\n0 2", "2"],
      ["3\n2 7 8\n0 5 6\n1 3 4", "4"],
    ],
    hidden: [
      "1\n0",
      "2\n3 0\n2 1",
      "4\n6 0 14 9\n3 12 1 15\n8 5 13 2\n10 11 4 7",
      (() => {
        const heights = r.shuffle(range(0, 2499));
        return `50\n${rowsText(range(0, 49).map((i) => heights.slice(i * 50, i * 50 + 50)))}`;
      })(),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const n = reader.int();
      const height = reader.many(n, () => reader.ints()).flat();
      const canArrive = (time: number) => {
        if (height[0] > time) return false;
        const seen = new Set([0]);
        for (const cell of seen) {
          const row = Math.floor(cell / n);
          const col = cell % n;
          if (row > 0 && height[cell - n] <= time) seen.add(cell - n);
          if (row < n - 1 && height[cell + n] <= time) seen.add(cell + n);
          if (col > 0 && height[cell - 1] <= time) seen.add(cell - 1);
          if (col < n - 1 && height[cell + 1] <= time) seen.add(cell + 1);
        }
        return seen.has(n * n - 1);
      };
      let low = 0;
      let high = n * n - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (canArrive(middle)) high = middle;
        else low = middle + 1;
      }
      return String(low);
    },
  },
  {
    title: "Alien Dictionary",
    difficulty: "HARD",
    statement:
      "An alien language uses our letters, but in another alphabetical order that you do not know. You are given words that are sorted by the alien order. As with us, a word that is the beginning of a longer word comes before it.\n\nPrint all letters that appear in the words, in an order that fits. If several orders fit, print the one that comes first in our own alphabet: at every step, take the smallest letter that is allowed.",
    input: "Line 1: n, the number of words.\nNext n lines: one word each.",
    output: "One line with the letters, without spaces. Print invalid if no order fits.",
    constraints: "1 <= n <= 200. 1 <= length of a word <= 50. Lowercase English letters only.",
    examples: [
      ["3\nbd\nbca\nac", "badc"],
      ["2\nz\no", "zo"],
    ],
    hidden: [
      "1\ncab",
      "4\nkm\nkp\nmt\npk",
      "3\nz\nx\nz",
      "2\nabc\nab",
      "2\nab\nabc",
      (() => {
        const order = r.shuffle([..."abcdefghijklmnopqrstuvwxyz"]);
        const rank = (word: string) => [...word].map((c) => order.indexOf(c));
        const words = range(1, 200).map(() => r.text(r.int(1, 5), order.join("")));
        words.sort((a, b) => {
          const [x, y] = [rank(a), rank(b)];
          const at = x.findIndex((v, i) => v !== y[i]);
          return at === -1 ? x.length - y.length : x[at] - (y[at] ?? -1);
        });
        return `200\n${words.join("\n")}`;
      })(),
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const words = reader.many(reader.int(), () => reader.line());
      // before.get("b") holds the letters that must come before b.
      const before = new Map([...words.join("")].map((c) => [c, new Set<string>()]));
      for (let i = 1; i < words.length; i++) {
        const [a, b] = [words[i - 1], words[i]];
        const at = [...a].findIndex((c, j) => c !== b[j]);
        if (at === -1) continue;
        if (at >= b.length) return "invalid"; // b is only the beginning of a
        before.get(b[at])!.add(a[at]);
      }
      let result = "";
      while (before.size > 0) {
        const next = [...before.keys()]
          .sort()
          .find((c) => [...before.get(c)!].every((other) => !before.has(other)));
        if (!next) return "invalid";
        before.delete(next);
        result += next;
      }
      return result;
    },
  },
  {
    title: "Cheapest Flights Within K Stops",
    difficulty: "MEDIUM",
    statement:
      "There are n cities, numbered from 0 to n - 1, and one-way flights with a price. You want to fly from one city to another with at most k stops in between (so with at most k + 1 flights).\n\nPrint the lowest total price, or -1 if there is no such trip.",
    input:
      "Line 1: n and the number of flights m.\nLine 2: the start city, the target city and k.\nNext m lines: from, to and the price of one flight.",
    output: "One integer.",
    constraints:
      "2 <= n <= 100. 1 <= m <= 2000. 0 <= k < n. 1 <= price <= 10000. No flight appears twice. The start and the target are different.",
    examples: [
      ["4 5\n0 3 1\n0 1 50\n1 2 40\n2 3 30\n0 2 120\n1 3 200", "150"],
      ["3 2\n0 2 0\n0 1 70\n1 2 60", "-1"],
    ],
    hidden: [
      "3 3\n0 2 1\n0 1 80\n1 2 90\n0 2 300",
      "3 3\n0 2 0\n0 1 80\n1 2 90\n0 2 300",
      "2 1\n1 0 1\n0 1 5",
      `100 1000\n3 77 4\n${pricedLinks(100, 1000, 0, 10000)}`,
      `100 2000\n0 99 99\n${pricedLinks(100, 2000, 0, 10000)}`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const [n, m] = reader.ints();
      const [start, target, k] = reader.ints();
      const flights = reader.many(m, () => reader.ints());
      let price = range(0, n - 1).map((city) => (city === start ? 0 : Infinity));
      for (let flight = 0; flight <= k; flight++) {
        const next = [...price];
        for (const [from, to, p] of flights) next[to] = Math.min(next[to], price[from] + p);
        price = next;
      }
      return String(price[target] === Infinity ? -1 : price[target]);
    },
  },
];
