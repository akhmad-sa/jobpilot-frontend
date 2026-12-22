export interface RelativePostedResult {
  label: string;
  isEstimated: boolean;
  tooltip: string;
}

function parseTimestamp(value?: string | number | null): Date | null {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "number") {
    // Jika timestamp dalam detik (10 digit), konversi ke milidetik
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    const ms = num < 1e12 ? num * 1000 : num;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatRelativePosted(
  postedAt?: string | number | null,
  emailReceivedAt?: string | number | null,
  discoveredAt?: string | number | null
): RelativePostedResult {
  const postedDate = parseTimestamp(postedAt);
  const emailDate = parseTimestamp(emailReceivedAt);
  const discoveredDate = parseTimestamp(discoveredAt);

  let target: Date | null = null;
  let isEstimated = false;
  let sourceNote = "Posted time";

  if (postedDate) {
    target = postedDate;
  } else if (emailDate) {
    target = emailDate;
    isEstimated = true;
    sourceNote = "Based on email time";
  } else if (discoveredDate) {
    target = discoveredDate;
    isEstimated = true;
    sourceNote = "Based on discovery time";
  }

  if (!target) {
    return {
      label: "recently",
      isEstimated: true,
      tooltip: "Timestamp unavailable",
    };
  }

  const diffMs = Math.max(0, Date.now() - target.getTime());
  const diffHours = diffMs / (1000 * 60 * 60);

  let label: string;
  if (diffHours < 24) {
    const roundedHours = Math.max(1, Math.ceil(diffHours));
    label =
      roundedHours === 1
        ? "less than 1 hour ago"
        : `less than ${roundedHours} hours ago`;
  } else {
    const days = Math.floor(diffHours / 24);
    label = days === 1 ? "1 day ago" : `${days} days ago`;
  }

  const exactDate = target.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return {
    label,
    isEstimated,
    tooltip: isEstimated ? `${sourceNote} (${exactDate})` : exactDate,
  };
}