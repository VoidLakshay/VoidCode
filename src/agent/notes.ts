// Private notes for the mentor, keyed by problem slug.
// They are added to the mentor's system prompt and never shown to the student.
export const MENTOR_NOTES: Record<string, string> = {
  "two-sum":
    "Optimal: one pass with a hash map from value to index, checking target - current before inserting. Brute force is O(n^2); with n up to 2000 it still passes, so do not call it wrong, but mention the map. Common bug: using the same element twice, or printing the larger index first.",
  "valid-parentheses":
    "Optimal: a stack. Push openers, on a closer pop and compare. Common bugs: forgetting to check the stack is empty at the end, popping from an empty stack, and not handling a closer that arrives first.",
  "best-time-to-buy-and-sell-stock":
    "Optimal: one pass tracking the minimum price so far and the best profit. Common bugs: selling before buying (two nested loops with the wrong order), returning a negative number instead of 0, O(n^2) timing out on 100000 days.",
  "climbing-stairs":
    "This is the Fibonacci sequence: ways(n) = ways(n-1) + ways(n-2). Plain recursion is exponential and times out for n near 45; use a loop or memoization. Watch the base cases for n = 1 and 2.",
  "longest-substring-without-repeating-characters":
    "Optimal: sliding window with a map from character to last seen index; move the left edge to max(left, last+1). Common bugs: moving the left edge backwards, rebuilding a set for every start (O(n^2)), and off-by-one in the length.",
  "merge-intervals":
    "Sort by start, then sweep: if the next start <= current end, extend the end with max, else push a new interval. Common bugs: not sorting, using < instead of <= (touching intervals must merge), forgetting max when one interval is inside another.",
};
