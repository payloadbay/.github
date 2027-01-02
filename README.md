<p align="center">
  <a href="https://payloadbay.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/payloadbay/brand/master/dist/logo/payloadbay-logo-dark-transparent.svg">
      <img src="https://raw.githubusercontent.com/payloadbay/brand/master/dist/logo/payloadbay-logo-transparent.svg" alt="Payload Bay" width="420">
    </picture>
  </a>
</p>

<p align="center">
  <strong>Shared rules, templates and settings for every Payload Bay repository</strong>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-156FDE?style=flat-square&labelColor=09182B" alt="License: MIT"></a>
</p>

<p align="center">
  <a href="https://payloadbay.dev"><strong>Website</strong></a>
  &nbsp;·&nbsp;
  <a href="https://docs.payloadbay.dev"><strong>Documentation</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/payloadbay/payloadbay"><strong>Payload Bay</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/orgs/payloadbay/discussions"><strong>Discussions</strong></a>
</p>

# Payload Bay organization files

[Payload Bay](https://github.com/payloadbay/payloadbay) is an open-source webhook gateway: it receives webhooks, stores them and delivers them to your app, even if the app is offline or has no public address.

This repository holds the files that all Payload Bay repositories share, and the [organization profile](https://github.com/payloadbay). The product itself is in [payloadbay/payloadbay](https://github.com/payloadbay/payloadbay).

## What lives here

| Path                                                                                                                                       | Contents                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| [`profile/`](profile/README.md)                                                                                                            | The public start page of the organization               |
| [`CONTRIBUTING.md`](CONTRIBUTING.md), [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md), [`SECURITY.md`](SECURITY.md), [`SUPPORT.md`](SUPPORT.md) | Policies that apply to every repository without its own |
| [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE), [`.github/pull_request_template.md`](.github/pull_request_template.md)                | Issue forms and the pull request template               |
| [`.github/labels.json`](.github/labels.json), [`.github/labeler.yml`](.github/labeler.yml)                                                 | Labels and the rules that set them                      |
| [`.github/workflows/`](.github/workflows)                                                                                                  | Checks for pull requests, commits and planned work      |
| [`AGENTS.md`](AGENTS.md)                                                                                                                   | Shared instructions for coding agents                   |
| [`.github/tooling/`](.github/tooling/README.md)                                                                                            | Shared ESLint and Prettier presets                      |
| [`.github/speckit/`](.github/speckit/README.md)                                                                                            | The SpecKit preset and its setup                        |
| [`renovate-config.json`](renovate-config.json)                                                                                             | The shared Renovate preset                              |

## How changes reach the other repositories

Change a shared file here, not in the repository that uses it. After the merge, the Repository Baseline workflow brings the managed repositories up to date. [`REPOSITORY_BASELINE.md`](REPOSITORY_BASELINE.md) explains which files and settings it covers, how conflicts are handled and how a repository keeps its own configuration.

## Contributing

Read the [contribution guidelines](CONTRIBUTING.md) before you start something larger, and [report security problems privately](SECURITY.md).

## License

The contents of this repository are available under the [MIT License](LICENSE).
