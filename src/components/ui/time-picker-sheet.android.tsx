import {
  Button,
  Column,
  DateTimePicker,
  Host,
  ModalBottomSheet,
  Text,
  type ModalBottomSheetRef,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth, padding } from '@expo/ui/jetpack-compose/modifiers';
import { useRef, useState } from 'react';

import { Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { TimePickerSheetProps } from './time-picker-sheet';

/** Minutes after midnight → an ISO string for today at that time (the picker's input). */
function toIso(minutes: number): string {
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date.toISOString();
}

/**
 * Android: a Material bottom sheet (@expo/ui) holding a time picker and one button,
 * coloured from the active Thryve palette.
 */
export function TimePickerSheet({
  visible,
  title,
  initialMinutes,
  confirmLabel,
  onConfirm,
  onClose,
}: TimePickerSheetProps) {
  const theme = useTheme();
  const sheet = useRef<ModalBottomSheetRef>(null);
  const [draft, setDraft] = useState(initialMinutes);

  // Start from the current value each time the sheet opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setDraft(initialMinutes);
  }

  if (!visible) return null;

  const close = async (confirmed: boolean) => {
    await sheet.current?.hide();
    if (confirmed) onConfirm(draft);
    onClose();
  };

  return (
    <Host matchContents style={{ position: 'absolute' }}>
      <ModalBottomSheet
        ref={sheet}
        onDismissRequest={onClose}
        skipPartiallyExpanded
        containerColor={theme.surface}
        contentColor={theme.text}>
        <Column
          verticalArrangement={{ spacedBy: 20 }}
          horizontalAlignment="center"
          modifiers={[padding(24, 0, 24, 32)]}>
          <Text color={theme.text} style={{ fontSize: Typography.title.fontSize, fontWeight: '700' }}>
            {title}
          </Text>
          <DateTimePicker
            displayedComponents="hourAndMinute"
            initialDate={toIso(initialMinutes)}
            onDateSelected={(date) => {
              if (date) setDraft(date.getHours() * 60 + date.getMinutes());
            }}
            elementColors={{
              containerColor: theme.surface,
              clockDialColor: theme.surfaceMuted,
              clockDialSelectedContentColor: theme.onAccent,
              clockDialUnselectedContentColor: theme.text,
              selectorColor: theme.accent,
              periodSelectorBorderColor: theme.separator,
              periodSelectorSelectedContainerColor: theme.accentSoft,
              periodSelectorSelectedContentColor: theme.accentText,
              periodSelectorUnselectedContainerColor: theme.surface,
              periodSelectorUnselectedContentColor: theme.textSecondary,
              timeSelectorSelectedContainerColor: theme.accentSoft,
              timeSelectorSelectedContentColor: theme.accentText,
              timeSelectorUnselectedContainerColor: theme.surfaceMuted,
              timeSelectorUnselectedContentColor: theme.text,
            }}
          />
          <Button
            onClick={() => close(true)}
            colors={{ containerColor: theme.accent, contentColor: theme.onAccent }}
            modifiers={[fillMaxWidth()]}>
            <Text style={{ fontSize: Typography.headline.fontSize, fontWeight: '600' }}>
              {confirmLabel}
            </Text>
          </Button>
        </Column>
      </ModalBottomSheet>
    </Host>
  );
}
