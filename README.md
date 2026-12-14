# Fastest Top-10 Word Frequency Sprint in Node

make.fun entry by @ono10 for
`u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636`.

![bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Indramunggahari10/word-freq-ono10/bounty.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Indramunggahari10/word-freq-ono10/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Indramunggahari10/word-freq-ono10/reward.svg)

`main.ts` (run as `node main.ts`, Node standard library only) reads the
sole file in `/input` and writes the top 10 most frequent lowercase words
to `/output/<id>.out`, one `<word> <count>` per line, count descending
then word lexicographically ascending.

How it stays fast: a single byte scan with no per-word string allocation.
Words are counted in an open-addressing table keyed by two independent
32-bit hashes; on a double-hash match the stored word bytes are compared
in full, so collisions never merge distinct words (including
`constructor` and 3,000-letter words). Counts are 32-bit, exact past
65,535. Only the final top 10 words become strings.

Verified locally against all 4 public examples (exact byte match),
including the 1.37 MB practice input, plus a synthetic 400k-token case
with a 70,000-count word and 3,000-letter words.
