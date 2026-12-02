import { Feather } from '@expo/vector-icons';
import type { useIconColors } from '@thewhileloop/whileui';

export type CategoryKey =
  | 'primitives'
  | 'controls'
  | 'overlays'
  | 'forms'
  | 'auth'
  | 'navigation'
  | 'layout'
  | 'chat'
  | 'profile'
  | 'lists'
  | 'commerce';

export interface ShowcaseCategory {
  key: CategoryKey;
  label: string;
  icon: keyof typeof Feather.glyphMap;
  group: 'Components' | 'Blocks';
  /** One line under the cover title: what the screen holds. */
  description: string;
}

/** Every category, in the order the catalog lists them. The browser suite reads the labels. */
export const categories: ShowcaseCategory[] = [
  {
    key: 'primitives',
    label: 'All Components',
    icon: 'box',
    group: 'Components',
    description: 'Type, buttons, surfaces and badges: the primitives every block is built from.',
  },
  {
    key: 'controls',
    label: 'Controls',
    icon: 'sliders',
    group: 'Components',
    description: 'Segments, radios, selects, toggles, data rows and one-time codes.',
  },
  {
    key: 'overlays',
    label: 'Overlays',
    icon: 'layers',
    group: 'Components',
    description: 'Alerts, toasts, dialogs, menus and the sheets that stack on each other.',
  },
  {
    key: 'forms',
    label: 'Forms',
    icon: 'edit-3',
    group: 'Components',
    description: 'Fields, date and time pickers, and the modal scaffold a form lives in.',
  },
  {
    key: 'auth',
    label: 'Auth',
    icon: 'lock',
    group: 'Blocks',
    description: 'Sign in, sign up, verify and recover, as templates you copy into your app.',
  },
  {
    key: 'navigation',
    label: 'Navigation',
    icon: 'compass',
    group: 'Blocks',
    description: 'Tab bars, headers and the page header a screen leads with.',
  },
  {
    key: 'layout',
    label: 'Layout',
    icon: 'layout',
    group: 'Blocks',
    description: 'Action bars, sheets, keyboard handling, empty states and skeletons.',
  },
  {
    key: 'chat',
    label: 'Chat',
    icon: 'message-circle',
    group: 'Blocks',
    description: 'A conversation with markdown, code and tool calls.',
  },
  {
    key: 'profile',
    label: 'Profile',
    icon: 'user',
    group: 'Blocks',
    description: 'A profile header, an account card and grouped settings.',
  },
  {
    key: 'lists',
    label: 'Lists',
    icon: 'list',
    group: 'Blocks',
    description: 'Sectioned lists, rows, notifications and a timeline.',
  },
  {
    key: 'commerce',
    label: 'Commerce',
    icon: 'shopping-bag',
    group: 'Blocks',
    description: 'Product cards and the loading states they ship with.',
  },
];

type ShowcaseIconColors = ReturnType<typeof useIconColors>;

function toDrawerItem(
  category: ShowcaseCategory,
  activeKey: CategoryKey,
  colors: ShowcaseIconColors
) {
  return {
    key: category.key,
    label: category.label,
    icon: (
      <Feather
        name={category.icon}
        size={20}
        color={activeKey === category.key ? colors.primary : colors.muted}
      />
    ),
  };
}

export function createShowcaseDrawerSections(activeKey: CategoryKey, colors: ShowcaseIconColors) {
  return (['Components', 'Blocks'] as const).map((group) => ({
    title: group,
    items: categories
      .filter((item) => item.group === group)
      .map((item) => toDrawerItem(item, activeKey, colors)),
  }));
}
