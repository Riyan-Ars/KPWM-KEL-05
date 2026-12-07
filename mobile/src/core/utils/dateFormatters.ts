const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export const DateFormatters = {
  formatTime(date: Date): string {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  },

  formatDate(date: Date): string {
    return `${pad2(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  },

  formatDateTime(date: Date): string {
    return `${DateFormatters.formatDate(date)}, ${DateFormatters.formatTime(date)}`;
  },

  timeAgo(date: Date, isId = false): string {
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 1) {
      return isId ? 'Baru saja' : 'Just now';
    }
    if (diffMin < 60) {
      return isId ? `${diffMin}m lalu` : `${diffMin}m ago`;
    }
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) {
      return isId ? `${diffHrs}j lalu` : `${diffHrs}h ago`;
    }
    const diffDays = Math.floor(diffHrs / 24);
    return isId ? `${diffDays}h lalu` : `${diffDays}d ago`;
  },
};
