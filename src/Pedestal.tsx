import { rooms, type Room } from "../convex/rooms";
import type { Exhibit } from "./collection";
import { Share } from "./Exhibits";
import "./pedestal.css";

export function Pedestal({
  title,
  room,
  image,
}: {
  title: string;
  room: Room;
  image: string;
}) {
  return (
    <figure className="pedestal" data-theme={rooms.indexOf(room)}>
      <span>{room}</span>
      <img src={image} alt={title} />
      <figcaption>{title}</figcaption>
    </figure>
  );
}

export function Arrival({
  item,
  view,
  inRoom = false,
}: {
  item: Exhibit;
  view: () => void;
  inRoom?: boolean;
}) {
  return (
    <div className="homecoming">
      {!inRoom && (
        <Pedestal
          room={item.room}
          title={item.title}
          image={item.imageUrl ?? "/voice.svg"}
        />
      )}
      <span className="kicker">
        {item.room}
        {item.vintage && " · Vintage Wing"}
      </span>
      <h2 id="panel-title">Your memory has found a home.</h2>
      <p>Share your exhibit</p>
      <Share item={item} />
      <button className="pill dark" onClick={view}>
        View on display
      </button>
    </div>
  );
}
