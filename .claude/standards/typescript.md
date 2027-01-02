# TypeScript strict - official standards

> Entries taken from the official TypeScript documentation. Cited by plan sub-tasks (`@references/rules/plan.md` § 4) as `standards/typescript.md` § `<ID>`; read the cited entry only, never the whole file. The rules win: when an entry says `Rule:`, apply the rule section, the entry only gives its official origin. Version and check date: `standards/INDEX.md`.

### TS-01 - `strict` turns on the strict family

`strict` enables the strict mode family: `strictNullChecks`, `strictBindCallApply`, `strictBuiltinIteratorReturn`, `strictFunctionTypes`, `strictPropertyInitialization`, `noImplicitAny`, `noImplicitThis`, `useUnknownInCatchVariables`. It is on by default since TypeScript 6.0. Future versions may add stricter checks under this flag, so a TypeScript upgrade can raise new errors.

- Source: https://www.typescriptlang.org/tsconfig/#strict
- [vérif 2027-01-02]
- Rule: `@references/rules/config.md` § tsconfig.json

### TS-02 - No implicit `any`

With `noImplicitAny`, TypeScript errors wherever it would otherwise infer `any`; `any` is not type-checked, so an implicit one is to be avoided.

- Source: https://www.typescriptlang.org/tsconfig/#noImplicitAny
- [vérif 2027-01-02]
- Rule: `@references/rules/config.md` § tsconfig.json

### TS-03 - `null` and `undefined` are their own types

Under `strictNullChecks`, `null` and `undefined` have distinct types: using them where a concrete value is expected is an error. `x == null` and `x != null` cover both.

- Source: https://www.typescriptlang.org/tsconfig/#strictNullChecks
- [vérif 2027-01-02]

### TS-04 - Initialize class properties in the constructor

`strictPropertyInitialization` raises an error when a declared class property is not set in the constructor.

- Source: https://www.typescriptlang.org/tsconfig/#strictPropertyInitialization
- [vérif 2027-01-02]

### TS-05 - No unused locals or parameters

`noUnusedLocals` and `noUnusedParameters` report unused local variables and parameters; a parameter whose name starts with `_` is exempt (the way to keep a required but unused parameter).

- Source: https://www.typescriptlang.org/tsconfig/#noUnusedParameters
- [vérif 2027-01-02]
- Rule: `@references/rules/config.md` § tsconfig.json

### TS-06 - Narrow with `typeof`, `in` and `instanceof`

`typeof` checks, the `in` operator and `instanceof` are type guards: TypeScript narrows the type in each branch they protect. `typeof null` is `"object"`, and optional properties exist on both sides of an `in` check.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#typeof-type-guards
- [vérif 2027-01-02]

### TS-07 - Validate with user-defined type predicates

A validator returning `value is Type` is a type predicate: TypeScript narrows the variable it is called with to that type. This is the shape of a guard for the `sf --json` envelope, a file or a flag value, from `unknown` to its type.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 2. Input validation

### TS-08 - Discriminated unions

Give each member of a union a shared literal property (such as `type`, or `ok: true` / `ok: false`) so TypeScript narrows on it, instead of one type with optional fields.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions
- [vérif 2027-01-02]
- Rule: `@references/rules/errors.md` § `Result<T>` contract

### TS-09 - Type assertions do not check anything

A type assertion (`as`) is removed at compile time and does no runtime checking: never use it to trust external data, validate it with a guard.

- Source: https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 2. Input validation

### TS-10 - Avoid non-null assertions

Non-null assertions (`value!`) change nothing at run time and are error-prone when code moves; narrow the type instead.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions
- [vérif 2027-01-02]

### TS-11 - Assignments check the declared type

Assignability is always checked against the declared type, not the narrowed one: declare the widest type the variable must hold.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#assignments
- [vérif 2027-01-02]

### TS-12 - A caught value is `unknown`

With `useUnknownInCatchVariables` (part of `strict`), the variable of a `catch` clause is `unknown`, because nothing guarantees that a thrown value is an `Error`: test it with `instanceof Error` before reading `message`.

- Source: https://www.typescriptlang.org/tsconfig/#useUnknownInCatchVariables
- [vérif 2027-01-02]

### TS-13 - Exhaustive `switch` with `never`

No type is assignable to `never` except `never` itself: assigning the switched value to a `never` variable in the `default` branch makes TypeScript report a union member that has no `case`.

- Source: https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking
- [vérif 2027-01-02]
