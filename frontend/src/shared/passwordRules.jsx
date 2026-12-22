export const passwordRules = {
  minLength: 8,
  maxLength: 64,
  pattern: '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,64}',
  title: 'Follow all the password rules',
};

const points = [
  ['8 to 64 characters', (p) => p.length >= 8 && p.length <= 64],
  ['One uppercase letter (A-Z)', (p) => /[A-Z]/.test(p)],
  ['One lowercase letter (a-z)', (p) => /[a-z]/.test(p)],
  ['One number (0-9)', (p) => /\d/.test(p)],
  ['One symbol (like # or @)', (p) => /[^A-Za-z0-9]/.test(p)],
];

export function PasswordChecklist({ password }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 rounded-lg bg-slate-50 p-3 text-left text-sm">
      {points.map(([text, ok]) => (
        <li key={text} className={ok(password) ? 'font-semibold text-green-700' : 'text-slate-500'}>
          {ok(password) ? '✓' : '•'} {text}
        </li>
      ))}
    </ul>
  );
}