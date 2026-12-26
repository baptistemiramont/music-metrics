---
status: accepted
---

# The answers of the API are types both sides share

Each answer of the API is a type of `apps/contract`, written as JSON carries it: a date is a string, and so is an id of the database. The client reads its calls through these types, and the server sends its answers through `answer<Type>(res)(body)`, which the typecheck holds to the type. It accepts a `Date` or an `ObjectId` where JSON writes a string, and refuses an `any`, which would pass for every answer. Nothing is checked at run time.

Before, the client copied by hand what the server answered. The copies had drifted: a field the server never sent, others it sent under another name, songs told whole when only a few of their fields came.

## Options set aside

- **Types inferred from the queries of the server**: nothing to write twice, but the client would read `Date` and `ObjectId` where it gets strings, and depend on the types of Mongoose.
- **Zod schemas shared by both**: the only option that would prove the answers, but every answer would be written again as a schema, and checking them costs time on lists of thousands of rows or, in tests only, a test for each route.

## Consequences

- An answer that changes on one side fails the typecheck of the other.
- The type of an aggregation is still declared by hand: MongoDB does not tell it, so a pipeline that changes without its type is only seen by a test.
- The contract holds the few values both sides need, as constants rather than enums, which Node cannot load as they are in the tests of the client.
