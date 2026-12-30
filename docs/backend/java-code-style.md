# Java style

For the backend. Which package may use which, and the rules of the code, are in [architecture.md](architecture.md). No tool enforces this page.

- **Say it plainly.** Plain Java before a framework's magic: no MapStruct, no JPA. Of Lombok only `@Builder` and `@With`,
  on records, and `@NonNull` on what a builder must not forget.
- **Data is a record**, and it does not change. A record that is made from another one has a static `of(...)`.
- **A class is visible only where it is needed.** In `gamefile` only `GameFile` is public.
- **Names say what a thing is in the game:** `Technology`, `Treaty`, `EffectLine`. No one-letter names, in a lambda neither.
- **A comment says why**, or what a reader cannot see: a rule of the game, a trap of the export. It does not repeat the name.
- **`@Nullable`** (jspecify) means "the game file does not say", `Optional` means "there may be none". A list is never null.
  In the record of a row `@Nullable` also means "it must be there, but without it the whole record is left out and not only the row".
  A method takes an `Optional` only to pass on a part that a record already has, never as an argument that one may leave out: then there
  are two methods.
- **Do not trust the export.** What is missing or has another form is left out, counted and logged, never guessed.
- **No list of what the game has.** Which factions, units or quests exist comes from the file, so a new one needs no new code.
- **SQL is a text block** with named columns, beside the code that reads its rows.
- **A test is named with a sentence:** `aPriceThatGrowsKeepsItsRule`. It uses real objects and AssertJ, and shows the values that matter.
- **Split a class when it has two reasons to change**, not because it is long. Do not make an abstraction for two methods that look alike.
- **Give an answer only the fields that a page shows.** That the export has a field is no reason.
