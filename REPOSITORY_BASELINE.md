# Repository baseline

The public [`payloadbay/.github`](https://github.com/payloadbay/.github)
repository defines the settings and files shared by Payload Bay repositories.
Repository-specific configuration remains in the repository that uses it.

## Managed configuration

The baseline synchronizer manages these shared configuration categories:

- paths listed in [`.github/repository-baseline.json`](.github/repository-baseline.json);
- labels declared in [`.github/labels.json`](.github/labels.json);
- merge settings declared in `repositorySettings` in the baseline manifest;
- repository rulesets whose names start with `baseline:`;
- repository autolinks in the prefixes reserved by the baseline manifest;
- required-reviewer policies for explicitly declared eligible environments.

Files outside the managed path list are not copied, changed, or deleted. A
repository can therefore add its own Issue Forms, workflows, labels, and
rulesets. Repository-specific rulesets must not use the reserved `baseline:`
prefix.

## Repository modules

Repositories opt into development tooling through a small, repository-owned
declaration at `.github/payloadbay-baseline.json`. The synchronizer reads that
file only from the repository's default branch. It never infers modules from a
repository name, source files, or installed dependencies.

For example, a Bun TypeScript repository can deliberately declare:

```json
{
  "version": 1,
  "modules": [
    "runtime:bun",
    "language:typescript",
    "quality:biome",
    "testing:vitest",
    "analysis:fallow",
    "ci:code-quality"
  ]
}
```

The central manifest defines each module's dependencies, source-to-target file
mappings, exact `package.json` contract, and any module-specific rulesets.
Module assets live beneath [`.github/modules/`](.github/modules), not at this
repository's root. For example, the Biome module owns its Biome configuration,
editor settings, and `.editorconfig` there, then maps them to their ordinary
paths in an enrolled repository. Dependencies are resolved automatically.

The initial modules cover Bun, TypeScript, Biome, Vitest, Fallow, and the
code-quality workflow. A repository without this declaration receives only the
universal GitHub baseline.

### Using the module declaration

1. Add or change `.github/payloadbay-baseline.json` in the repository that
   needs the tooling. Selecting a module is deliberate; the baseline never
   guesses the selection.
2. Review and merge that declaration as a normal repository change. It is the
   deliberate approval to apply the selected central contract.
3. **Repository Baseline** detects the declaration, applies its package
   contract and target files, and regenerates `bun.lock` with lifecycle scripts
   disabled. Those generated baseline changes are committed directly by the
   organization GitHub App.
4. The same synchronization then maintains static module changes and activates
   eligible required checks only after their workflow is present.

The declaration contains only module names. Module definitions and their files
remain central. To add a future framework module such as Next.js, add its
definition and source assets centrally, then explicitly add its name to the
repositories that should use it.

When a selected module changes package metadata or needs a first lockfile,
**Repository Baseline** internally runs the module application workflow. It
adds only missing package entries, copies the declared target files, and
regenerates `bun.lock` with `bun install --lockfile-only --ignore-scripts`.
It refuses conflicts with repository-owned package values or managed files
rather than overwriting them. The module workflow is an implementation detail;
maintainers use **Repository Baseline** as the single entry point.

After that PR merges, the normal synchronizer maintains eligible static files
and enables the module rulesets only after their required workflow has been
added. A module declaration is therefore an explicit request for central
maintenance, not an automatic migration.

Recipes are intentionally not part of the initial model. If several real
repositories later use the same module combination, a recipe may be introduced
as a short alias for that explicit list without changing module semantics.

### Eligible SpecKit repositories

`managedFiles` applies universally. Optional `managedFileGroups` add explicitly
listed paths only to repository names in each group's `repositories` list. They
use the same source and target paths and the existing three-way merge, conflict
PR, state tracking and deletion behavior. Names are exact, not patterns or
automatic stack detection. The `speckit` group initially includes only
`payloadbay`; `.github` keeps the source assets and `brand` receives no SpecKit files.

The group distributes `.github/speckit/` source: the Payload Bay preset, setup
pins and [initialization guide](.github/speckit/README.md). Each eligible project
runs SpecKit initialization and preset installation separately. The workflow does
not execute SpecKit, install packages or maintain product lockfiles.

Project constitutions, TDD profiles, feature specs, registry/feature state and
generated agent files are outside the synchronized set. A source update requires
an explicit project-local preset refresh to regenerate agent workflows. New
eligibility or shared asset paths are reviewed changes to the central manifest.
Removing eligibility removes unchanged previously managed assets; local edits
produce a conflict PR. It does not uninstall the project's installed preset.

`AGENTS.md` is a managed root-level baseline for coding agents. Repositories
extend it through an optional root-level `AGENTS.local.md`, which remains local
and is never synchronized or overwritten.

### Eligible TypeScript repositories

The optional `typescript` group distributes [shared formatting assets](.github/tooling/README.md)
to explicitly listed repositories, initially only `payloadbay`. It includes a
framework-independent ESLint readability preset and a Prettier base matching the
approved Clipify settings. The existing sync merge, deletion, conflict-PR and
state tracking behavior applies unchanged.

Projects import these assets from their own ESLint and Prettier configurations.
The workflow does not overwrite those configurations, install dependencies,
format project files, or maintain TypeScript aliases. Next.js rules, workspace
boundaries, test exceptions, editor settings and migration policies remain
project-owned. Brand receives no JavaScript tooling. Review exact eligibility
and asset paths in the central manifest before adding another repository.

Community health files such as `CONTRIBUTING.md`, `SUPPORT.md`, `SECURITY.md`,
and the organization profile live in this repository as GitHub's organization
defaults. They apply when a public repository does not provide its own file and
are intentionally not force-synchronized over repository-specific guidance.

Common files are merged against the last version applied to each repository.
The synchronizer commits a clean merge directly to the default branch. If both
the common file and its repository copy contain conflicting edits, it creates
or updates `automation/repository-baseline` and opens a pull request for manual
resolution.

## Protected CI review environments

`managedEnvironments` declares exact repository eligibility, an environment name,
required user reviewers and an explicit `preventSelfReview` policy. The baseline
resolves each declared login and verifies its immutable GitHub user ID before
writing. A reused login cannot silently become a new authorized reviewer. Only
`User` reviewers are supported by this initial adapter.

The initial declaration targets `payloadbay/alpha-ci-external` only, with
`TheDanniCraft` as its required reviewer. Self-review is permitted for this
single-maintainer setup: the named maintainer can approve a build they initiated;
an outside contributor is not an authorized reviewer. Trusted source builds use
the automatic `alpha-ci` environment declared by the project workflow.

The synchronizer manages the declared reviewer list and self-review flag. It
round-trips existing wait timers and deployment branch mode, leaves other
environments untouched, and never calls secret, branch-pattern or custom
protection-rule mutation endpoints. Unsupported protection rules cause a refusal
to mutate rather than being discarded. Removing a declaration stops management;
it does not delete an environment, its history or its secrets.

The existing baseline App's Administration write permission covers the GitHub
[environment configuration API](https://docs.github.com/en/rest/deployments/environments#create-or-update-an-environment).
Required reviewers are available for the public Payload Bay repository. Dry runs
inspect and report drift through the same path without applying it.

Project CI must check this protection exists before checking out external source,
then depend on a native environment approval job before running code with licensed
build credentials. An environment name alone is insufficient: GitHub can create
an unprotected environment automatically. Credentials remain encrypted Actions
secrets and are not part of this manifest or synchronization.

## Planned work and Linear

The maintainer-only Planned Work form exposes approved implementation work when
it is useful to track that work publicly. Create the GitHub issue first. GitHub
Issues Sync then creates the canonical Linear issue and posts its `PAB-`
identifier as a linkback comment. Enrich that synchronized issue with its
project, milestone, labels, assignee, and genuine dependencies; do not create a
second Linear issue for the same work.

Pull requests close the public issue with `Fixes #123`. Contributors do not
need to know or repeat the synchronized Linear identifier. The Linear bot's
linkback comment on the GitHub issue provides the public cross-reference. The
baseline also configures the `PAB-` autolink in every managed repository, so
maintainer references remain clickable where they are useful. Submissions from
users without repository collaboration access are closed automatically as not
planned.

## Pull request quality

The shared pull request quality baseline includes:

- the pull request template and metadata labeler;
- Conventional Commit validation for pull request titles and commits;
- branch-name validation;
- Anti-Slop checks for contribution quality and automated abuse;
- the contributor license agreement check and its `needs:cla` label.

The `Branch Name`, `Conventional Commits`, and `Conventional PR Title` checks
run with read-only repository access. Anti-Slop runs from the trusted default
branch through `pull_request_target`, does not check out contributor code, and
may label, comment on, or close a pull request that reaches the configured
failure threshold.

The synchronized files are declared in
[`.github/repository-baseline.json`](.github/repository-baseline.json). The
`baseline:default-branch` ruleset requires `Anti-Slop`, `Branch Name`,
`Conventional Commits`, `Conventional PR Title`, and `license/cla` before merge.
`payloadbay`, `crane`, `docs` and `website` also require their own tests (see below).
Organization administrators have an explicit bypass for recovery and baseline
maintenance.

[CLA assistant](https://cla-assistant.io) reports `license/cla` for the whole
organization. It passes once every commit author has accepted the
[agreement](https://github.com/payloadbay/payloadbay/blob/master/CLA.md) or is on
the bot allowlist in CLA assistant. The check has no fixed integration because
CLA assistant reports it through a user account. The `CLA Label` workflow keeps
`needs:cla` on open pull requests until the check passes.

CLA assistant reads the agreement from a
[public Gist](https://gist.github.com/TheDanniCraft/ea6be9014bee15b494d3e1d8c78bfa96).
After a change to `CLA.md`, copy the exact text there. Everyone must then accept
the new version. If the check does not appear on a pull request, close and reopen
the pull request, or use the recheck link in the CLA assistant comment.

## Renovate

[`renovate-config.json`](renovate-config.json) is a shared Renovate preset, not
a file copied into every repository. When a repository has no Renovate
configuration, its first baseline synchronization creates a small
`renovate.json` that extends:

```text
local>payloadbay/.github:renovate-config
```

That local file then belongs to the repository and may contain additional
rules. Later baseline runs only report when an existing configuration no
longer references the shared preset.

## GitHub App

Cross-repository synchronization uses a private GitHub App instead of a
personal access token. Install it for every Payload Bay repository with these
repository permissions:

| Permission     | Access         |
| -------------- | -------------- |
| Administration | Read and write |
| Contents       | Read and write |
| Issues         | Read and write |
| Metadata       | Read           |
| Pull requests  | Read and write |
| Workflows      | Read and write |

Add the App ID as the `.github` repository variable
`PAYLOADBAY_BASELINE_APP_ID`. Add its private key as the `.github` repository
secret `PAYLOADBAY_BASELINE_APP_PRIVATE_KEY`. No other repository needs direct
access to either value.

The workflow remains validation-only until the App ID variable exists.

## Rulesets and merge settings

Declare shared merge behavior in `.github/repository-baseline.json` under
`repositorySettings`. Live repository settings are inspected for drift, not used
as policy input. The synchronizer applies the allow/deny merge methods, squash format, default branch,
automatic branch deletion, auto-merge, and update-branch settings.

Set the manifest squash defaults to `PR_TITLE` for
`squash_merge_commit_title` and `BLANK` for `squash_merge_commit_message`
(GitHub UI: **Pull request title**). The existing PR-title check validates the
default final subject. Do not copy the PR description into the commit: Markdown,
issue references and review checklists are not Conventional Commit footers.
This applies equally to maintainer and external-contributor PRs. If a maintainer
overrides the merge message, validate that exact message before merging;
repository defaults do not prevent manual overrides. Keep commitlint rules
enabled for both branch commits and resulting default-branch commits.

Create shared rulesets on `.github` with the `baseline:` prefix. The initial
ruleset is `baseline:default-branch`. Rulesets with that prefix are created,
updated, and removed in target repositories to match `.github`. Other rulesets
remain local.

The manifest's optional `requiredStatusChecks` maps exact repository names to
extra required status checks (`context` plus the reporting `integration_id`).
They are appended to the `required_status_checks` rule of each managed ruleset
in those repositories only. `payloadbay` requires `CI validation`, the aggregate
job of its CI workflow. It fails unless the authorization, every test lane and
merged source coverage succeed, and it is reported on every pull request,
including documentation-only ones. The same-named job on the other event path
(`CI delegation`) is skipped by design and is not required. `crane` requires
`test` and `Release validation`, the aggregate job of its release workflow, which
fails unless every build and smoke test succeeds. `docs` and `website` require
`build`, which also runs their tests. A required context
that a repository never reports blocks merging, so add a context only after
confirming that the repository's workflow reports it on every pull request.
The change takes effect when the baseline workflow next synchronizes rulesets
(push to `master`, the daily schedule, or a manual run).

The manifest's optional `deployKeyBypassRepositories` allowlist adds a DeployKey
bypass only to those exact target repository names. It lists `payloadbay`, whose
master-only migration workflow pushes generated SQL with one dedicated write key,
and `homebrew-tap`, whose only write key belongs to the Crane release workflow and
pushes the generated formula after a release. GitHub applies this actor type to every deploy key in that
repository, not an individual key ID; do not add unrelated write keys. Other
repositories and the `.github` source ruleset retain their original bypasses.
Remove the name from this allowlist to revoke the exception during reconciliation.
The organization-wide permission to create deploy keys is a separate owner setting.

Rulesets listed in the manifest's `rulesetsWithoutSyncBypass` receive no
synchronization App and no deploy-key bypass anywhere, and an existing one is
reconciled away. `baseline:no-force-push` is listed there: nothing, including the
App, a deploy key or an organization admin, can force-push or delete the default
branch. The App and the deploy keys only add fast-forward commits, which
`baseline:default-branch` still allows them. A maintainer who really needs a
force-push disables that ruleset temporarily and re-enables it afterwards.

The synchronization App is added as a bypass actor only in target
repositories. It does not bypass the rules protecting the `.github` source
repository.

Autolink prefixes listed in `managedAutolinkPrefixes` are reserved for the
baseline. Matching autolinks are created, corrected, or removed to match the
manifest. Autolinks with any other prefix remain repository-specific.

## Running the workflow

The **Repository Baseline** workflow supports:

- a read-only dry-run across the organization;
- synchronization of one named repository;
- synchronization of every active repository;
- daily drift reconciliation.

Forks, archived repositories, and names listed in `excludedRepositories` are
not synchronized. Runs are serialized so that two baseline updates cannot
write to the same repository concurrently.
