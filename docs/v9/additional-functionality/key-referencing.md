---
icon: arrows-retweet
---

# Key Referencing

You can reference specific keys within other keys in the same translation file. This feature allows for dynamic translations, where one key can depend on another.

**Example:**

{% code title="en.json" %}

```json
{
  "alert": "alert {{value}} english",
  "home": "home english",
  "fromList": "from {{home}}"
}
```

{% endcode %}

In this case, calling `service.translate('fromList')` will return:\
**"from home english"**.

---

### Key Referencing Within Scopes

When using key references inside a scope, be sure to prefix the referenced key with the scope name.

**Example:**

{% code title="admin/en.json" %}

```json
{
  "alert": "alert {{value}} english",
  "home": "home english",
  "fromList": "from {{admin.home}}"
}
```

{% endcode %}

Here, calling `service.translate('admin.fromList')` will return:\
**"from home english"**.

---

### Passing Parameters to Reused Keys

You can also pass parameters to the reused key. This allows you to dynamically insert values into the translation.

**Example:**

{% code title="en.json" %}

```json
{
  "hello": "Hello {{name}},",
  "greet": "{{hello}}, have a good day!"
}
```

{% endcode %}

In this case, calling `service.translate('greet', {name: 'John'})` will return:\
**"Hello John, have a good day!"**.

---

### Avoid Circular References

Avoid keys that reference each other in a circle, because they can never be resolved.

**Example:**

{% code title="en.json" %}

```json
{
  "key": "{{key2}}",
  "key2": "{{key}}"
}
```

{% endcode %}

Calling `service.translate('key')` here results in:

- **In development mode**, an error that shows the full path: `Circular key reference detected: key -> key2 -> key`.
- **In production**, an empty string in place of the circular reference, like a missing key.
