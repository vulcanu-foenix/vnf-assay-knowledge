# Contributing

## What a pull request may add

- **A language**: one entry in `languages.json`, with an id and extensions no language has yet, a name and a layer (`fe`, `be`, `db`, `ops`, `sec`, `all`, `test`, `legal`). Keep the list sorted by id.
- **A check**: `checks/<id>.toml`, the manifest of a local tool, and its starter config in `presets/<id>/` when it has one. The tool must be open source (its license in `license`), run without a shell, and name only languages of `languages.json` and features of its `features` list. No path of your machine.
- **A data adapter**: `data/adapters/<id>.toml`, one `[adapter]` table with `id`, `language`, `library`, `store`, the `write` and `read` call shapes, and `naming`.

One pull request may carry several of these; each is one commit. `npm run check` must pass.

Assay prepares these pull requests and checks each one before it opens it. You may also write one by hand.

## Developer Certificate of Origin

Every commit must be signed off. The sign-off certifies the [Developer Certificate of Origin 1.1](https://developercertificate.org/): you wrote the change, or have the right to submit it under CC BY 4.0.

```text
Signed-off-by: Your Name <you@example.com>
```

`git commit -s` adds the line. CI rejects commits without it.

## What a pull request never holds

- Source files, samples or data of the repository the knowledge came from.
- Secrets, hostnames or paths of a machine.
- A tool's binary or source. A check names the tool; it does not carry it.

## Review

The maintainer reviews pull requests on a regular schedule (`.github/CODEOWNERS`). An accepted language, check or adapter reaches Assay with a later release.
