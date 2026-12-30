interface Props {
  stat: number;
  maxStat: number;
}
function StatsBar(props: Props) {
  const { stat, maxStat } = props;
  const percent = maxStat > 0 ? Math.min(100, Math.max(0, (stat / maxStat) * 100)) : 0;

  return (
    <div className="relative h-2.5 w-37.5 rounded-full bg-stone-300">
      <div className="absolute left-0 top-0 h-full rounded-full bg-stone-700" style={{ width: `${percent}%` }} />
    </div>
  );
}

export default StatsBar;
