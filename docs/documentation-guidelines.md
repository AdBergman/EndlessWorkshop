# Documentation guidelines

- **Few documents, each with one job.** The table in the [README](../README.md#where-the-documents-are) has all of them. A new one gets a line there.
- **A document says what is true today.** How it came to be is in Git. Change the document in the commit that makes it untrue.
- **Check a sentence against the code before you write it.** What a name, a type or a test says already needs no document.
- **Plain English, short sentences**, for a reader who does not know the history.
- **What is no longer true is deleted.** There is no archive folder. The documents of the site before the rebuild are under the tag `old-world`:
  `git ls-tree -r --name-only old-world docs` lists them, and `git show old-world:docs/<file>` shows one. Any other deleted file is found with
  `git log --diff-filter=D --name-only -- '*.md'`.
- **This repository is public.** No game data, server details or secrets, and nothing copied from a private repository.
- Plans, reviews and reports of single tasks do not belong here.
