# 16.2 Dedupe against history · Bere (becket-reviewer)

| | |
|---|---|
| Step | 16.2 of the review pipeline, in pass 16: filter |
| Runs as | A script. No model tokens. |
| Stage | learn |
| Reads | `findings.json`, `context/threads.json` (Bere's and CodeRabbit's comments), the fingerprints in the stored state |
| Writes | `findings.json` (duplicates marked) |

## 1. Mission

Never repeat a comment the author has already seen. Repeats are listed, not reposted.

## 2. What the script does

1. Recognise this reviewer's own threads by the hidden fingerprint marker in each comment body.
2. Mark a finding as a duplicate when its fingerprint matches a thread, or matches the fingerprints stored in the state block of the walkthrough comment.
3. Also mark it when a thread sits within three lines of it on the same file and the titles share most of their words. CodeRabbit's top-level comments (`coderabbitai[bot]` or `coderabbitai`, matched exactly) count here too: when Bere asked it for a second opinion, the author has already seen the point.
4. Duplicates go to the `Duplicate comments` list of the review body.

## 3. How to run it

```bash
python3 -I scripts/bere.py run --ws <workspace> 16.2
```

## 4. Done when

- [ ] Every finding that matches an existing thread is marked as a duplicate.

## 5. Never

- Treat another reviewer's comment as a duplicate of ours, apart from CodeRabbit's top-level comments.

## 6. Model and effort

| Task | Model | Effort | Raise when |
|---|---|---|---|
| Run the script and report the line it prints | none (script) | — | — |
| Run it on its own, as a task | `haiku` | `minimal` | — |

## 7. References

- The full description of this step and where it comes from: `becket-reviewer/references/pipeline-reference.md`, section 16.2.
