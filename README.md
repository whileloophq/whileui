# WhileUI

> Accessible, themeable React Native components for iOS, Android and the web.

Components and blocks built with [Uniwind](https://uniwind.dev) and Tailwind CSS v4. Every
one takes `className` and exports its `tv()` variants, and the look comes from design
tokens in your `global.css`, so a new theme needs no component changes.

**Requirements:** Expo SDK 58 with React Native 0.88 and React 19.3. WhileUI tracks one
Expo SDK at a time; bare React Native is not supported.

## See it in action

**The catalog**: every component and block, in seven looks switched at runtime from one
token contract ([`apps/catalog`](apps/catalog)). Light and dark, the
controls and sheets, then the Dusk, Mono and Bloom looks, on an iPhone 17 Pro:

https://github.com/user-attachments/assets/6ff88d97-5457-435e-ac0f-1b255b39378f

Four made-up apps, built only from WhileUI, each with its own theme and fonts:

**[OFFGRID](apps/showcase/offgrid)**, a streetwear shop with a working checkout.

<img src="./docs/assets/screens-offgrid.webp" width="100%" alt="Five OFFGRID screens: the drop's poster hero, the product grid, a product page, the bag, and the delivery options with a receipt-style total" />

**[Clayhouse](apps/showcase/clayhouse)**, a ceramics studio: a live kiln firing, the
glaze library and a member card.

<img src="./docs/assets/screens-clayhouse.webp" width="100%" alt="Five Clayhouse screens: the studio home with a live kiln temperature and firing curve, the pieces in this firing and the week's sessions, the firing history, the glaze library, and the member screen" />

**[Meridian](apps/showcase/meridian)**, a travel planner whose assistant edits the plan on
screen.

<img src="./docs/assets/screens-meridian.webp" width="100%" alt="Five Meridian screens: a Lisbon trip cover with the assistant's suggestion, the Saturday timeline, the Monday timeline after rain, tickets and stays, and the conversation with the assistant" />

**[Ledgerline](apps/showcase/ledgerline)**, a personal finance app on the chart set.

<img src="./docs/assets/screens-ledgerline.webp" width="100%" alt="Five Ledgerline screens: net worth with a line chart, accounts and recent spending, the activity list, budgets on a ring chart, and monthly insights on a bar chart" />

## Get started

In an Expo app on SDK 58:

```bash
npx @thewhileloop/whileui init --brand '#0f766e'
```

`init` installs WhileUI and its peers at the versions your SDK expects, writes
`metro.config.js`, sets up `global.css` and generates a light and dark theme around your
brand colour. It never changes what a file already holds, and ends by naming what is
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

To keep default-Metro bundles small without experimental tree shaking, import the root from
`@thewhileloop/whileui/provider` and each component from `@thewhileloop/whileui/components/<name>`
(for example, `@thewhileloop/whileui/components/button`).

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
[templates](templates) you copy rather than import. For a control
drawn your own way, the experimental behaviour hooks handle state, roles, keys and agent
access.

[docs/components.md](docs/components.md) indexes every component, block and behaviour
hook, and the [reference](docs/reference.md) has props, examples and platform notes.

## Contributing

Bug reports, fixes and questions are welcome; see [CONTRIBUTING.md](./CONTRIBUTING.md).
The rules the code follows are in [AGENTS.md](./AGENTS.md), and how the library is built
is in [docs/architecture.md](./docs/architecture.md).

## Credits

WhileUI is built on [Expo](https://expo.dev), [Uniwind](https://uniwind.dev),
[Tailwind CSS](https://tailwindcss.com),
[tailwind-variants](https://www.tailwind-variants.org) and
[`@rn-primitives`](https://www.npmjs.com/org/rn-primitives).

The agent bridge is modelled on [UI SDK](https://github.com/vercel-labs/ui) from Vercel
Labs: `snapshot`, `query` and `act`, agent tools, and a person's confirmation before a
destructive action follow its design, written anew for React Native.

## License

[MIT](./LICENSE).
