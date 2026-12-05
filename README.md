# VNF Assay knowledge

What Assay users learn in operation, shared back: the languages Assay knows, checks made from local tools, and data adapters. Licensed under CC BY 4.0.

Assay checks quality inside source code. On a repository, a team maps a file extension nothing claims to a language of its own, wraps a tool Assay does not ship as a local check, or describes how its code reaches a data store with an adapter. Those that would help others come here as pull requests, and the next Assay release can carry them.

## Contents

| Path | What it holds |
| --- | --- |
| `languages.json` | The language registry: each language's id, name, extensions, file names, the files that show a project uses it (`markers`), its layer and kind. `features` names what a check can do. Kept sorted by id. |
| `checks/<id>.toml` | A check made from a local tool: its manifest (the program and arguments, no shell; how its output is read; the languages and features; its license). |
| `presets/<id>/` | The starter config of the check with the same id, when it has one. |
| `data/adapters/<id>.toml` | A data adapter: the library a file imports, the store its calls reach, and the call shapes that write and read (`db.{model}.insert({fields})`). |

## Contributing

Assay prepares these pull requests from its pages: Languages (send a mapped extension to the shared registry), Tools › Local tools (Contribute) and Business data › Sources & adapters (Contribute). Before it opens one, Assay checks it against its own data: the registry, the manifest schema, the license policy (open-source tools only), no path of the machine it came from, no id an Assay check or adapter already uses. Then the other side checks it (a person checks what an AI agent made, and an AI agent checks what a person made). Nobody merges from Assay; the maintainer reviews and merges here.

Nothing else of the repository it came from is sent: no source file, no sample.

See [CONTRIBUTING.md](CONTRIBUTING.md). Every commit is signed off (DCO).

```sh
npm run check    # the registry, the checks and their presets, the adapters
npm run format   # write every JSON file as JSON.stringify(value, null, 2)
```

## License

[CC BY 4.0](LICENSE). A check names the tool it runs and that tool's license; the tool itself is not part of this repository.
