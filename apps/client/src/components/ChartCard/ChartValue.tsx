import s from "./index.module.css";

interface ChartValueProps {
  label: string;
  value: string;
  detail?: string;
}

// The point that a chart highlights, written on the right of its title
export default function ChartValue({ label, value, detail }: ChartValueProps) {
  return (
    <p className={s.value}>
      {label}
      <strong>{value}</strong>
      {detail}
    </p>
  );
}
