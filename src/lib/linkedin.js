// Links that open LinkedIn with the certificate filled in. Nothing is sent until the person saves or posts.
export function addToProfile({ title, issued }, url, code) {
  const date = new Date(issued);
  const query = new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: `${title} (certificate of attendance)`, organizationName: "MLDSN Nepal",
    issueYear: date.getUTCFullYear(), issueMonth: date.getUTCMonth() + 1, certUrl: url, certId: certificateNumber(code),
  });
  return `https://www.linkedin.com/profile/add?${query}`;
}
export const sharePost = url => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
export const certificateNumber = code => `MLDSN-${code.slice(0, 10).toUpperCase()}`;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = iso => {
  const d = new Date(new Date(iso).getTime() + 5.75 * 3600 * 1000); // the date in Nepal
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const eventDates = (starts, ends) => (day(starts) === day(ends) ? day(starts) : `${day(starts)} to ${day(ends)}`);
