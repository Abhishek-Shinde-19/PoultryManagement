import { Notifications } from './components.jsx';

export default function FarmNotifications({ data, update }) {
  return (
    <>
      <div className="farm-panel-heading">
        <p>{data.unreadCount || 0} unread notifications</p>
        <button
          className="soft-button"
          onClick={() => update('/notifications/read-all', {}, 'All notifications marked as read.')}
        >
          Mark all as read
        </button>
      </div>
      <Notifications
        rows={data.data}
        onRead={(id) => update(`/notifications/${id}/read`, {})}
        empty="You’re all caught up"
      />
    </>
  );
}
