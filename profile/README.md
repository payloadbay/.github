<p align="center">
  <a href="https://payloadbay.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/payloadbay/.github/master/profile/assets/hero-dark.svg">
      <img src="https://raw.githubusercontent.com/payloadbay/.github/master/profile/assets/hero-light.svg" alt="Payload Bay, a safe landing place for every event. Webhooks are received, verified and stored. When your app goes offline the events wait in Payload Bay, and when it is back they are delivered. Crane brings events to a private network." width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/payloadbay/payloadbay/releases"><img src="https://img.shields.io/github/v/release/payloadbay/payloadbay?style=flat-square&label=release&labelColor=09182B&color=156FDE" alt="Latest release"></a>
  <a href="https://github.com/payloadbay/payloadbay/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-156FDE?style=flat-square&labelColor=09182B" alt="License: AGPL-3.0"></a>
  <a href="https://github.com/orgs/payloadbay/discussions"><img src="https://img.shields.io/badge/community-discussions-156FDE?style=flat-square&labelColor=09182B" alt="Community discussions"></a>
</p>

<p align="center">
  <a href="https://payloadbay.dev"><strong>Website</strong></a>
  &nbsp;·&nbsp;
  <a href="https://docs.payloadbay.dev"><strong>Documentation</strong></a>
  &nbsp;·&nbsp;
  <a href="https://docs.payloadbay.dev/self-hosting"><strong>Host it yourself</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/orgs/payloadbay/discussions"><strong>Discussions</strong></a>
</p>

<br>

**Receive webhooks without losing them, even if your app is offline or only reachable at home.**

Payload Bay is the open-source webhook gateway between the services that send events and the applications that need them. It takes each webhook, keeps the original request and delivers it, even if your application is down right now.

<table>
  <tr>
    <td width="33%" valign="top"><strong>Receive</strong><br>One stable address per source. Your application can move, restart or be offline.</td>
    <td width="33%" valign="top"><strong>Verify</strong><br>Provider signatures are checked against the unchanged request.</td>
    <td width="33%" valign="top"><strong>Store</strong><br>The original request is saved before the sender gets an answer.</td>
  </tr>
  <tr>
    <td valign="top"><strong>Deliver</strong><br>Failed deliveries are retried. Delivery is at least once, so repeats are possible.</td>
    <td valign="top"><strong>Replay</strong><br>Send a stored event again after fixing a bug or changing a target.</td>
    <td valign="top"><strong>Inspect</strong><br>See every request, every attempt and every response in one place.</td>
  </tr>
</table>

## See what happened

Every request, every delivery and everything that is still waiting, on one page.

<p align="center">
  <img src="https://raw.githubusercontent.com/payloadbay/.github/master/profile/assets/dashboard-events.png" alt="The Events page of the Payload Bay dashboard with example data: most events are delivered, one is waiting because its target is offline." width="100%">
</p>

## Get started

<table>
  <tr>
    <td width="25%"><a href="https://docs.payloadbay.dev/self-hosting"><strong>Host it yourself</strong></a></td>
    <td width="75%">Free to run on your own server, without usage limits from us.</td>
  </tr>
  <tr>
    <td width="25%"><a href="https://app.payloadbay.dev"><strong>Hosted app</strong></a></td>
    <td width="75%">Nothing to install. In beta and open to everyone.</td>
  </tr>
  <tr>
    <td width="25%"><a href="https://github.com/payloadbay/crane"><strong>Crane</strong></a></td>
    <td width="75%">Brings events to applications without a public address, such as your laptop or a private network.</td>
  </tr>
</table>

## Projects

<p align="center">
  <a href="https://github.com/payloadbay/payloadbay"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/payloadbay?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/payloadbay?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="payloadbay: the gateway, the dashboard and the API" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/crane"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/crane?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/crane?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="crane: the agent for private applications" width="49%"></picture></a>
</p>

<table>
  <tr>
    <td width="25%"><a href="https://github.com/payloadbay/docs"><strong>docs</strong></a></td>
    <td width="75%">The documentation site</td>
  </tr>
  <tr>
    <td width="25%"><a href="https://github.com/payloadbay/website"><strong>website</strong></a></td>
    <td width="75%">The website at payloadbay.dev</td>
  </tr>
  <tr>
    <td width="25%"><a href="https://github.com/payloadbay/brand"><strong>brand</strong></a></td>
    <td width="75%">Logos, colors and the brand guide</td>
  </tr>
  <tr>
    <td width="25%"><a href="https://github.com/payloadbay/homebrew-tap"><strong>homebrew-tap</strong></a></td>
    <td width="75%">Crane for Homebrew on macOS and Linux</td>
  </tr>
</table>

## Join in

Ask a question or share an idea in [Discussions](https://github.com/orgs/payloadbay/discussions), read the [contribution guide](https://github.com/payloadbay/.github/blob/master/CONTRIBUTING.md), or [report a security problem privately](https://github.com/payloadbay/.github/blob/master/SECURITY.md).

Payload Bay is in beta, so details can still change between versions.

## Sponsors

<p align="center">
  <a href="https://donate.payloadbay.dev/#sponsors"><img src="https://donate.payloadbay.dev/readme/wall.svg?who=sponsors" alt="Sponsors"></a>
</p>
