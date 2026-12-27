import { Reader, random, range } from "./helpers";
import type { ProblemSeed } from "./types";

const r = random(13);

const HOUSES =
  "Two neighbour houses cannot both be robbed, because then the alarm goes off. Print the largest amount of money you can get.";

const robRow = (houses: number[]) => {
  let withoutLast = 0;
  let best = 0;
  for (const money of houses) [withoutLast, best] = [best, Math.max(best, withoutLast + money)];
  return best;
};

/** Start and end (included) of every substring that is a palindrome. */
function palindromes(text: string): [number, number][] {
  const found: [number, number][] = [];
  for (let center = 0; center < text.length * 2 - 1; center++) {
    let left = Math.floor(center / 2);
    let right = Math.ceil(center / 2);
    while (left >= 0 && right < text.length && text[left] === text[right]) {
      found.push([left--, right++]);
    }
  }
  return found;
}

export const dp1d: ProblemSeed[] = [
  {
    title: "Climbing Stairs",
    difficulty: "EASY",
    statement:
      "You are climbing a staircase with n steps. Each time you can climb 1 or 2 steps.\n\nPrint the number of distinct ways to reach the top.",
    input: "One integer n.",
    output: "One integer.",
    constraints: "1 <= n <= 45.",
    examples: [
      ["4", "5"],
      ["2", "2"],
    ],
    hidden: ["1", "6", "10", "30", "45"],
    solve: (input) => {
      let [a, b] = [1, 1];
      for (let i = 1; i < new Reader(input).int(); i++) [a, b] = [b, a + b];
      return String(b);
    },
  },
  {
    title: "Min Cost Climbing Stairs",
    difficulty: "EASY",
    statement:
      "Every step of a staircase has a price. When you pay the price of a step, you can go up 1 or 2 steps from there. You can start on the first or on the second step for free. The top is right after the last step.\n\nPrint the smallest total price to reach the top.",
    input: "One line with the prices, separated by spaces.",
    output: "One integer.",
    constraints: "2 <= n <= 1000. 0 <= price <= 1000.",
    examples: [
      ["4 1 3 6", "4"],
      ["2 5 1 7 3", "6"],
    ],
    hidden: ["0 0", "30 12", "3 50 2 2 60 4 1 70 5", r.ints(1000, 0, 1000).join(" ")],
    solve: (input) => {
      let [a, b] = [0, 0];
      for (const price of new Reader(input).ints()) [a, b] = [b, Math.min(a, b) + price];
      return String(Math.min(a, b));
    },
  },
  {
    title: "House Robber",
    difficulty: "MEDIUM",
    statement: `Houses stand in a row, and you know how much money is in each one. ${HOUSES}`,
    input: "One line with the amounts, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 1000. 0 <= amount <= 1000.",
    examples: [
      ["4 1 2 7", "11"],
      ["3 8 5 1 9", "17"],
    ],
    hidden: ["5", "6 2 3 9", "0 0 0", "10 1 1 10 1", r.ints(1000, 0, 1000).join(" ")],
    solve: (input) => String(robRow(new Reader(input).ints())),
  },
  {
    title: "House Robber II",
    difficulty: "MEDIUM",
    statement: `Houses stand in a circle, so the first and the last house are neighbours too. You know how much money is in each one. ${HOUSES}`,
    input: "One line with the amounts, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 1000. 0 <= amount <= 1000.",
    examples: [
      ["5 6 4", "6"],
      ["7 2 3 9 1", "16"],
    ],
    hidden: ["7", "1 2", "4 1 2 6", "90 5 60 30 8", r.ints(1000, 0, 1000).join(" ")],
    solve: (input) => {
      const houses = new Reader(input).ints();
      if (houses.length === 1) return String(houses[0]);
      return String(Math.max(robRow(houses.slice(1)), robRow(houses.slice(0, -1))));
    },
  },
  {
    title: "Longest Palindromic Substring",
    difficulty: "MEDIUM",
    statement:
      "You are given a string. Print its longest substring that is a palindrome (it reads the same forwards and backwards). If several are equally long, print the leftmost one.",
    input: "One line with the string.",
    output: "The substring.",
    constraints:
      "1 <= length <= 1000. Letters and digits only. Uppercase and lowercase are different.",
    examples: [
      ["xlevelz", "level"],
      ["kooky", "kook"],
    ],
    hidden: ["x", "abc", "weracecarnoon", "xxyxzqwxyxx", "a".repeat(1000), r.text(1000, "ab")],
    solve: (input) => {
      const text = new Reader(input).line();
      const [start, end] = palindromes(text).reduce((a, b) => {
        const longer = b[1] - b[0] - (a[1] - a[0]);
        return longer > 0 || (longer === 0 && b[0] < a[0]) ? b : a;
      });
      return text.slice(start, end + 1);
    },
  },
  {
    title: "Palindromic Substrings",
    difficulty: "MEDIUM",
    statement:
      "You are given a string. Print how many of its substrings are palindromes (they read the same forwards and backwards). Substrings at different places count separately, even if they look the same. A single letter is a palindrome.",
    input: "One line with the string.",
    output: "One integer.",
    constraints: "1 <= length <= 1000. Lowercase English letters only.",
    examples: [
      ["xyx", "4"],
      ["mmmm", "10"],
    ],
    hidden: ["z", "abba", "racecar", "a".repeat(1000), r.text(1000, "ab")],
    solve: (input) => String(palindromes(new Reader(input).line()).length),
  },
  {
    title: "Decode Ways",
    difficulty: "MEDIUM",
    statement:
      "A message of letters was turned into digits: A became 1, B became 2, and so on up to Z, which became 26. Then all digits were written without spaces. So 12 can mean AB (1 2) or L (12). A code never starts with 0, so 06 is not a letter.\n\nPrint how many different messages the digits can stand for.",
    input: "One line with the digits.",
    output: "One integer. It can be 0.",
    constraints: "1 <= number of digits <= 80. The answer fits in a 32-bit integer.",
    examples: [
      ["115", "3"],
      ["30", "0"],
    ],
    hidden: ["0", "10", "1224", "1103", "100", "27", "1".repeat(40), "123456789".repeat(8)],
    solve: (input) => {
      const digits = new Reader(input).line();
      const ways = [1]; // ways[i]: the first i digits
      for (let i = 1; i <= digits.length; i++) {
        const two = Number(digits.slice(i - 2, i));
        ways[i] =
          (digits[i - 1] !== "0" ? ways[i - 1] : 0) +
          (i > 1 && two >= 10 && two <= 26 ? ways[i - 2] : 0);
      }
      return String(ways[digits.length]);
    },
  },
  {
    title: "Coin Change",
    difficulty: "MEDIUM",
    statement:
      "You are given the values of some coins and an amount. You have as many of each coin as you like. Print the smallest number of coins that adds up to exactly the amount, or -1 if it is not possible.",
    input: "Line 1: the coin values, separated by spaces.\nLine 2: the amount.",
    output: "One integer.",
    constraints: "1 <= number of coins <= 10. 1 <= coin <= 10^6. 0 <= amount <= 5000.",
    examples: [
      ["1 4 6\n8", "2"],
      ["5\n7", "-1"],
    ],
    hidden: [
      "1\n0",
      "1 7 10\n14",
      "2 3 9\n25",
      "173 401 91 356\n4987",
      "7 11\n5000",
      "3 1000000\n9",
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const coins = reader.ints();
      const amount = reader.int();
      const fewest = [0];
      for (let sum = 1; sum <= amount; sum++) {
        fewest[sum] = 1 + Math.min(...coins.map((coin) => fewest[sum - coin] ?? Infinity));
      }
      return String(fewest[amount] === Infinity ? -1 : fewest[amount]);
    },
  },
  {
    title: "Maximum Product Subarray",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers. Choose a part of the list without gaps, with at least one number, so that the product of its numbers is as large as possible. Print that product.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 10000. -10 <= value <= 10. Every product fits in a 32-bit integer.",
    examples: [
      ["3 -1 4 2", "8"],
      ["-3 -4", "12"],
    ],
    hidden: [
      "-5",
      "0 -2 0",
      "-5 2 -3",
      "4 -2 -3 -6 5",
      "-1 -1 -1",
      range(1, 1250)
        .map(() =>
          [r.int(-10, 10), r.int(-10, 10), 1, -1, r.int(-10, 10), r.int(-9, 9), 1, 0].join(" "),
        )
        .join(" "),
    ],
    solve: (input) => {
      let [best, high, low] = [-Infinity, 1, 1];
      for (const n of new Reader(input).ints()) {
        [high, low] = [Math.max(n, high * n, low * n), Math.min(n, high * n, low * n)];
        best = Math.max(best, high);
      }
      return String(best + 0); // + 0 turns -0 into 0
    },
  },
  {
    title: "Word Break",
    difficulty: "MEDIUM",
    statement:
      "You are given a text without spaces and a list of words. Print true if the text can be cut into pieces so that every piece is a word of the list. Words can be used more than once. Otherwise print false.",
    input: "Line 1: the text.\nLine 2: the words, separated by spaces.",
    output: "true or false",
    constraints:
      "1 <= length of the text <= 300. 1 <= number of words <= 100. 1 <= length of a word <= 20. Lowercase English letters only.",
    examples: [
      ["sunflower\nsun flower", "true"],
      ["blackbirds\nblack bird lack birdie", "false"],
    ],
    hidden: [
      "a\nb",
      "teacupteabag\ntea cup bag",
      "seasidehop\nsea seas side ideho shop",
      "nnnnnnnn\nnnn nnnnn",
      `${"a".repeat(299)}b\na aa aaa aaaa aaaaa`,
      `${"ab".repeat(150)}\naba bab ab`,
    ],
    solve: (input) => {
      const reader = new Reader(input);
      const text = reader.line();
      const words = reader.words();
      const possible = [true]; // possible[i]: the first i letters can be cut
      for (let i = 1; i <= text.length; i++) {
        possible[i] = words.some(
          (word) => possible[i - word.length] && text.slice(i - word.length, i) === word,
        );
      }
      return String(possible[text.length]);
    },
  },
  {
    title: "Longest Increasing Subsequence",
    difficulty: "MEDIUM",
    statement:
      "You are given a list of integers. Remove any numbers you like (or none), without changing the order of the rest, so that every remaining number is larger than the one before it. Print the largest count of numbers that can remain.",
    input: "One line with the integers, separated by spaces.",
    output: "One integer.",
    constraints: "1 <= n <= 1000. -10^4 <= value <= 10^4.",
    examples: [
      ["6 2 5 3 9 4", "3"],
      ["4 8 4 9", "3"],
    ],
    hidden: [
      "5",
      "7 7 7",
      "14 3 8 6 20 7 11 90",
      "5 4 3 2 1",
      r.ints(1000, -10000, 10000).join(" "),
    ],
    solve: (input) => {
      const nums = new Reader(input).ints();
      const longest: number[] = []; // longest[i]: the best list that ends with nums[i]
      nums.forEach((n, i) => {
        longest[i] = 1;
        for (let j = 0; j < i; j++)
          if (nums[j] < n) longest[i] = Math.max(longest[i], longest[j] + 1);
      });
      return String(Math.max(...longest));
    },
  },
  {
    title: "Partition Equal Subset Sum",
    difficulty: "MEDIUM",
    statement:
      "You are given positive integers. Print true if you can split them into two groups with the same sum, using every number exactly once. Otherwise print false.",
    input: "One line with the integers, separated by spaces.",
    output: "true or false",
    constraints: "1 <= n <= 100. 1 <= value <= 100.",
    examples: [
      ["6 2 3 5", "true"],
      ["4 1 2", "false"],
    ],
    hidden: [
      "2",
      "2 2",
      "3 9 4 2",
      "1 3 8",
      "100 1 1",
      [...r.ints(99, 1, 100), 100].join(" "),
      "3 3 3 4 5",
    ],
    solve: (input) => {
      const nums = new Reader(input).ints();
      const half = nums.reduce((a, b) => a + b) / 2;
      let sums = new Set([0]);
      for (const n of nums) sums = new Set([...sums, ...[...sums].map((sum) => sum + n)]);
      return String(sums.has(half));
    },
  },
];
