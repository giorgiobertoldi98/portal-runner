---
name: my-game-testing
description: How to check changes to a browser game (or a similar interactive app) while developing it. The session writes quick checks for the change at hand and then throws them away; the human's playtest is the final judge. Use it whenever you are about to verify a change, run or screenshot the game, reproduce a bug, check behaviour that needs time to pass or a particular situation, or decide what to check yourself and what to leave to the player, even if nobody mentions testing.
---

# Testing as we build

Checks are there to catch what is broken before the human plays. They don't prove the game is good: the human playing decides how it feels. Your job is to make sure what they play works, and to tell them what you couldn't check.

These are guidelines, not rules: when a situation needs something else, do what it needs and say why.

## Principles
- **Check this change, now.** Write the checks the current change needs and drop them when it's done. Don't build a test suite: the game changes too fast for one to stay true.
- **Get to the moment fast.** Spend the time on the situation you're checking, not on reaching it: move time forward on command instead of waiting, go straight to the situation, try many setups at once without drawing them. Shortcuts that force the game into a situation (moving the player, handing over items, starting events) are only for the check: remove them before committing.
- **Keep the game easy to test.** A few small debug hooks are worth keeping when they make every later check faster or repeatable: stepping time on command, a fixed random seed, a signal that the game is ready, a cheaper way to draw, a way for the human to send you the exact situation they saw. Keep them behind a debug switch that players never see, and keep them small.
- **Wait for signals, not delays.** Fixed waits are slow, and they fail when the game is slower than expected.
- **Measure before speeding up.** When checks feel slow, time where the time actually goes before changing anything.
- **Know what you can't see.** A browser with no screen can't judge feel, sound, real touch input, real performance or device hardware. When you hand over a change, add a short "what to try" list for those things.
- **Report honestly.** Say what ran, what passed, and what couldn't be checked and why.

## About this skill
- **Principles, not technicalities.** It says what good testing aims for, not how to do it. Sessions can test in different ways, and the project's own notes hold the specifics (commands, files, sizes).
- **Built to last.** It should stay true as the project grows and its needs change. A line that would stop being true after the code is reorganised doesn't belong here.
- **Adapted only when it really helps,** and only with the human's approval. Propose a change when a principle has proved wrong or keeps being missed; don't edit it on your own.
- **Simple and short.** It stays about one screen long. Prefer replacing or merging to adding.
