import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { useData } from '../../lib/store';
import { Screen } from '../../ui/kit';
import type { WidgetSize } from '../../widgets/render';
import { WidgetSettings } from '../../widgets/WidgetSettings';

export default function WidgetScreen() {
  const data = useData()!;
  const { id, size } = useLocalSearchParams<{ id: string; size?: WidgetSize }>();
  return (
    <Screen title="Widget" back>
      <WidgetSettings data={data} widgetKey={id} size={size ?? 'Medium'} />
    </Screen>
  );
}
