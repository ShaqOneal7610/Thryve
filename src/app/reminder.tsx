import { useState } from 'react';

import { AnchorPicker } from '@/components/reminders/anchor-picker';
import { Button } from '@/components/ui/button';
import { SheetContent } from '@/components/ui/sheet-content';
import { usePreferences } from '@/context/preferences';
import { closeScreen } from '@/utils/close-screen';

/** Sheet for changing when the single daily reminder comes. Opened from Settings. */
export default function ReminderSheet() {
  const { reminder, setReminder, setReminderOn } = usePreferences();
  const [draft, setDraft] = useState(reminder);

  return (
    <SheetContent
      title="Daily reminder"
      onClose={closeScreen}
      subtitle="Just one a day. Changing it moves your reminder; it never adds another."
      footer={
        <Button
          label="Save"
          onPress={() => {
            setReminder(draft);
            setReminderOn(true);
            closeScreen();
          }}
        />
      }>
      <AnchorPicker value={draft} onChange={setDraft} />
    </SheetContent>
  );
}
