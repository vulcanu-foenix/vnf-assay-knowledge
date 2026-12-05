# Checks

One `<id>.toml` per check made from a local tool: the manifest Assay reads, as Assay writes it.

```toml
id = "pkl-lint"
name = "Pkl lint"
languages = ["pkl"]
features = ["lint"]
scope = "files"
run = ["pkl", "eval", "--check", "{files}"]
parser = "regex"
pattern = "^(?<file>.+?):(?<line>\\d+): (?<message>.+)$"
config = "pkl-lint.json"
config_arg = ["--config", "{config}"]
license = "Apache-2.0"
ci = "block"
```

- `run` is the program and its arguments, without a shell; `{files}`, `{out}` and `{config}` are replaced.
- `parser` is one of `exit`, `sarif`, `checkstyle`, `json`, `regex`.
- `building`, `precommit`, `ci` and `release` say what the check does at each stage: `off`, `report` or `block`.
- The starter config named by `config` lives in `presets/<id>/`.
