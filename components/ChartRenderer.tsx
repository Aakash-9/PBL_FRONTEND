"use client";

import {
  BarChart, Bar,
  LineChart, Line,
  XAxis, YAxis,
  Tooltip, CartesianGrid,
  ResponsiveContainer
} from "recharts";

const isNumeric = (v: any) =>
  typeof v === "number" || (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v)));

export default function ChartRenderer({ data, recommendation }: any) {
  if (!data || data.length === 0) {
    return <p className="text-neutral-500">No data to visualize</p>;
  }

  const keys = Object.keys(data[0]);

  // coerce all numeric-looking string values to numbers
  const coercedData = data.map((row: any) => {
    const r: any = {};
    for (const k of keys) r[k] = isNumeric(row[k]) ? Number(row[k]) : row[k];
    return r;
  });

  // use recommender's suggested axes if available, else auto-detect
  const numericKey = recommendation?.best?.y ||
    keys.find((k) => isNumeric(coercedData[0][k]));
  const categoryKey = recommendation?.best?.x ||
    keys.find((k) => k !== numericKey) ||
    numericKey; // single-column fallback: use the numeric key as both axes

  if (!numericKey) {
    return <p className="text-neutral-500">Unable to determine chart axes</p>;
  }

  const xKey = categoryKey!;
  const yKey = numericKey;

  // if only one column, wrap as labelled single bar
  const displayData = keys.length === 1
    ? [{ label: yKey, value: coercedData[0][yKey] }]
    : coercedData;
  const resolvedXKey = keys.length === 1 ? "label" : xKey;
  const resolvedYKey = keys.length === 1 ? "value" : yKey;

  const isTimeSeries = keys.length > 1 && !isNaN(new Date(displayData[0][resolvedXKey]).getTime());
  const type = isTimeSeries ? "line" : (recommendation?.best?.type || "bar");

  const sortedData = isTimeSeries
    ? [...displayData].sort((a, b) => new Date(a[resolvedXKey]).getTime() - new Date(b[resolvedXKey]).getTime())
    : displayData;

  const finalData = sortedData.slice(-12);

  const formatDate = (value: any) => {
    const date = new Date(value);
    return isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
  };

  const commonProps = {
    data: finalData,
    margin: { top: 10, right: 20, left: 10, bottom: 10 },
  };

  const axisProps = {
    xAxis: <XAxis dataKey={resolvedXKey} tickFormatter={isTimeSeries ? formatDate : undefined} tick={{ fill: "#9CA3AF", fontSize: 12 }} />,
    yAxis: <YAxis tick={{ fill: "#9CA3AF", fontSize: 12 }} width={70} />,
    grid: <CartesianGrid stroke="#374151" strokeDasharray="3 3" />,
    tooltip: (
      <Tooltip
        contentStyle={{ backgroundColor: "#111", border: "1px solid #333", borderRadius: "8px", color: "#fff" }}
        labelFormatter={isTimeSeries ? formatDate : undefined}
      />
    ),
  };

  return (
    <div className="w-full mt-4 min-h-[300px]">
      <ResponsiveContainer width="100%" height={300}>
        {type === "line" ? (
          <LineChart {...commonProps}>
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.2} />
              </linearGradient>
            </defs>
            {axisProps.grid}{axisProps.xAxis}{axisProps.yAxis}{axisProps.tooltip}
            <Line type="monotone" dataKey={resolvedYKey} stroke="url(#lineGradient)" strokeWidth={3} dot={false} />
          </LineChart>
        ) : (
          <BarChart {...commonProps}>
            <defs>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            {axisProps.grid}{axisProps.xAxis}{axisProps.yAxis}{axisProps.tooltip}
            <Bar dataKey={resolvedYKey} fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}