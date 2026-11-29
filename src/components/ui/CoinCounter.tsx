import { Coins } from "lucide-react";

export default function CoinCounter({ value, testId }: { value: number; testId?: string }) {
  return (
    <div className="br-chip flex items-center gap-2 px-3 py-1.5 short:py-1">
      <Coins size={20} className="text-br-yellow" />
      <span className="text-xl tabular-nums text-br-yellow short:text-lg" data-testid={testId}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}
