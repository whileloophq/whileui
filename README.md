# WhileUI

> Accessible, themeable React Native components for iOS, Android and the web.

Components and blocks built with [Uniwind](https://uniwind.dev) and Tailwind CSS v4. Every
one takes `className` and exports its `tv()` variants, and the look comes from design
tokens in your `global.css`, so a new theme needs no component changes.

**Requirements:** Expo SDK 58 with React Native 0.88 and React 19.3. WhileUI tracks one
Expo SDK at a time; bare React Native is not supported.

## See it in action

The same app code on an iPhone simulator, an Android emulator and the web, side by side.

**The catalog**: every component and block, in seven looks switched at runtime from one
token contract ([`apps/showcase/catalog`](apps/showcase/catalog)):

<p align="center">
  <img src="./docs/assets/whileui-catalog.gif" width="760" alt="The WhileUI component catalog running side by side on iPhone, Android and web: scrolling the components, switching from light to dark theme, and opening the Controls tab" />
</p>

**Clayhouse**: a made-up ceramics studio app built only from WhileUI, with its own theme
and fonts ([`apps/showcase/clayhouse`](apps/showcase/clayhouse)):

<p align="center">
  <img src="./docs/assets/whileui-clayhouse.gif" width="760" alt="Clayhouse, a made-up ceramics studio app, running side by side on iPhone, Android and web: a live kiln temperature and firing curve, the glaze library, switching to night mode, and the member screen" />
</p>

Three more made-up apps, each with its own design:
[Ledgerline](apps/showcase/ledgerline), a personal finance app on the chart set;
[Meridian](apps/showcase/meridian), a travel planner whose assistant edits the plan on
screen; and [OFFGRID](apps/showcase/offgrid), a streetwear shop with a working checkout.

## Get started

In an Expo app on SDK 58:

```bash
npx @thewhileloop/whileui init --brand '#0f766e'
```

`init` installs WhileUI and its peers at the versions your SDK expects, writes
`metro.config.js`, sets up `global.css` and generates a light and dark theme around your
brand colour. It never changes anything already in a file, and it ends by naming what is
left, usually the root component:

```tsx
import './global.css';
import { WhileUIProvider } from '@thewhileloop/whileui';

export default function App() {
  return <WhileUIProvider>{/* Your app content */}</WhileUIProvider>;
}
```

`npx @thewhileloop/whileui doctor` checks any app's setup and exits non-zero on a problem.
To set up by hand, follow [Installation](docs/reference.md#installation) in the reference.

## Usage

```tsx
import {
  Button,
  ButtonText,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Input,
  Text,
} from '@thewhileloop/whileui';

function MyScreen() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome</CardTitle>
      </CardHeader>
      <CardContent>
        <Input placeholder="Email" />
        <Button className="mt-4">
          <ButtonText>Continue</ButtonText>
        </Button>
      </CardContent>
    </Card>
  );
}
```

## Make it yours

A theme is a light and a dark value for every token, and every component reads the same
set. Generate one around your brand colour, with any contrast failures listed:

```bash
npx @thewhileloop/whileui theme --brand '#0f766e' --out theme.css
```

A component's `className` beats the theme's value for the same property. Seed colours,
frosted surfaces and motion are in [Theming](docs/reference.md#theming).

## AI agents

- **Docs for your installed version** ship inside the package:
  `node_modules/@thewhileloop/whileui/dist/agent/llms.txt`, with `llms-components.txt` and
  `llms-full.txt` beside it.
- **An MCP server**, [`@thewhileloop/whileui-mcp`](packages/mcp/README.md), serves the
  same docs and the theme tokens.
- **A [skill](skills/whileui/SKILL.md)** covers setup traps, composition, theming and
  checking a screen. In Claude Code, one line installs the skill and the MCP server:

  ```text
  /plugin install whileui --marketplace whileloophq/whileui
  ```

  For other agents, run `npx skills add whileloophq/whileui` or copy
  [`skills/whileui`](skills/whileui) into the agent's skills folder.

- **An agent can operate your screens** (experimental). Every control reports its name,
  state and actions to `@thewhileloop/whileui/agent`, so an agent calls `act` instead of
  tapping pixels, and a destructive action waits for a person's approval. See the
  [agent bridge](docs/reference.md#agent-bridge).

## What's in it

Controls and forms, overlays and menus, layout and navigation, keyboard-aware screens,
loading, empty and error states, and product blocks for chat, commerce, lists and media.
Charts, date pickers, Markdown and expo-router support come from optional subpaths, so an
app bundles only what it imports. Auth and profile screens are
[templates](apps/showcase/catalog/templates) you copy rather than import. For a control
drawn your own way, the experimental behaviour hooks handle state, roles, keys and agent
access.

[docs/components.md](docs/components.md) lists every export, and the
[reference](docs/reference.md) has props, examples and platform notes.

## Contributing

Bug reports, fixes and questions are welcome; see [CONTRIBUTING.md](./CONTRIBUTING.md).
The rules the code follows are in [AGENTS.md](./AGENTS.md), and how the library is built
is in [docs/architecture.md](./docs/architecture.md).

## License

[MIT](./LICENSE).
