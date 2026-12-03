import { formatDate } from '../lib/time';
import { Placeholder } from '../ui/Placeholder';

export function TodayScreen() {
  return (
    <>
      <p className="muted">{formatDate(new Date())}</p>
      <Placeholder title="Today's session" phase={1}>
        <p>Your planned session, the one focus and a single Log button will appear here.</p>
      </Placeholder>
    </>
  );
}
