export function EventList({ events }) {
  return (
    <ul className="event-list">
      {events.map(ev => (
        <li key={ev.slug}>
          <span className="date">{ev.date}</span>
          <a href={`#/events/${ev.slug}`}>{ev.title}</a>
          <span className="place">{ev.location || ev.type}</span>
        </li>
      ))}
    </ul>
  );
}

export function PostMeta({ post }) {
  return <p className="muted">{post.author} · {post.date} · {post.readTime}</p>;
}
