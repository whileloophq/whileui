// The app root on its own entry. `blocks/layout` exports it too, beside every other layout
// block, so an app importing components one path at a time takes the root from here.
import './lib/react-native-classname';

export { WhileUIProvider, type WhileUIProviderProps } from './blocks/layout/whileui-provider';
