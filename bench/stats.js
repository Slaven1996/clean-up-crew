// The number that `fraction` of the values are at or below, or null without values.
export function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}

export const median = (values) => percentile(values, 0.5);

// Turns one run's raw samples into the numbers in the report. Times are in ms.
export function summarize({ cpu, gpu, starts, calls, triangles, loadMs }, budget) {
  const intervals = starts.slice(1).map((start, i) => start - starts[i]);
  const total = intervals.reduce((sum, value) => sum + value, 0);
  const late = intervals.filter((value) => value > budget).length;
  return {
    cpuMedian: median(cpu),
    cpuP95: percentile(cpu, 0.95),
    cpuP99: percentile(cpu, 0.99),
    gpuMedian: median(gpu),
    gpuP95: percentile(gpu, 0.95),
    gpuP99: percentile(gpu, 0.99),
    intervalMedian: median(intervals),
    intervalP95: percentile(intervals, 0.95),
    intervalP99: percentile(intervals, 0.99),
    latePercent: intervals.length ? (100 * late) / intervals.length : null,
    fps: intervals.length ? (1000 * intervals.length) / total : null,
    drawCalls: Math.max(...calls),
    triangles: Math.max(...triangles),
    loadMs,
    frames: cpu.length,
  };
}

// The median of each number across several runs.
export function combine(runs) {
  return Object.fromEntries(Object.keys(runs[0]).map((key) =>
    [key, median(runs.map((run) => run[key]).filter((value) => value !== null))]));
}
