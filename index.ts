import { registerWidgetConfigurationScreen, registerWidgetTaskHandler } from 'react-native-android-widget';
import 'expo-router/entry';
import { widgetTaskHandler } from './src/widgets/task';
import { ConfigScreen } from './src/widgets/ConfigScreen';

registerWidgetTaskHandler(widgetTaskHandler);
registerWidgetConfigurationScreen(ConfigScreen);
