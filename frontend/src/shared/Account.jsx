export default function Account({ user }) {
  return (
    <div className="panel">
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      <p>Account type: {user.role}</p>
    </div>
  );
}