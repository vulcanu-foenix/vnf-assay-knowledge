# Data adapters

One `<id>.toml` per adapter: how code reaches a data store through a library, so Assay can follow which fields a program writes and reads.

```toml
[adapter]
id = "shop-orm"
language = "TypeScript"
library = "shop-orm"
store = "PostgreSQL"
write = ["db.{model}.insert({fields})"]
read = ["db.{model}.find({fields})"]
naming = "as-is"
```

- `library` is the package a file imports; `store` is where the calls land.
- `write` and `read` are call shapes: `{model}` stands for the model, `{fields}` for the fields passed.
- `naming` is `as-is`, `camel-snake` or `pascal-snake`: how a field name in code maps to its name in the store.
