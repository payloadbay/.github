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

<p align="center">
  <a href="https://donate.payloadbay.dev/top/payload-bay/visit"><img src="https://donate.payloadbay.dev/readme/top.svg?project=payload-bay" alt="The top place in this README: put your logo here"></a>
</p>

**Receive webhooks without losing them, even if your app is offline or only reachable at home.**

Payload Bay is the open-source webhook gateway between the services that send events and the applications that need them. It takes each webhook, keeps the original request and delivers it, even if your application is down right now.

- **Receive:** one stable address per source. Your application can move, restart or be offline.
- **Verify:** provider signatures are checked against the unchanged request.
- **Store:** the original request is saved before the sender gets an answer.
- **Deliver:** failed deliveries are retried. Delivery is at least once, so repeats are possible.
- **Replay:** send a stored event again after fixing a bug or changing a target.
- **Inspect:** see every request, every attempt and every response in one place.

## See what happened

Every request, every delivery and everything that is still waiting, on one page.

<p align="center">
  <img src="https://raw.githubusercontent.com/payloadbay/.github/master/profile/assets/dashboard-events.png" alt="The Events page of the Payload Bay dashboard with example data: most events are delivered, one is waiting because its target is offline." width="100%">
</p>

## Get started

**[Host it yourself](https://docs.payloadbay.dev/self-hosting)** for free on your own server, without usage limits from us.

**[Use the hosted app](https://app.payloadbay.dev)** if you don't want to install anything. It is in beta and open to everyone.

**[Add Crane](https://github.com/payloadbay/crane)** to bring events to applications without a public address, such as your laptop or a private network.

## Projects

<p align="center">
  <a href="https://github.com/payloadbay/payloadbay"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/payloadbay?layout=card&amp;about=Open-source%20webhook%20gateway%20you%20can%20self-host.%20Keeps%20every%20webhook%20while%20your%20app%20is%20offline.&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/payloadbay?layout=card&amp;about=Open-source%20webhook%20gateway%20you%20can%20self-host.%20Keeps%20every%20webhook%20while%20your%20app%20is%20offline.&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="payloadbay: the gateway, the dashboard and the API" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/crane"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/crane?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/crane?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="crane: the agent for private applications" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/docs"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/docs?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/docs?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="docs: the documentation site" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/website"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/website?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/website?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="website: the website at payloadbay.dev" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/brand"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/brand?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/brand?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="brand: logos, colors and the brand guide" width="49%"></picture></a>
  <a href="https://github.com/payloadbay/homebrew-tap"><picture><source media="(prefers-color-scheme: dark)" srcset="https://widgetbee.dev/repo/payloadbay/homebrew-tap?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=ffffff&amp;background=0d1b2e&amp;border=24364f"><img src="https://widgetbee.dev/repo/payloadbay/homebrew-tap?layout=card&amp;stars=hide&amp;forks=hide&amp;issues=hide&amp;pulls=hide&amp;accent=156fde&amp;text=09182b&amp;background=ffffff&amp;border=d3e0f0" alt="homebrew-tap: Crane for Homebrew on macOS and Linux" width="49%"></picture></a>
</p>

## Join in

Ask a question or share an idea in [Discussions](https://github.com/orgs/payloadbay/discussions), read the [contribution guide](https://github.com/payloadbay/.github/blob/master/CONTRIBUTING.md), or [report a security problem privately](https://github.com/payloadbay/.github/blob/master/SECURITY.md).

Payload Bay is in beta, so details can still change between versions.

## Sponsors

What you give goes back into the development of Payload Bay. In return, you get a place right here: your picture from €3 a month, your logo with a link from €10 a month.

<p align="center">
  <a href="https://donate.payloadbay.dev/#sponsors"><img src="https://donate.payloadbay.dev/readme/wall.svg?who=sponsors" alt="Sponsors and backers of Payload Bay"></a>
</p>

<p align="center">
  <a href="https://donate.payloadbay.dev"><img src="https://img.shields.io/badge/Get_your_place_in_this_README-156FDE?style=for-the-badge" alt="Get your place in this README"></a>
</p>
