import { describeBalance } from '../lib/balances';
import type { Balance, Member } from '../types';

interface BalanceCardsProps {
  members: readonly Member[];
  balances: readonly Balance[];
}

const AVATAR_TONES = ['tone-a', 'tone-b', 'tone-c', 'tone-d', 'tone-e'] as const;

function statusClass(paise: number): string {
  if (paise > 0) return 'balance__status balance__status--gain';
  if (paise < 0) return 'balance__status balance__status--owe';
  return 'balance__status balance__status--even';
}

export function BalanceCards({ members, balances }: BalanceCardsProps) {
  const amounts = new Map(balances.map((b) => [b.memberId, b.amount]));

  return (
    <ul className="balances">
      {members.map((member, index) => {
        const amount = amounts.get(member.id) ?? 0;
        return (
          <li key={member.id} className="balance">
            <span className={`avatar ${AVATAR_TONES[index % AVATAR_TONES.length]}`} aria-hidden="true">
              {member.name.charAt(0).toUpperCase()}
            </span>
            <span className="balance__name">{member.name}</span>
            <span className={statusClass(amount)}>{describeBalance(amount)}</span>
          </li>
        );
      })}
    </ul>
  );
}
