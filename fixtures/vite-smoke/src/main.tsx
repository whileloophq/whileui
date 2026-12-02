import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button,
  ButtonText,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Text,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  WhileUIProvider,
  type SelectOption,
} from '@thewhileloop/whileui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CodeBlock } from '@thewhileloop/whileui/code';
import { Markdown } from '@thewhileloop/whileui/markdown';
import { LineChart } from '@thewhileloop/whileui/charts';
import { DatePickerInline } from '@thewhileloop/whileui/datepicker';
import { themeFromSeeds, themePresetToCss } from '@thewhileloop/whileui/core';
import { installAgentBridge } from '@thewhileloop/whileui/agent';

// The renderer-free entry and the bridge resolve in a browser build, as a Vite app uses them.
const theme = themeFromSeeds({
  name: 'smoke',
  description: 'A smoke test',
  light: { background: '#ffffff', foreground: '#111111', primary: '#2f5bd3' },
  dark: { background: '#111111', foreground: '#f4f4f4', primary: '#7d9cf0' },
});
if (!themePresetToCss(theme).includes('--color-primary:')) throw new Error('no theme CSS');
installAgentBridge();

function App() {
  const [selected, setSelected] = React.useState<SelectOption | undefined>();

  return (
    <div style={{ padding: 24, maxWidth: 420, margin: '0 auto', display: 'grid', gap: 16 }}>
      <Select value={selected} onValueChange={setSelected}>
        <SelectTrigger>
          <SelectValue placeholder="Pick one" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="react" label="React" />
          <SelectItem value="expo" label="Expo" />
          <SelectItem value="whileui" label="WhileUI" />
        </SelectContent>
      </Select>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">
            <ButtonText>Popover</ButtonText>
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <Text className="text-foreground">Portal-based popover works.</Text>
        </PopoverContent>
      </Popover>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button>
            <ButtonText>Tooltip</ButtonText>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Tooltip content</TooltipContent>
      </Tooltip>

      <HoverCard>
        <HoverCardTrigger asChild>
          <Button variant="secondary">
            <ButtonText>Hover card</ButtonText>
          </Button>
        </HoverCardTrigger>
        <HoverCardContent>
          <Text className="text-foreground">Hover card content</Text>
        </HoverCardContent>
      </HoverCard>

      <Markdown>{'## Optional content\n\nRendered through the **Markdown** subpath.'}</Markdown>
      <CodeBlock code="const target = 'web';" language="TypeScript" />
      <LineChart data={[3, 5, 4, 7]} />
      <DatePickerInline value={null} onValueChange={() => {}} />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SafeAreaProvider>
      <WhileUIProvider>
        <App />
      </WhileUIProvider>
    </SafeAreaProvider>
  </React.StrictMode>
);
