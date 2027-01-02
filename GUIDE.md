# Guide d'utilisation - Salesforce Node CLI Generator (`sf-node`)

> Générateur Claude Code d'outils **CLI Node.js / TypeScript headless**, couplés obligatoirement à **Salesforce** (`sf` v2). Version unifiée : pipeline de génération + skills de maintenance, rôle explicite par skill, specs persistées, vérification exécutable, mémoire native.

---

## Structure du framework

```
sf-node/
├── CLAUDE.md                 # Instructions core (EN) : persona, communication, pipeline, stack, règles, index commandes
├── GUIDE.md                  # Ce fichier
├── README.md                 # Présentation du repo (EN)
├── CHANGELOG.md              # Changelog du générateur (distinct de celui des outils générés)
├── LICENSE
├── .gitignore / .gitattributes
└── .claude/
    ├── standards/            # Catalogue de standards officiels (INDEX + un fichier par sujet, URL et date par entrée), cité par entrée dans les plans ; les rules gagnent
    ├── sf-cli-reference/     # Catalogue commandes/flags sf v2 (chargé par section, jamais en entier)
    ├── agents/
    │   ├── sf-node-executor.md         # Sous-agent Sonnet : exécute à la lettre une tâche d'un plan
    │   └── sf-node-design-reviewer.md  # Sous-agent Sonnet en lecture seule : relit un plan et son design avant validation (Phase 4, maintenance)
    ├── references/rules/
    │   ├── plan.md           # Plans docs/plans/ : nommage, format, ordre de travail, cochage, arrêts, reprise
    │   ├── architecture.md   # Couches commands / services / sf / output, racine cli.ts, ordre de livraison
    │   ├── cli.md            # Programme commander, codes de sortie 0/1/2, stdout=données / stderr=logs
    │   ├── errors.md         # Contrat Result<T>, erreurs nommées, escalade service → commande → frontière
    │   ├── config.md         # config.ts (cascade), package.json, tsup, tsconfig, versions de dépendances
    │   ├── security.md       # cross-spawn args array, validation, chemins confinés, secrets keychain
    │   ├── sf-cli.md         # Intégration Salesforce OBLIGATOIRE : runner + helpers typés + starter org/data
    │   ├── sfdx-project.md   # Mode sfdx-project : détection sfdx-project.json, .forceignore, deploy/retrieve
    │   ├── output.md         # Formatters json / csv / xlsx / table, destination stdout / fichier
    │   ├── logging.md        # pino obligatoire (fichier + stderr), zéro console.log
    │   ├── progress.md       # Reporter runtime : étapes/spinner + barre sur stderr, auto-TTY, --no-progress
    │   ├── tests.md          # vitest opt-in, couverture par couche, mock cross-spawn
    │   ├── versioning.md     # SemVer, changelog docs/release/CHANGELOG.md
    │   ├── verification.md   # Vérification EXÉCUTABLE centralisée + intégrité statique
    │   └── readme.md         # Synchro README post-livraison (régénération auto)
    ├── scripts/              # Scripts appelés par les skills et les agents, repli manuel s'ils ne tournent pas
    │   ├── read-section.mjs         # Lecture d'une section de plan, spec, rule (executor, relecteur)
    │   ├── outline.mjs              # Résumé public du code existant, sans corps (executor, relecteur)
    │   ├── check-contract.mjs       # Arbre du contrat comparé au disque
    │   ├── static-checks.mjs        # Points de §B cherchés par motif
    │   ├── run-verification.mjs     # Échelle de vérification exécutable (run-tests)
    │   ├── write-delivery-files.mjs # settings.json livré (Phase 5)
    │   ├── bump-release.mjs         # Bump de version (release)
    │   └── search-sf-catalog.mjs    # Recherche de commande et de flags sf dans sf-cli-reference/
    ├── templates/delivery/   # Modèle du settings.json livré
    ├── skills/
    │   ├── sf-node-app/            # Menu démarrage / reprise / maintenance (4 options)
    │   ├── sf-node-p1-scoping/     # Scoping → docs/specs/01-scoping.md
    │   ├── sf-node-p2-featuring/   # Fiche commandes → docs/specs/02-featuring.md
    │   ├── sf-node-p3-surfaces/   # Contrat de commandes CLI → docs/specs/03-surfaces.md
    │   ├── sf-node-p4-architect/   # Contrat + solution design verrouillés, plan de création → docs/specs/04, 05, docs/plans/000
    │   ├── sf-node-p5-development/ # Exécution du plan par l'executor, puis fichiers de livraison
    │   ├── sf-node-add-feature/    # Ajouter une commande à un outil livré
    │   ├── sf-node-trace-feature/  # Tracer une commande à travers les couches
    │   ├── sf-node-fix-issue/      # Corriger un bug : arbre de décision, cause racine
    │   ├── sf-node-refactor-code/  # Restructurer sous validation explicite uniquement
    │   ├── sf-node-release/        # Figer une version SemVer (changelog cumulé)
    │   ├── sf-node-run-tests/      # Vérification exécutable (typecheck, lint, build, smoke)
    │   ├── sf-node-load-project/   # Chargement d'un outil existant
    │   ├── sf-node-generate-readme/ # Génération README.md d'un outil existant
    │   ├── sf-node-save-session/   # Sauvegarde de session
    │   ├── sf-node-show-state/     # État courant du projet
    │   ├── sf-node-show-contract/  # Arborescence du contrat validé
    │   └── sf-node-save-memory/    # Persiste dans la mémoire native Claude Code
    ├── settings.json         # Permissions d'exécution (npm, npx, node, tsx, aide de sf) + garde-fous deny (.env, secrets)
    └── settings.local.json   # Overrides locaux (non versionné)
```

> Pas de `design-system.md` ni de `layout.md` : la cible est headless (aucune interface à rendre). Le contrat visuel est remplacé par un contrat CLI (stdout / stderr / codes de sortie).

---

## Spécificités de ce framework

| Point | Détail |
| ----- | ------ |
| **Salesforce obligatoire** | Aucune question "sf oui/non". Phase 1 demande le mode de couplage (`standalone` ou `sfdx-project`). `sf` v2 uniquement, jamais `sfdx` legacy. |
| **Headless** | Pas de palette, pas d'UI, pas d'i18n. Retour via `Result<T>` + stdout(données) / stderr(logs) + codes de sortie 0/1/2. |
| **Deux modes de couplage** | `standalone` (org via `sf`, sans projet) ou `sfdx-project` (dans un dossier `sfdx-project.json` : deploy/retrieve/source), choisis en Phase 1. |
| **Sorties riches** | Couche formatters JSON / CSV / xlsx / table, destination stdout ou fichier. |
| **Sécurité process** | Tout appel `sf` via `cross-spawn` (tableau d'arguments, pas de shell, jamais de binaire pris dans le dossier courant) depuis `src/sf/runner.ts` uniquement. Secrets dans le keychain `sf`, jamais dans un fichier. |

---

## Installation

```bash
# Démarrer Claude Code depuis le dossier du framework (ou le copier dans le projet cible).
claude
```

### Prérequis

```bash
claude --version      # Claude Code CLI installé et connecté
node --version        # Node.js 24 LTS+ (pour exécuter les outils générés)
sf --version          # Salesforce CLI v2 (prérequis runtime des outils générés)
```

### Activer la mémoire (une seule fois, par machine)

```
/config → Memory → Enable auto memory → On
```

---

## Démarrer un nouvel outil

```
/sf-node-app → 1
```

### Phase 1 - Scoping

Objectif (texte libre), puis nom + racine du projet (un seul nom kebab-case, servant au dossier ET au `bin` ; emplacement ; création), puis les paramètres fermés en **un seul bloc `AskUserQuestion` (4 questions)**, chaque option assortie d'une conséquence en une ligne :

- mode de couplage (`standalone` / `sfdx-project` ; si `sfdx-project`, chemin du dossier demandé) · formats de sortie (JSON / CSV / xlsx / table) · tests (`vitest`) · modes d'exécution (flags seuls / flags + assistant guidé). La recommandation vient de l'objectif : un travail à plusieurs saisies successives (choisir un fichier ou une cible, confirmer, simuler avant d'exécuter, répéter sur plusieurs éléments) recommande l'assistant ; un travail planifié ou à saisie unique recommande les flags seuls.

Défauts framework non demandés : parseur `commander`, logger `pino`, reporter de progression (étapes/spinner sur stderr, auto-TTY, `--no-progress`), TypeScript strict + ESM, build `tsup`. **Défauts de forme du projet, surchargés sur demande seulement** (plus posés en question) : forme d'exécution = CLI à sous-commandes, distribution = dépôt local, stratégie de config = cascade `config.ts < .env < flags`. Détection Salesforce/SFDX sur l'objectif : `deploy`/`retrieve`/`source`/`sfdx-project` recommande `sfdx-project`, sinon `standalone`.

Écrit `docs/specs/01-scoping.md`.

### Phase 2 - Featuring

Confirmation du nom (issu de Phase 1, ajustable seulement si le `bin` doit différer du dossier). Élicitation des **commandes**, MoSCoW, périmètre v1.0. Avec l'assistant guidé : étape « flux d'exécution » (quelles commandes enchaînent plusieurs étapes, étapes ordonnées, sélection des étapes, répétition, dry run). Validation bloquante sur les commandes / le périmètre. Écrit `docs/specs/02-featuring.md`.

### Phase 3 - Surfaces

Pour chaque commande : nom complet (`groupe verbe`), args positionnels, flags/options (type, défaut, requis), source d'entrée, format + destination de sortie, conditions de sortie (0/1/2), modes d'exécution (avec l'assistant : tableau des questions, une ligne par question avec son flag équivalent ; pour un flux : étapes, `--only` / `--skip` / `--dry-run`). Flags globaux (`--target-org`, `--format`, `--output`, `--log-level`, `--yes` avec l'assistant, ...). Validation bloquante. Écrit `docs/specs/03-surfaces.md`.

### Phase 4 - Architect

Arborescence + rôle de chaque fichier + **registre des commandes** (commande → service → helper `sf` → formatter) + `Result<T>` + erreurs nommées + table des clés de config + mode de couplage. Puis le **solution design** : design de l'outil et une fiche par fonctionnalité (appels `sf` et champs lus, signatures, arguments et validation, erreurs et codes de sortie, flux, sortie, tests). Contrat et design **verrouillés après validation**, écrits dans `docs/specs/04-architect.md` et `docs/specs/05-solution-design.md` (sources de vérité). Puis le **plan de création** `docs/plans/000-create-<outil>.md` (fondations, socle, commandes de départ, une tâche par fonctionnalité, chaque sous-tâche est un ordre de travail complet), relu par le sous-agent `sf-node-design-reviewer` (signatures refusées par l'outillage, choix laissés à l'executor) puis validé à part. `add-feature`, `fix-issue` et `refactor-code` font relire leur plan de la même façon, sauf un petit correctif d'un seul fichier.

### Phase 5 - Development

Le plan est exécuté tâche par tâche par le sous-agent `sf-node-executor` (Sonnet), qui suit chaque sous-tâche à la lettre et coche au fur et à mesure. Annonce `Tâche N/[total] - [titre]`. Enchaînement automatique, arrêt seulement sur blocage (échec après 2 tentatives, écart au contrat, hypothèse métier, environnement manquant). Vérification rapide à chaque tâche, complète en fin de plan. Puis fichiers de livraison : `README.md`, `CLAUDE.md` de l'outil (identité), changelog, `.claude/settings.json` (deny + hook `Stop`), session S0 figée.

---

## Reprendre une session

```
/sf-node-save-session            # sauvegarder en fin de session (docs/sessions/)
/sf-node-app → 2                # reprendre : fournir le chemin du fichier SESSION
```

La reprise est gérée par `/sf-node-app` (option 2, ou bloc SESSION collé directement dans le message — reprise sans menu) : lecture complète du fichier SESSION, réponse `Resuming [tool] — [phase suivante] | Plan [NNN-type-slug] at [T<n>.<m>] ([cochées/total]) | Open points: …`, puis enchaînement immédiat sans re-poser les questions résolues.

Pendant la Phase 5, le générateur tient automatiquement `docs/sessions/SESSION_[NomOutil]_S0.md` : créée au début, réécrite à chaque élément nouveau et à chaque arrêt, figée à la livraison. Une S0 non figée signale une exécution interrompue, que la Phase 5 reprend sans l'écraser. Les `/sf-node-save-session` manuels sont numérotés à partir de S1.

---

## Travailler sur un outil livré

```
/sf-node-app → 3     # ou directement /sf-node-load-project depuis la racine du projet
```

Claude lit `docs/specs/04-architect.md` et `05-solution-design.md` (priorité) et l'état des plans `docs/plans/`, sinon le README, sinon le code, puis confirme la prise en charge en un bloc au format unifié (`Project loaded: [nom] v[version]`, stack, commandes, mode de couplage, tests, specs, `Generator rules applied. Ready for: development · fixes · improvements · adjustments.`) et applique toutes les règles. Outil sans README : `/sf-node-generate-readme`.

### Maintenance (`/sf-node-app → 4`)

| Besoin                                      | Commande                 |
| ------------------------------------------- | ------------------------ |
| Ajouter une commande                        | `/sf-node-add-feature`   |
| Comprendre / tracer le code                 | `/sf-node-trace-feature` |
| Corriger un bug                             | `/sf-node-fix-issue`     |
| Restructurer (sous validation)              | `/sf-node-refactor-code` |
| Figer une version SemVer (changelog cumulé) | `/sf-node-release`       |
| Vérifier le build / les checks              | `/sf-node-run-tests`     |

`/sf-node-add-feature` suit un protocole à deux validations : cadrage léger, diff du contrat et fiche de design de la fonctionnalité, **première validation**, puis plan `docs/plans/NNN-feature-<slug>.md` relu par `sf-node-design-reviewer`, **seconde validation**, et exécution par `sf-node-executor`.

---

## Vérification exécutable

`references/rules/verification.md` est la source unique. Commandes (échec bloquant quand l'environnement le permet) :

```bash
npm install                  # résolution des dépendances
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint (flat config)
npm run build                # tsup → dist/cli.js (shebang, exécutable)
npm test                     # vitest run (si tests activés)
node dist/cli.js --help      # smoke : usage, exit 0
node dist/cli.js --version   # smoke : version, exit 0
```

> Le smoke complet des opérations `sf` réelles (query, deploy) nécessite une org authentifiée via `sf` : hors périmètre de la vérification automatique.

`/sf-node-run-tests` exécute cette échelle ; `/sf-node-fix-issue` y renvoie pour confirmer une correction.

---

## Sécurité

`references/rules/security.md` est non négociable et appliqué à 100% : tout `sf` via `cross-spawn` (tableau d'arguments, pas de `shell: true`, jamais de binaire pris dans le dossier courant) depuis `src/sf/runner.ts` uniquement ; données externes validées depuis `unknown` ; chemins issus de l'entrée résolus et confinés sous le dossier de base (pas de traversée) ; **aucun secret** dans `.env` / config / logs / commits (keychain `sf`, alias non-secret au plus). `/sf-node-fix-issue` et `/sf-node-add-feature` y renvoient.

---

## Gestion des anomalies et mémoire

Après correction (`/sf-node-fix-issue` ou Phase 5), Claude produit un bilan de nettoyage puis propose `Veux-tu mémoriser ce point ? /sf-node-save-memory`. `/sf-node-save-memory` catégorise et écrit dans la **mémoire native Claude Code** (+ `MEMORY.md`).

Prérequis : la mémoire auto doit être activée (`/config → Memory → Enable auto memory → On`). Sans cette activation, `/sf-node-save-memory` formule les notes mais ne les persiste pas entre sessions.

---

## Commandes de référence

| Commande                   | Modèle | Action                                          |
| -------------------------- | ------ | ----------------------------------------------- |
| `/sf-node-app`             | Haiku  | Menu démarrage / reprise / maintenance          |
| `/sf-node-p1-scoping`      | Sonnet | Scoping (couplage, sorties, tests, exécution)   |
| `/sf-node-p2-featuring`    | Opus   | Fiche commandes et périmètre v1.0               |
| `/sf-node-p3-surfaces`    | Opus   | Contrat de commandes CLI                        |
| `/sf-node-p4-architect`    | Opus   | Contrat + solution design verrouillés, plan     |
| `/sf-node-p5-development`  | Sonnet | Exécution du plan (agent executor) + livraison  |
| `/sf-node-add-feature`     | Opus   | Concevoir et planifier une commande, l'executor code |
| `/sf-node-trace-feature`   | Opus   | Tracer une commande à travers les couches       |
| `/sf-node-fix-issue`       | Opus   | Corriger un bug - cause racine                  |
| `/sf-node-refactor-code`   | Opus   | Restructurer sous validation                    |
| `/sf-node-release`         | Haiku  | Figer une version SemVer depuis le changelog cumulé |
| `/sf-node-run-tests`       | Haiku  | Vérification exécutable                          |
| `/sf-node-load-project`    | Sonnet | Charger un outil existant                        |
| `/sf-node-generate-readme` | Sonnet | Générer README.md d'un outil existant           |
| `/sf-node-save-session`    | Haiku  | Sauvegarder la session                          |
| `/sf-node-show-state`      | Haiku  | État courant                                    |
| `/sf-node-show-contract`   | Haiku  | Contrat architectural validé                    |
| `/sf-node-save-memory`     | Haiku  | Persister dans la mémoire native                |

---

## Structure d'un outil généré

```
mon-outil/
├── package.json · tsconfig.json · tsup.config.ts · eslint.config.mjs · .prettierrc
├── .env.example · .gitignore · README.md
├── CLAUDE.md                      # Identité de l'outil (origine, contexte, écarts) - généré en fin de Phase 5
├── .claude/settings.json          # Garde-fous + hook Stop (outil auto-contrôlé)
├── docs/specs/                    # Specs de génération (langue utilisateur)
├── docs/plans/                    # Plans de création et de maintenance (NNN-type-slug.md)
├── docs/release/CHANGELOG.md       # Changelog SemVer (Keep a Changelog, anglais) - figé par /sf-node-release
└── src/
    ├── cli.ts                     # bin : programme commander, mapping Result → code de sortie
    ├── config.ts · logger.ts · progress.ts · types.ts · errors.ts   # partagé - importable par toutes les couches
    ├── sf/                        # runner.ts (cross-spawn) · helpers.ts · project.ts (mode sfdx)
    ├── services/                  # logique métier - retourne Result<T>
    ├── commands/                  # adaptateurs fins (starter : org.ts, data.ts)
    ├── prompts/                   # assistant guidé seulement : guard.ts · <groupe>.prompts.ts
    └── output/                    # index.ts (dispatch) · csv.ts · xlsx.ts · table.ts
```

---

### Versioning & changelog

Chaque outil généré porte une version SemVer et un changelog `docs/release/CHANGELOG.md` (format Keep a Changelog, rédigé en anglais). Les skills de maintenance (`add-feature`, `fix-issue`, `refactor-code`) accumulent leurs entrées sous `## [Unreleased]` ; `/sf-node-release` les fige en un bloc de version daté et incrémente la source de version (`package.json` ; `APP_VERSION` en est dérivé, rien à synchroniser). La version n'est jamais incrémentée en silence. Voir `references/rules/versioning.md`.

---

## Points de vigilance

- Salesforce est **obligatoire** : `sf` v2 uniquement, jamais `sfdx` legacy. Tout appel passe par `src/sf/runner.ts` (cross-spawn, tableau d'arguments).
- `stdout` = données uniquement (pipeable), `stderr` = logs + messages. `pino` n'écrit jamais sur stdout.
- Feedback runtime : le reporter de progression (`src/progress.ts`) affiche les étapes sur `stderr`, auto-actif en terminal (TTY), silencieux en pipe/cron/CI ; `--no-progress` le coupe. `stdout` reste des données.
- Modes d'exécution : les flags restent le contrat des scripts. Avec l'assistant guidé, lancé sans argument dans un terminal l'outil pose les questions puis exécute une ou plusieurs commandes ; avec quelques flags, il ne demande que les valeurs manquantes ; hors terminal il ne demande jamais (aucun argument = erreur d'usage, code 2). Les questions vont sur `stderr`, chacune a son flag équivalent, la ligne de commande équivalente est affichée à la fin. Un flux accepte `--only` / `--skip` / `--dry-run` selon sa spec.
- Codes de sortie mappés une seule fois à la frontière `cli.ts` (0/1/2), jamais en dur ailleurs.
- Le contrat (`docs/specs/04-architect.md`) et le solution design (`docs/specs/05-solution-design.md`) sont verrouillés. Tout changement structurel passe par `/sf-node-add-feature` ou le protocole de déclaration d'écart.
- Aucun secret dans un fichier : `sf` détient les tokens dans le keychain de l'OS ; l'outil ne stocke qu'un alias non-secret.
- `/sf-node-load-project`, `/sf-node-generate-readme` et les skills de maintenance s'invoquent depuis la racine du projet cible.
