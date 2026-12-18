# Writing Rules

- One file for each area. A rule lives in one file only, and other files point to it.
- Write a rule when a reviewer would reject the code without it. Do not repeat the framework docs or what the compiler, Clippy or `vp check` already reports.
- State the rule first, then the reason when it is not obvious. Show `Avoid` and `Good` code when words are not enough.
- Compile an example before you add it. Never port an API from Laravel PHP from memory: check the docs of the installed `laravel-rust` version.
- When you add, rename or remove a rule file, change its row in `.ai/rules/index.md` in the same commit.
- Mark a decision that nobody has confirmed as **Proposed**. Remove the mark when the owner confirms it.
- Use short sentences in simple technical English.
