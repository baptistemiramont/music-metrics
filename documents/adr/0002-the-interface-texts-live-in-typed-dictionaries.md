---
status: accepted
---

# The interface texts live in typed dictionaries

The client shows its texts in English or in French. Each language is a dictionary written in TypeScript, the French one typed as the English one, so a text left untranslated fails the typecheck instead of showing in English on a screen nobody looked at. A sentence whose grammar depends on a number or a date is a function in each dictionary, written in the grammar of its language, rather than a template with placeholders.

## Options set aside

- **i18next and react-i18next**: the usual choice, with plurals built in, but its keys live in JSON, so a missing translation only shows at run time, and its plurals and interpolations still leave word order and agreement to the template.

## Consequences

- Adding a text means adding it to every dictionary, which the typecheck enforces.
- A third language is one more dictionary of the same type.
